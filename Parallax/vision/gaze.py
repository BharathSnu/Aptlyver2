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


# Iris landmarks
LEFT_IRIS = [474, 475, 476, 477]
RIGHT_IRIS = [469, 470, 471, 472]

# Eye corners
LEFT_EYE_LEFT = 362
LEFT_EYE_RIGHT = 263

RIGHT_EYE_LEFT = 133
RIGHT_EYE_RIGHT = 33

# Upper/lower eyelid
LEFT_EYE_TOP = 386
LEFT_EYE_BOTTOM = 374

RIGHT_EYE_TOP = 159
RIGHT_EYE_BOTTOM = 145


def distance(p1, p2):
    return math.sqrt(
        (p1.x - p2.x) ** 2 +
        (p1.y - p2.y) ** 2
    )


def average_point(landmarks, indices, width, height):

    x = sum(landmarks[i].x for i in indices) / len(indices)
    y = sum(landmarks[i].y for i in indices) / len(indices)

    return int(x * width), int(y * height)


def eye_aspect_ratio(landmarks, top, bottom, left, right):

    vertical = distance(
        landmarks[top],
        landmarks[bottom]
    )

    horizontal = distance(
        landmarks[left],
        landmarks[right]
    )

    if horizontal == 0:
        return 0

    return vertical / horizontal


def calculate_ratio(iris_x, left_x, right_x):

    width = right_x - left_x

    if abs(width) < 0.0001:
        return 0.5

    return (iris_x - left_x) / width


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

            h, w, _ = frame.shape

            # --------------------------------
            # EYE OPENNESS
            # --------------------------------

            left_ear = eye_aspect_ratio(
                landmarks,
                LEFT_EYE_TOP,
                LEFT_EYE_BOTTOM,
                LEFT_EYE_LEFT,
                LEFT_EYE_RIGHT
            )

            right_ear = eye_aspect_ratio(
                landmarks,
                RIGHT_EYE_TOP,
                RIGHT_EYE_BOTTOM,
                RIGHT_EYE_LEFT,
                RIGHT_EYE_RIGHT
            )

            ear = (left_ear + right_ear) / 2

            # --------------------------------
            # CHECK WHETHER EYES ARE CLOSED
            # --------------------------------

            if ear < 0.18:

                gaze = "EYES CLOSED"

            else:

                # --------------------------------
                # IRIS POSITION
                # --------------------------------

                left_iris = average_point(
                    landmarks,
                    LEFT_IRIS,
                    w,
                    h
                )

                right_iris = average_point(
                    landmarks,
                    RIGHT_IRIS,
                    w,
                    h
                )

                # Normalized coordinates

                left_iris_x = (
                    sum(landmarks[i].x for i in LEFT_IRIS)
                    / len(LEFT_IRIS)
                )

                right_iris_x = (
                    sum(landmarks[i].x for i in RIGHT_IRIS)
                    / len(RIGHT_IRIS)
                )

                left_ratio = calculate_ratio(
                    left_iris_x,
                    landmarks[LEFT_EYE_LEFT].x,
                    landmarks[LEFT_EYE_RIGHT].x
                )

                right_ratio = calculate_ratio(
                    right_iris_x,
                    landmarks[RIGHT_EYE_LEFT].x,
                    landmarks[RIGHT_EYE_RIGHT].x
                )

                horizontal = (
                    left_ratio + right_ratio
                ) / 2

                # --------------------------------
                # GAZE CLASSIFICATION
                # --------------------------------

                if horizontal < 0.42:

                    horizontal_direction = "LEFT"

                elif horizontal > 0.58:

                    horizontal_direction = "RIGHT"

                else:

                    horizontal_direction = "CENTER"

                if horizontal_direction == "CENTER":

                    gaze = "LOOKING AT CAMERA"

                else:

                    gaze = horizontal_direction

                # Draw iris

                cv2.circle(
                    frame,
                    left_iris,
                    4,
                    (0, 255, 0),
                    -1
                )

                cv2.circle(
                    frame,
                    right_iris,
                    4,
                    (0, 255, 0),
                    -1
                )

            # --------------------------------
            # DISPLAY
            # --------------------------------

            cv2.putText(
                frame,
                f"Gaze: {gaze}",
                (20, 40),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.8,
                (0, 255, 0),
                2
            )
            if ear >= 0.18:
                cv2.putText(
                    frame,
                    f"Horizontal: {horizontal:.2f}",
                    (20, 110),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.7,
                    (255, 255, 255),
                    2
    )

            cv2.putText(
                frame,
                f"Eye openness: {ear:.2f}",
                (20, 75),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7,
                (255, 255, 255),
                2
            )

        cv2.imshow(
            "APTLY - Gaze Tracking",
            frame
        )

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

        timestamp += 33

cap.release()
cv2.destroyAllWindows()