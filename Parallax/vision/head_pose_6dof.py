import cv2
import mediapipe as mp
import numpy as np
import math
import os
import urllib.request
from collections import deque


# ============================================================
# APTLY - TRUE MEDIAPIPE 3D FACE TRANSFORMATION
# ============================================================

MODEL_URL = (
    "https://storage.googleapis.com/mediapipe-models/"
    "face_landmarker/face_landmarker/float16/latest/"
    "face_landmarker.task"
)

MODEL_PATH = "face_landmarker.task"

SMOOTHING = 5

YAW_THRESHOLD = 12.0
PITCH_THRESHOLD = 12.0
ROLL_THRESHOLD = 12.0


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
# MEDIAPIPE
# ============================================================

BaseOptions = mp.tasks.BaseOptions

FaceLandmarker = mp.tasks.vision.FaceLandmarker

FaceLandmarkerOptions = (
    mp.tasks.vision.FaceLandmarkerOptions
)

RunningMode = mp.tasks.vision.RunningMode


options = FaceLandmarkerOptions(

    base_options=BaseOptions(
        model_asset_path=MODEL_PATH
    ),

    running_mode=RunningMode.VIDEO,

    num_faces=1,

    min_face_detection_confidence=0.6,

    min_face_presence_confidence=0.6,

    min_tracking_confidence=0.6,

    output_facial_transformation_matrixes=True

)


# ============================================================
# CAMERA
# ============================================================

cap = cv2.VideoCapture(0)

if not cap.isOpened():

    print("ERROR: Webcam could not be opened.")

    raise SystemExit


cap.set(
    cv2.CAP_PROP_FRAME_WIDTH,
    1280
)

cap.set(
    cv2.CAP_PROP_FRAME_HEIGHT,
    720
)


# ============================================================
# SMOOTHING
# ============================================================

yaw_history = deque(
    maxlen=SMOOTHING
)

pitch_history = deque(
    maxlen=SMOOTHING
)

roll_history = deque(
    maxlen=SMOOTHING
)


# ============================================================
# HELPERS
# ============================================================

def average(values):

    if not values:

        return 0.0

    return sum(values) / len(values)


def rotation_matrix_to_euler(matrix):

    """
    Convert a 3x3 rotation matrix into
    yaw, pitch and roll.

    """

    r00 = matrix[0, 0]
    r01 = matrix[0, 1]
    r02 = matrix[0, 2]

    r10 = matrix[1, 0]
    r11 = matrix[1, 1]
    r12 = matrix[1, 2]

    r20 = matrix[2, 0]
    r21 = matrix[2, 1]
    r22 = matrix[2, 2]


    # --------------------------------------------------------
    # Pitch
    # --------------------------------------------------------

    pitch = math.atan2(
        -r20,
        math.sqrt(
            r00 * r00 +
            r10 * r10
        )
    )


    # --------------------------------------------------------
    # Yaw
    # --------------------------------------------------------

    yaw = math.atan2(
        r10,
        r00
    )


    # --------------------------------------------------------
    # Roll
    # --------------------------------------------------------

    roll = math.atan2(
        r21,
        r22
    )


    return (

        math.degrees(yaw),

        math.degrees(pitch),

        math.degrees(roll)

    )


def classify_yaw(yaw):

    if yaw < -YAW_THRESHOLD:

        return "LEFT"

    if yaw > YAW_THRESHOLD:

        return "RIGHT"

    return "CENTER"


def classify_pitch(pitch):

    if pitch < -PITCH_THRESHOLD:

        return "UP"

    if pitch > PITCH_THRESHOLD:

        return "DOWN"

    return "CENTER"


def classify_roll(roll):

    if roll < -ROLL_THRESHOLD:

        return "TILT LEFT"

    if roll > ROLL_THRESHOLD:

        return "TILT RIGHT"

    return "STRAIGHT"


# ============================================================
# MAIN
# ============================================================

