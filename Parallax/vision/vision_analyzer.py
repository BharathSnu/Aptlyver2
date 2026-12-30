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
# CONFIGURATION
# ============================================================

MODEL_URL = (
    "https://storage.googleapis.com/mediapipe-models/"
    "face_landmarker/face_landmarker/float16/latest/"
    "face_landmarker.task"
)

MODEL_PATH = "face_landmarker.task"

# Smoothing
HISTORY_SIZE = 5

# Head pose thresholds
YAW_THRESHOLD = 15
PITCH_THRESHOLD = 15
ROLL_THRESHOLD = 15

# ============================================================
# DOWNLOAD MODEL
# ============================================================

if not os.path.exists(MODEL_PATH):

    print("Downloading MediaPipe face model...")

    urllib.request.urlretrieve(
        MODEL_URL,
        MODEL_PATH
    )

    print("Model downloaded.")

# ============================================================
# MEDIAPIPE SETUP
# ============================================================

BaseOptions = mp.tasks.BaseOptions
FaceLandmarker = mp.tasks.vision.FaceLandmarker
FaceLandmarkerOptions = mp.tasks.vision.FaceLandmarkerOptions
VisionRunningMode = mp.tasks.vision.RunningMode

options = FaceLandmarkerOptions(
    base_options=BaseOptions(
        model_asset_path=MODEL_PATH
    ),
    running_mode=VisionRunningMode.VIDEO,
    num_faces=1,
    min_face_detection_confidence=0.5,
    min_face_presence_confidence=0.5,
    min_tracking_confidence=0.5
)

# ============================================================
# 3D FACE MODEL
# ============================================================

MODEL_POINTS = np.array([
    (0.0, 0.0, 0.0),          # Nose
    (0.0, -330.0, -65.0),     # Chin
    (-225.0, 170.0, -135.0),  # Left cheek
    (225.0, 170.0, -135.0),   # Right cheek
    (-150.0, -150.0, -125.0), # Left eye
    (150.0, -150.0, -125.0)   # Right eye
], dtype=np.float64)

# MediaPipe landmark indices
NOSE = 1
CHIN = 152
LEFT_CHEEK = 234
RIGHT_CHEEK = 454
LEFT_EYE = 263
RIGHT_EYE = 33

# ============================================================
# CAMERA
# ============================================================

cap = cv2.VideoCapture(0)

if not cap.isOpened():

    print("ERROR: Could not access webcam.")
    exit()

# ============================================================
# CAMERA PARAMETERS
# ============================================================

width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

if width == 0:
    width = 640

if height == 0:
    height = 480

focal_length = width

camera_matrix = np.array([
    [focal_length, 0, width / 2],
    [0, focal_length, height / 2],
    [0, 0, 1]
], dtype=np.float64)

dist_coeffs = np.zeros(
    (4, 1),
    dtype=np.float64
)

# ============================================================
# SMOOTHING
# ============================================================

yaw_history = deque(
    maxlen=HISTORY_SIZE
)

pitch_history = deque(
    maxlen=HISTORY_SIZE
)

roll_history = deque(
    maxlen=HISTORY_SIZE
)

# ============================================================
# ANALYTICS
# ============================================================

start_time = time.time()

previous_yaw = None
previous_pitch = None
previous_roll = None

yaw_values = []
pitch_values = []
roll_values = []

head_movement_values = []

head_turn_events = []

last_head_direction = "CENTER"

turn_start_time = None
turn_direction = None

# ============================================================
# HELPER
# ============================================================

def average(values):

    if not values:
        return 0

    return sum(values) / len(values)


# ============================================================
# MAIN LOOP
# ============================================================

