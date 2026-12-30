import cv2
import mediapipe as mp
import numpy as np
import urllib.request
import os
import math
import time
import json
from collections import deque

# ============================================================
# MODEL SETUP
# ============================================================

MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task"
MODEL_PATH = "face_landmarker.task"

if not os.path.exists(MODEL_PATH):
    print("Downloading face tracking model...")
    urllib.request.urlretrieve(MODEL_URL, MODEL_PATH)
    print("Model downloaded.")

BaseOptions = mp.tasks.BaseOptions
FaceLandmarker = mp.tasks.vision.FaceLandmarker
FaceLandmarkerOptions = mp.tasks.vision.FaceLandmarkerOptions
VisionRunningMode = mp.tasks.vision.RunningMode

options = FaceLandmarkerOptions(
    base_options=BaseOptions(model_asset_path=MODEL_PATH),
    running_mode=VisionRunningMode.VIDEO,
    num_faces=1,
    min_face_detection_confidence=0.5,
    min_face_presence_confidence=0.5,
    min_tracking_confidence=0.5
)

# ============================================================
# CAMERA
# ============================================================

cap = cv2.VideoCapture(0)

if not cap.isOpened():
    print("ERROR: Could not access webcam.")
    exit()

# ============================================================
# HEAD POSE LANDMARKS
# ============================================================

# MediaPipe Face Mesh landmark indices
NOSE = 1
CHIN = 152

LEFT_EYE_CORNER = 263
RIGHT_EYE_CORNER = 33

LEFT_MOUTH = 291
RIGHT_MOUTH = 61

# ============================================================
# 3D REFERENCE FACE MODEL
# ============================================================

# Approximate 3D coordinates of facial landmarks.
# Units are arbitrary but internally consistent.

MODEL_POINTS = np.array([
    (0.0, 0.0, 0.0),          # Nose
    (0.0, -330.0, -65.0),     # Chin
    (-225.0, 170.0, -135.0),  # Left eye
    (225.0, 170.0, -135.0),   # Right eye
    (-150.0, -150.0, -125.0), # Left mouth
    (150.0, -150.0, -125.0)   # Right mouth
], dtype=np.float64)

# ============================================================
# SMOOTHING
# ============================================================

yaw_history = deque(maxlen=5)
pitch_history = deque(maxlen=5)
roll_history = deque(maxlen=5)

# ============================================================
# ANALYTICS
# ============================================================

start_time = time.time()

yaw_values = []
pitch_values = []
roll_values = []

movement_values = []

previous_yaw = None
previous_pitch = None
previous_roll = None

# ============================================================
# HELPER FUNCTION
# ============================================================

def average(values):

    if not values:
        return 0

    return sum(values) / len(values)


def rotation_matrix_to_angles(rotation_matrix):

    sy = math.sqrt(
        rotation_matrix[0, 0] ** 2 +
        rotation_matrix[1, 0] ** 2
    )

    singular = sy < 1e-6

    if not singular:

        x = math.atan2(
            rotation_matrix[2, 1],
            rotation_matrix[2, 2]
        )

        y = math.atan2(
            -rotation_matrix[2, 0],
            sy
        )

        z = math.atan2(
            rotation_matrix[1, 0],
            rotation_matrix[0, 0]
        )

    else:

        x = math.atan2(
            -rotation_matrix[1, 2],
            rotation_matrix[1, 1]
        )

        y = math.atan2(
            -rotation_matrix[2, 0],
            sy
        )

        z = 0

    return (
        math.degrees(x),
        math.degrees(y),
        math.degrees(z)
    )


# ============================================================
# MEDIAPIPE
# ============================================================

