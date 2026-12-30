import cv2
import mediapipe as mp
import urllib.request
import os
import math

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

# MediaPipe iris landmarks
LEFT_IRIS = [474, 475, 476, 477]
RIGHT_IRIS = [469, 470, 471, 472]

# Left eye
LEFT_OUTER = 263
LEFT_INNER = 362
LEFT_TOP = 386
LEFT_BOTTOM = 374

# Right eye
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
    x = sum(landmarks[i].x for i in indices) / len(indices)
    y = sum(landmarks[i].y for i in indices) / len(indices)

    return x, y


def eye_openness(landmarks, top, bottom, inner, outer):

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


def iris_horizontal_position(
    landmarks,
    iris_indices,
    inner_index,
    outer_index
):

    iris_x, _ = average_landmark(
        landmarks,
        iris_indices
    )

    inner_x = landmarks[inner_index].x
    outer_x = landmarks[outer_index].x

    left_x = min(inner_x, outer_x)
    right_x = max(inner_x, outer_x)

    width = right_x - left_x

    if width <= 0:
        return 0.5

    return (iris_x - left_x) / width


def iris_vertical_position(
    landmarks,
    iris_indices,
    top_index,
    bottom_index
):

    _, iris_y = average_landmark(
        landmarks,
        iris_indices
    )

    top_y = landmarks[top_index].y
    bottom_y = landmarks[bottom_index].y

    top = min(top_y, bottom_y)
    bottom = max(top_y, bottom_y)

    height = bottom - top

    if height <= 0:
        return 0.5

    return (iris_y - top) / height


with FaceLandmarker.create_from_options(options) as landmarker:

    timestamp = 0

    while True:

        ret, frame = cap.read()

        if not ret:
            print("ERROR: Could not read webcam.")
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

            # -----------------------------
            # EYE OPENNESS
            # -----------------------------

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

            eye_open = (
                left_open + right_open
            ) / 2

            # -----------------------------
            # EYE STATE
            # -----------------------------

            if eye_open < 0.18:
                eye_state = "CLOSED"

            elif eye_open < 0.23:
                eye_state = "BLINK / UNCERTAIN"

            else:
                eye_state = "OPEN"

            # -----------------------------
            # IRIS POSITION
            # -----------------------------

            left_h = iris_horizontal_position(
                landmarks,
                LEFT_IRIS,
                LEFT_INNER,
                LEFT_OUTER
            )

            right_h = iris_horizontal_position(
                landmarks,
                RIGHT_IRIS,
                RIGHT_INNER,
                RIGHT_OUTER
            )

            horizontal = (
                left_h + right_h
            ) / 2

            left_v = iris_vertical_position(
                landmarks,
                LEFT_IRIS,
                LEFT_TOP,
                LEFT_BOTTOM
            )

            right_v = iris_vertical_position(
                landmarks,
                RIGHT_IRIS,
                RIGHT_TOP,
                RIGHT_BOTTOM
            )

            vertical = (
                left_v + right_v
            ) / 2

            # -----------------------------
            # RAW GAZE
            # -----------------------------

            if eye_state == "CLOSED":

                gaze = "EYES CLOSED"

            else:

                if horizontal < 0.40:
                    horizontal_direction = "LEFT"

                elif horizontal > 0.60:
                    horizontal_direction = "RIGHT"

                else:
                    horizontal_direction = "CENTER"

                if vertical < 0.35:
                    vertical_direction = "UP"

                elif vertical > 0.65:
                    vertical_direction = "DOWN"

                else:
                    vertical_direction = "CENTER"

                gaze = (
                    horizontal_direction
                    + " / "
                    + vertical_direction
                )

            # -----------------------------
            # DRAW IRIS
            # -----------------------------

            h, w, _ = frame.shape

            for index in LEFT_IRIS + RIGHT_IRIS:

                x = int(landmarks[index].x * w)
                y = int(landmarks[index].y * h)

                cv2.circle(
                    frame,
                    (x, y),
                    2,
                    (0, 255, 0),
                    -1
                )

            # -----------------------------
            # DISPLAY
            # -----------------------------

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
                f"Openness: {eye_open:.3f}",
                (20, 65),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (255, 255, 255),
                2
            )

            cv2.putText(
                frame,
                f"Horizontal: {horizontal:.3f}",
                (20, 95),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (255, 255, 255),
                2
            )

            cv2.putText(
                frame,
                f"Vertical: {vertical:.3f}",
                (20, 125),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (255, 255, 255),
                2
            )

            cv2.putText(
                frame,
                f"Gaze: {gaze}",
                (20, 160),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7,
                (0, 255, 255),
                2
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

        cv2.imshow(
            "APTLY - Vision Engine",
            frame
        )

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

        timestamp += 33

cap.release()
cv2.destroyAllWindows()