with FaceLandmarker.create_from_options(
    options
) as landmarker:

    timestamp = 0

    while True:

        ret, frame = cap.read()

        if not ret:

            print("ERROR: Could not read webcam.")
            break

        # ----------------------------------------------------
        # MIRROR DISPLAY
        # ----------------------------------------------------

        frame = cv2.flip(
            frame,
            1
        )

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

        current_time = time.time()

        elapsed = (
            current_time -
            start_time
        )

        # ====================================================
        # FACE DETECTED
        # ====================================================

        if results.face_landmarks:

            landmarks = results.face_landmarks[0]

            h, w, _ = frame.shape

            # ------------------------------------------------
            # GET FACE POINTS
            # ------------------------------------------------

            image_points = np.array([
                (
                    landmarks[NOSE].x * w,
                    landmarks[NOSE].y * h
                ),

                (
                    landmarks[CHIN].x * w,
                    landmarks[CHIN].y * h
                ),

                (
                    landmarks[LEFT_CHEEK].x * w,
                    landmarks[LEFT_CHEEK].y * h
                ),

                (
                    landmarks[RIGHT_CHEEK].x * w,
                    landmarks[RIGHT_CHEEK].y * h
                ),

                (
                    landmarks[LEFT_EYE].x * w,
                    landmarks[LEFT_EYE].y * h
                ),

                (
                    landmarks[RIGHT_EYE].x * w,
                    landmarks[RIGHT_EYE].y * h
                )

            ], dtype=np.float64)

            # ------------------------------------------------
            # SOLVE HEAD POSE
            # ------------------------------------------------

            success, rotation_vector, translation_vector = cv2.solvePnP(
                MODEL_POINTS,
                image_points,
                camera_matrix,
                dist_coeffs,
                flags=cv2.SOLVEPNP_ITERATIVE
            )

            if success:

                rotation_matrix, _ = cv2.Rodrigues(
                    rotation_vector
                )

                # ------------------------------------------------
                # EXTRACT ROTATION ANGLES
                # ------------------------------------------------

                sy = math.sqrt(
                    rotation_matrix[0, 0] ** 2 +
                    rotation_matrix[1, 0] ** 2
                )

                singular = sy < 1e-6

                if not singular:

                    pitch = math.atan2(
                        rotation_matrix[2, 1],
                        rotation_matrix[2, 2]
                    )

                    yaw = math.atan2(
                        -rotation_matrix[2, 0],
                        sy
                    )

                    roll = math.atan2(
                        rotation_matrix[1, 0],
                        rotation_matrix[0, 0]
                    )

                else:

                    pitch = math.atan2(
                        -rotation_matrix[1, 2],
                        rotation_matrix[1, 1]
                    )

                    yaw = math.atan2(
                        -rotation_matrix[2, 0],
                        sy
                    )

                    roll = 0

                pitch = math.degrees(pitch)
                yaw = math.degrees(yaw)
                roll = math.degrees(roll)

                # ------------------------------------------------
                # SMOOTH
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
                # SAVE VALUES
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
                # HEAD MOVEMENT
                # ------------------------------------------------

                if previous_yaw is not None:

                    movement = math.sqrt(
                        (smooth_yaw - previous_yaw) ** 2 +
                        (smooth_pitch - previous_pitch) ** 2 +
                        (smooth_roll - previous_roll) ** 2
                    )

                    head_movement_values.append(
                        movement
                    )

                previous_yaw = smooth_yaw
                previous_pitch = smooth_pitch
                previous_roll = smooth_roll

                # =================================================
                # HEAD DIRECTION
                # =================================================

                # IMPORTANT:
                # Because the webcam display is mirrored,
                # yaw is inverted for human-facing LEFT/RIGHT.

                display_yaw = -smooth_yaw

                if display_yaw < -YAW_THRESHOLD:

                    horizontal_direction = "LEFT"

                elif display_yaw > YAW_THRESHOLD:

                    horizontal_direction = "RIGHT"

                else:

                    horizontal_direction = "CENTER"

                # ------------------------------------------------
                # UP / DOWN
                # ------------------------------------------------

                if smooth_pitch < -PITCH_THRESHOLD:

                    vertical_direction = "UP"

                elif smooth_pitch > PITCH_THRESHOLD:

                    vertical_direction = "DOWN"

                else:

                    vertical_direction = "CENTER"

                # ------------------------------------------------
                # HEAD TILT
                # ------------------------------------------------

                if smooth_roll < -ROLL_THRESHOLD:

                    tilt_direction = "LEFT"

                elif smooth_roll > ROLL_THRESHOLD:

                    tilt_direction = "RIGHT"

                else:

                    tilt_direction = "CENTER"

                # =================================================
                # FINAL HEAD STATE
                # =================================================

                head_direction = (
                    horizontal_direction
                    + " / "
                    + vertical_direction
                )

                # =================================================
                # HEAD TURN EVENT
                # =================================================

                current_direction = horizontal_direction

                if current_direction != last_head_direction:

                    if current_direction != "CENTER":

                        turn_start_time = elapsed
                        turn_direction = current_direction

                    else:

                        if turn_start_time is not None:

                            duration = (
                                elapsed -
                                turn_start_time
                            )

                            if duration >= 0.30:

                                head_turn_events.append({
                                    "start": round(
                                        turn_start_time,
                                        2
                                    ),
                                    "end": round(
                                        elapsed,
                                        2
                                    ),
                                    "duration": round(
                                        duration,
                                        2
                                    ),
                                    "direction": turn_direction
                                })

                        turn_start_time = None
                        turn_direction = None

                last_head_direction = current_direction

                # =================================================
                # DISPLAY
                # =================================================

                cv2.putText(
                    frame,
                    f"Yaw: {smooth_yaw:.1f}",
                    (20, 35),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.65,
                    (255, 255, 255),
                    2
                )

                cv2.putText(
                    frame,
                    f"Pitch: {smooth_pitch:.1f}",
                    (20, 70),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.65,
                    (255, 255, 255),
                    2
                )

                cv2.putText(
                    frame,
                    f"Roll: {smooth_roll:.1f}",
                    (20, 105),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.65,
                    (255, 255, 255),
                    2
                )

                cv2.putText(
                    frame,
                    f"Horizontal: {horizontal_direction}",
                    (20, 150),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.65,
                    (0, 255, 255),
                    2
                )

                cv2.putText(
                    frame,
                    f"Vertical: {vertical_direction}",
                    (20, 185),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.65,
                    (0, 255, 255),
                    2
                )

                cv2.putText(
                    frame,
                    f"Tilt: {tilt_direction}",
                    (20, 220),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.65,
                    (0, 255, 255),
                    2
                )

                cv2.putText(
                    frame,
                    f"Head: {head_direction}",
                    (20, 255),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.65,
                    (0, 255, 0),
                    2
                )

                # ------------------------------------------------
                # DRAW NOSE
                # ------------------------------------------------

                nose_x = int(
                    landmarks[NOSE].x * w
                )

                nose_y = int(
                    landmarks[NOSE].y * h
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
        # CAMERA WINDOW
        # ====================================================

        cv2.imshow(
            "APTLY - Head Pose Analyzer",
            frame
        )

        if cv2.waitKey(1) & 0xFF == ord("q"):

            break

        timestamp += 33

# ============================================================
# CLEANUP
# ============================================================

cap.release()

cv2.destroyAllWindows()

# ============================================================
# FINAL METRICS
# ============================================================

end_time = time.time()

total_duration = (
    end_time -
    start_time
)

if yaw_values:

    average_absolute_yaw = average(
        [abs(x) for x in yaw_values]
    )

    average_absolute_pitch = average(
        [abs(x) for x in pitch_values]
    )

    average_absolute_roll = average(
        [abs(x) for x in roll_values]
    )

else:

    average_absolute_yaw = 0
    average_absolute_pitch = 0
    average_absolute_roll = 0

if head_movement_values:

    average_head_movement = average(
        head_movement_values
    )

    total_head_movement = sum(
        head_movement_values
    )

else:

    average_head_movement = 0
    total_head_movement = 0

# ============================================================
# FINAL REPORT
# ============================================================

report = {

    "duration_seconds": round(
        total_duration,
        2
    ),

    "head_pose": {

        "average_absolute_yaw": round(
            average_absolute_yaw,
            2
        ),

        "average_absolute_pitch": round(
            average_absolute_pitch,
            2
        ),

        "average_absolute_roll": round(
            average_absolute_roll,
            2
        ),

        "average_head_movement": round(
            average_head_movement,
            2
        ),

        "total_head_movement": round(
            total_head_movement,
            2
        )
    },

    "head_turn_event_count": len(
        head_turn_events
    ),

    "head_turn_events": head_turn_events
}

# ============================================================
# SAVE REPORT
# ============================================================

with open(
    "head_pose_report.json",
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
print("       APTLY HEAD POSE REPORT")
print("========================================")

print(
    f"Interview duration: "
    f"{total_duration:.2f} seconds"
)

print(
    f"Average |Yaw|: "
    f"{average_absolute_yaw:.2f} degrees"
)

print(
    f"Average |Pitch|: "
    f"{average_absolute_pitch:.2f} degrees"
)

print(
    f"Average |Roll|: "
    f"{average_absolute_roll:.2f} degrees"
)

print(
    f"Average head movement: "
    f"{average_head_movement:.2f}"
)

print(
    f"Total head movement: "
    f"{total_head_movement:.2f}"
)

print(
    f"Head turn events: "
    f"{len(head_turn_events)}"
)

print()
print(
    "Report saved to head_pose_report.json"
)

print("========================================")