with FaceLandmarker.create_from_options(options) as landmarker:

    timestamp = 0

    while True:

        ret, frame = cap.read()

        if not ret:
            print("ERROR: Could not read webcam.")
            break

        frame = cv2.flip(frame, 1)

        height, width, _ = frame.shape

        rgb = cv2.cvtColor(
            frame,
            cv2.COLOR_BGR2RGB
        )

        mp_image = mp.Image(
            image_format=mp.ImageFormat.SRGB,
            data=rgb
        )

        results = landmarker.detect_for_video(
            mp_image,
            timestamp
        )

        # ====================================================
        # FACE DETECTED
        # ====================================================

        if results.face_landmarks:

            landmarks = results.face_landmarks[0]

            # ------------------------------------------------
            # GET 2D LANDMARK COORDINATES
            # ------------------------------------------------

            image_points = np.array([
                (
                    landmarks[NOSE].x * width,
                    landmarks[NOSE].y * height
                ),

                (
                    landmarks[CHIN].x * width,
                    landmarks[CHIN].y * height
                ),

                (
                    landmarks[LEFT_EYE_CORNER].x * width,
                    landmarks[LEFT_EYE_CORNER].y * height
                ),

                (
                    landmarks[RIGHT_EYE_CORNER].x * width,
                    landmarks[RIGHT_EYE_CORNER].y * height
                ),

                (
                    landmarks[LEFT_MOUTH].x * width,
                    landmarks[LEFT_MOUTH].y * height
                ),

                (
                    landmarks[RIGHT_MOUTH].x * width,
                    landmarks[RIGHT_MOUTH].y * height
                )
            ], dtype=np.float64)

            # ------------------------------------------------
            # CAMERA PARAMETERS
            # ------------------------------------------------

            focal_length = width

            center = (
                width / 2,
                height / 2
            )

            camera_matrix = np.array([
                [
                    focal_length,
                    0,
                    center[0]
                ],

                [
                    0,
                    focal_length,
                    center[1]
                ],

                [
                    0,
                    0,
                    1
                ]
            ], dtype=np.float64)

            distortion_coefficients = np.zeros(
                (4, 1)
            )

            # ------------------------------------------------
            # SOLVE 3D HEAD POSE
            # ------------------------------------------------

            success, rotation_vector, translation_vector = cv2.solvePnP(
                MODEL_POINTS,
                image_points,
                camera_matrix,
                distortion_coefficients,
                flags=cv2.SOLVEPNP_ITERATIVE
            )

            if success:

                rotation_matrix, _ = cv2.Rodrigues(
                    rotation_vector
                )

                pitch, yaw, roll = rotation_matrix_to_angles(
                    rotation_matrix
                )

                # ------------------------------------------------
                # SMOOTH VALUES
                # ------------------------------------------------

                yaw_history.append(yaw)
                pitch_history.append(pitch)
                roll_history.append(roll)

                smooth_yaw = average(
                    yaw_history
                )

                smooth_pitch = average(
                    pitch_history
                )

                smooth_roll = average(
                    roll_history
                )

                # ------------------------------------------------
                # MOVEMENT
                # ------------------------------------------------

                if previous_yaw is not None:

                    movement = (
                        abs(smooth_yaw - previous_yaw)
                        +
                        abs(smooth_pitch - previous_pitch)
                        +
                        abs(smooth_roll - previous_roll)
                    )

                    movement_values.append(
                        movement
                    )

                previous_yaw = smooth_yaw
                previous_pitch = smooth_pitch
                previous_roll = smooth_roll

                # ------------------------------------------------
                # HEAD DIRECTION
                # ------------------------------------------------

                if smooth_yaw < -15:

                    horizontal_direction = "LEFT"

                elif smooth_yaw > 15:

                    horizontal_direction = "RIGHT"

                else:

                    horizontal_direction = "CENTER"

                # ------------------------------------------------
                # VERTICAL DIRECTION
                # ------------------------------------------------

                if smooth_pitch < -12:

                    vertical_direction = "UP"

                elif smooth_pitch > 12:

                    vertical_direction = "DOWN"

                else:

                    vertical_direction = "CENTER"

                # ------------------------------------------------
                # HEAD TILT
                # ------------------------------------------------

                if smooth_roll < -12:

                    roll_direction = "TILT LEFT"

                elif smooth_roll > 12:

                    roll_direction = "TILT RIGHT"

                else:

                    roll_direction = "LEVEL"

                # ------------------------------------------------
                # STORE DATA
                # ------------------------------------------------

                yaw_values.append(
                    smooth_yaw
                )

                pitch_values.append(
                    smooth_pitch
                )

                roll_values.append(
                    smooth_roll
                )

                # ------------------------------------------------
                # DISPLAY
                # ------------------------------------------------

                cv2.putText(
                    frame,
                    f"Yaw: {smooth_yaw:.1f} deg",
                    (20, 35),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.65,
                    (0, 255, 0),
                    2
                )

                cv2.putText(
                    frame,
                    f"Pitch: {smooth_pitch:.1f} deg",
                    (20, 70),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.65,
                    (0, 255, 0),
                    2
                )

                cv2.putText(
                    frame,
                    f"Roll: {smooth_roll:.1f} deg",
                    (20, 105),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.65,
                    (0, 255, 0),
                    2
                )

                cv2.putText(
                    frame,
                    f"Horizontal: {horizontal_direction}",
                    (20, 145),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.65,
                    (255, 255, 0),
                    2
                )

                cv2.putText(
                    frame,
                    f"Vertical: {vertical_direction}",
                    (20, 180),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.65,
                    (255, 255, 0),
                    2
                )

                cv2.putText(
                    frame,
                    f"Tilt: {roll_direction}",
                    (20, 215),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.65,
                    (255, 255, 0),
                    2
                )

                # ------------------------------------------------
                # DRAW NOSE POINT
                # ------------------------------------------------

                nose_x = int(
                    landmarks[NOSE].x * width
                )

                nose_y = int(
                    landmarks[NOSE].y * height
                )

                cv2.circle(
                    frame,
                    (nose_x, nose_y),
                    5,
                    (0, 0, 255),
                    -1
                )

        else:

            cv2.putText(
                frame,
                "NO FACE DETECTED",
                (20, 40),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.8,
                (0, 0, 255),
                2
            )

        # ====================================================
        # DISPLAY
        # ====================================================

        cv2.imshow(
            "APTLY - Head Pose Analyzer",
            frame
        )

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

        timestamp += 33