with FaceLandmarker.create_from_options(
    options
) as landmarker:

    timestamp = 0

    while True:

        ret, frame = cap.read()

        if not ret:

            print(
                "ERROR: Could not read webcam."
            )

            break


        # Mirror display
        frame = cv2.flip(
            frame,
            1
        )


        rgb = cv2.cvtColor(
            frame,
            cv2.COLOR_BGR2RGB
        )


        image = mp.Image(
            image_format=mp.ImageFormat.SRGB,
            data=rgb
        )


        results = landmarker.detect_for_video(
            image,
            timestamp
        )


        # ====================================================
        # FACE FOUND
        # ====================================================

        if (
            results.face_landmarks
            and
            results.facial_transformation_matrixes
        ):

            matrix = (
                results
                .facial_transformation_matrixes[0]
            )


            # ------------------------------------------------
            # MEDIA PIPE RETURNS A 4x4 TRANSFORMATION
            # ------------------------------------------------

            matrix = np.asarray(
                matrix,
                dtype=np.float64
            )


            if matrix.shape == (4, 4):

                rotation = matrix[
                    0:3,
                    0:3
                ]


                # ------------------------------------------------
                # REMOVE POSSIBLE NUMERICAL DRIFT
                # ------------------------------------------------

                u, _, vt = np.linalg.svd(
                    rotation
                )

                rotation = np.matmul(
                    u,
                    vt
                )


                # ------------------------------------------------
                # GET ANGLES
                # ------------------------------------------------

                yaw, pitch, roll = (
                    rotation_matrix_to_euler(
                        rotation
                    )
                )


                # ------------------------------------------------
                # SMOOTH
                # ------------------------------------------------

                yaw_history.append(
                    yaw
                )

                pitch_history.append(
                    pitch
                )

                roll_history.append(
                    roll
                )


                yaw = average(
                    yaw_history
                )

                pitch = average(
                    pitch_history
                )

                roll = average(
                    roll_history
                )


                # ------------------------------------------------
                # CLASSIFICATION
                # ------------------------------------------------

                yaw_state = classify_yaw(
                    yaw
                )

                pitch_state = classify_pitch(
                    pitch
                )

                roll_state = classify_roll(
                    roll
                )


                # ------------------------------------------------
                # TRANSLATION
                # ------------------------------------------------

                tx = matrix[
                    0,
                    3
                ]

                ty = matrix[
                    1,
                    3
                ]

                tz = matrix[
                    2,
                    3
                ]


                # ------------------------------------------------
                # DISPLAY ROTATION
                # ------------------------------------------------

                cv2.putText(

                    frame,

                    f"YAW: {yaw:+.1f} deg",

                    (20, 40),

                    cv2.FONT_HERSHEY_SIMPLEX,

                    0.7,

                    (0, 255, 255),

                    2

                )


                cv2.putText(

                    frame,

                    f"PITCH: {pitch:+.1f} deg",

                    (20, 80),

                    cv2.FONT_HERSHEY_SIMPLEX,

                    0.7,

                    (0, 255, 255),

                    2

                )


                cv2.putText(

                    frame,

                    f"ROLL: {roll:+.1f} deg",

                    (20, 120),

                    cv2.FONT_HERSHEY_SIMPLEX,

                    0.7,

                    (0, 255, 255),

                    2

                )


                # ------------------------------------------------
                # DISPLAY TRANSLATION
                # ------------------------------------------------

                cv2.putText(

                    frame,

                    f"X: {tx:+.2f}",

                    (20, 160),

                    cv2.FONT_HERSHEY_SIMPLEX,

                    0.55,

                    (255, 255, 255),

                    2

                )


                cv2.putText(

                    frame,

                    f"Y: {ty:+.2f}",

                    (20, 190),

                    cv2.FONT_HERSHEY_SIMPLEX,

                    0.55,

                    (255, 255, 255),

                    2

                )


                cv2.putText(

                    frame,

                    f"Z: {tz:+.2f}",

                    (20, 220),

                    cv2.FONT_HERSHEY_SIMPLEX,

                    0.55,

                    (255, 255, 255),

                    2

                )


                # ------------------------------------------------
                # DIRECTIONS
                # ------------------------------------------------

                cv2.putText(

                    frame,

                    f"HEAD: {yaw_state}",

                    (20, 270),

                    cv2.FONT_HERSHEY_SIMPLEX,

                    0.8,

                    (0, 255, 0),

                    2

                )


                cv2.putText(

                    frame,

                    f"VERTICAL: {pitch_state}",

                    (20, 310),

                    cv2.FONT_HERSHEY_SIMPLEX,

                    0.8,

                    (0, 255, 0),

                    2

                )


                cv2.putText(

                    frame,

                    f"TILT: {roll_state}",

                    (20, 350),

                    cv2.FONT_HERSHEY_SIMPLEX,

                    0.8,

                    (0, 255, 0),

                    2

                )


                # ------------------------------------------------
                # DRAW 3D FACE LANDMARKS
                # ------------------------------------------------

                for landmark in results.face_landmarks[0]:

                    x = int(
                        landmark.x *
                        frame.shape[1]
                    )

                    y = int(
                        landmark.y *
                        frame.shape[0]
                    )

                    cv2.circle(

                        frame,

                        (x, y),

                        1,

                        (0, 255, 0),

                        -1

                    )


            else:

                cv2.putText(

                    frame,

                    "INVALID TRANSFORMATION MATRIX",

                    (20, 40),

                    cv2.FONT_HERSHEY_SIMPLEX,

                    0.7,

                    (0, 0, 255),

                    2

                )


        else:

            cv2.putText(

                frame,

                "NO FACE / NO 3D TRANSFORM",

                (20, 40),

                cv2.FONT_HERSHEY_SIMPLEX,

                0.8,

                (0, 0, 255),

                2

            )


        # ====================================================
        # WINDOW
        # ====================================================

        cv2.imshow(

            "APTLY - MediaPipe 3D 6DoF",

            frame

        )


        key = cv2.waitKey(1) & 0xFF


        if key == ord("q"):

            break


        timestamp += 33


# ============================================================
# CLEANUP
# ============================================================

cap.release()

cv2.destroyAllWindows()

print()
print("========================================")
print("APTLY 3D 6DoF TEST COMPLETE")
print("========================================")