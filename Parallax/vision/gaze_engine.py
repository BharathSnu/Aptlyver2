import cv2
import mediapipe as mp
import urllib.request
import os
import math
from collections import deque

MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task"
MODEL_PATH = "face_landmarker.task"

if not os.path.exists(MODEL_PATH):
    print("Downloading face tracking model...")
    urllib.request.urlretrieve(MODEL_URL, MODEL_PATH)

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

cap = cv2.VideoCapture(0)

if not cap.isOpened():
    print("ERROR: Could not access webcam.")
    exit()


LEFT_IRIS = [474, 475, 476, 477]
RIGHT_IRIS = [469, 470, 471, 472]

LEFT_OUTER = 263
LEFT_INNER = 362
LEFT_TOP = 386
LEFT_BOTTOM = 374

RIGHT_OUTER = 33
RIGHT_INNER = 133
RIGHT_TOP = 159
RIGHT_BOTTOM = 145


def distance(a, b):

    return math.sqrt(
        (a.x - b.x) ** 2 +
        (a.y - b.y) ** 2
    )


def average_landmark(landmarks, indices):

    x = sum(
        landmarks[i].x
        for i in indices
    ) / len(indices)

    y = sum(
        landmarks[i].y
        for i in indices
    ) / len(indices)

    return x, y


def eye_openness(
    landmarks,
    top,
    bottom,
    inner,
    outer
):

    vertical = distance(
        landmarks[top],
        landmarks[bottom]
    )

    horizontal = distance(
        landmarks[inner],
        landmarks[outer]
    )

    if horizontal == 0:
        return 0

    return vertical / horizontal


def iris_horizontal(
    landmarks,
    iris_indices,
    inner,
    outer
):

    iris_x, _ = average_landmark(
        landmarks,
        iris_indices
    )

    x1 = landmarks[inner].x
    x2 = landmarks[outer].x

    left = min(x1, x2)
    right = max(x1, x2)

    width = right - left

    if width <= 0:
        return 0.5

    return (iris_x - left) / width


def iris_vertical(
    landmarks,
    iris_indices,
    top,
    bottom
):

    _, iris_y = average_landmark(
        landmarks,
        iris_indices
    )

    y1 = landmarks[top].y
    y2 = landmarks[bottom].y

    top_y = min(y1, y2)
    bottom_y = max(y1, y2)

    height = bottom_y - top_y

    if height <= 0:
        return 0.5

    return (iris_y - top_y) / height


# --------------------------------------
# TEMPORAL BUFFERS
# --------------------------------------

horizontal_history = deque(maxlen=7)
vertical_history = deque(maxlen=7)

eye_history = deque(maxlen=5)


def average(values):

    if not values:
        return 0

    return sum(values) / len(values)


with FaceLandmarker.create_from_options(options) as landmarker:

    timestamp = 0

    while True:

        ret, frame = cap.read()

        if not ret:
            break

        frame = cv2.flip(frame, 1)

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

        if results.face_landmarks:

            landmarks = results.face_landmarks[0]

            # -------------------------
            # EYE OPENNESS
            # -------------------------

            left_open = eye_openness(
                landmarks,
                LEFT_TOP,
                LEFT_BOTTOM,
                LEFT_INNER,
                LEFT_OUTER
            )

            right_open = eye_openness(
                landmarks,
                RIGHT_TOP,
                RIGHT_BOTTOM,
                RIGHT_INNER,
                RIGHT_OUTER
            )

            openness = (
                left_open + right_open
            ) / 2

            eye_history.append(openness)

            smooth_eye = average(
                eye_history
            )

            if smooth_eye < 0.18:

                eye_state = "CLOSED"

            elif smooth_eye < 0.23:

                eye_state = "BLINK"

            else:

                eye_state = "OPEN"

            # -------------------------
            # RAW IRIS POSITION
            # -------------------------

            left_h = iris_horizontal(
                landmarks,
                LEFT_IRIS,
                LEFT_INNER,
                LEFT_OUTER
            )

            right_h = iris_horizontal(
                landmarks,
                RIGHT_IRIS,
                RIGHT_INNER,
                RIGHT_OUTER
            )

            horizontal = (
                left_h + right_h
            ) / 2

            left_v = iris_vertical(
                landmarks,
                LEFT_IRIS,
                LEFT_TOP,
                LEFT_BOTTOM
            )

            right_v = iris_vertical(
                landmarks,
                RIGHT_IRIS,
                RIGHT_TOP,
                RIGHT_BOTTOM
            )

            vertical = (
                left_v + right_v
            ) / 2

            # -------------------------
            # SMOOTH GAZE
            # -------------------------

            horizontal_history.append(
                horizontal
            )

            vertical_history.append(
                vertical
            )

            smooth_h = average(
                horizontal_history
            )

            smooth_v = average(
                vertical_history
            )

            # -------------------------
            # CLASSIFICATION
            # -------------------------

            if eye_state == "CLOSED":

                gaze = "EYES CLOSED"

            else:

                if smooth_h < 0.35:

                    horizontal_direction = "LEFT"

                elif smooth_h > 0.65:

                    horizontal_direction = "RIGHT"

                else:

                    horizontal_direction = "CENTER"

                if smooth_v < 0.40:

                    vertical_direction = "UP"

                elif smooth_v > 0.46:

                    vertical_direction = "DOWN"

                else:

                    vertical_direction = "CENTER"

                gaze = (
                    horizontal_direction
                    + " / "
                    + vertical_direction
                )

            # -------------------------
            # DISPLAY
            # -------------------------

            cv2.putText(
                frame,
                f"Eye state: {eye_state}",
                (20, 35),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7,
                (0, 255, 0),
                2
            )

            cv2.putText(
                frame,
                f"Raw H: {horizontal:.3f}",
                (20, 65),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (255, 255, 255),
                2
            )

            cv2.putText(
                frame,
                f"Smooth H: {smooth_h:.3f}",
                (20, 95),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (255, 255, 255),
                2
            )

            cv2.putText(
                frame,
                f"Raw V: {vertical:.3f}",
                (20, 125),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (255, 255, 255),
                2
            )

            cv2.putText(
                frame,
                f"Smooth V: {smooth_v:.3f}",
                (20, 155),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (255, 255, 255),
                2
            )

            cv2.putText(
                frame,
                f"GAZE: {gaze}",
                (20, 195),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.8,
                (0, 255, 255),
                2
            )

        else:

            cv2.putText(
                frame,
                "NO FACE",
                (20, 40),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.8,
                (0, 0, 255),
                2
            )

        cv2.imshow(
            "APTLY - Gaze Engine",
            frame
        )

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

        timestamp += 33

cap.release()
cv2.destroyAllWindows()