# ============================================================
# RELEASE
# ============================================================

cap.release()
cv2.destroyAllWindows()

# ============================================================
# FINAL METRICS
# ============================================================

end_time = time.time()

total_duration = (
    end_time - start_time
)

if yaw_values:

    average_yaw = average(
        [abs(x) for x in yaw_values]
    )

    average_pitch = average(
        [abs(x) for x in pitch_values]
    )

    average_roll = average(
        [abs(x) for x in roll_values]
    )

else:

    average_yaw = 0
    average_pitch = 0
    average_roll = 0

if movement_values:

    average_movement = average(
        movement_values
    )

    total_movement = sum(
        movement_values
    )

else:

    average_movement = 0
    total_movement = 0

# ============================================================
# REPORT
# ============================================================

report = {

    "duration_seconds": round(
        total_duration,
        2
    ),

    "average_absolute_yaw": round(
        average_yaw,
        2
    ),

    "average_absolute_pitch": round(
        average_pitch,
        2
    ),

    "average_absolute_roll": round(
        average_roll,
        2
    ),

    "average_head_movement": round(
        average_movement,
        2
    ),

    "total_head_movement": round(
        total_movement,
        2
    )
}

with open(
    "head_pose.json",
    "w"
) as file:

    json.dump(
        report,
        file,
        indent=4
    )

# ============================================================
# PRINT REPORT
# ============================================================

print()
print("========================================")
print("        APTLY HEAD POSE REPORT")
print("========================================")

print(
    f"Duration: "
    f"{total_duration:.2f} seconds"
)

print(
    f"Average |Yaw|: "
    f"{average_yaw:.2f} degrees"
)

print(
    f"Average |Pitch|: "
    f"{average_pitch:.2f} degrees"
)

print(
    f"Average |Roll|: "
    f"{average_roll:.2f} degrees"
)

print(
    f"Average head movement: "
    f"{average_movement:.2f}"
)

print(
    f"Total head movement: "
    f"{total_movement:.2f}"
)

print()
print("Report saved to head_pose.json")
print("========================================")