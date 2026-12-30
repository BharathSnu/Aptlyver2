import cv2
import mediapipe as mp
import urllib.request
import os
import json
import time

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

LEFT_IRIS = [474, 475, 476, 477]
RIGHT_IRIS = [469, 470, 471, 472]

LEFT_EYE_LEFT = 362
LEFT_EYE_RIGHT = 263

RIGHT_EYE_LEFT = 133
RIGHT_EYE_RIGHT = 33


def average_x(landmarks, indices):
    return sum(
        landmarks[i].x for i in indices
    ) / len(indices)


def calculate_eye_position(
    iris_x,
    corner1_x,
    corner2_x
):
    width = corner2_x - corner1_x

    if abs(width) < 0.0001:
        return 0.5

    return (
        iris_x - corner1_x
    ) / width


cap = cv2.VideoCapture(0)

if not cap.isOpened():
    print("ERROR: Could not access webcam.")
    exit()

calibration_data = {
    "center": [],
    "left": [],
    "right": [],
    "up": [],
    "down": []
}

instructions = [
    ("center", "LOOK DIRECTLY AT THE CAMERA"),
    ("left", "LOOK FAR LEFT"),
    ("right", "LOOK FAR RIGHT"),
    ("up", "LOOK UP"),
    ("down", "LOOK DOWN")
]

with FaceLandmarker.create_from_options(options) as landmarker:

    timestamp = 0

    for direction, instruction in instructions:

        print()
        print("================================")
        print(instruction)
        print("Get ready...")
        print("================================")

        start_wait = time.time()

        while time.time() - start_wait < 2:

            ret, frame = cap.read()

            if not ret:
                continue

            frame = cv2.flip(frame, 1)

            cv2.putText(
                frame,
                instruction,
                (30, 60),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.8,
                (0, 255, 0),
                2
            )

            cv2.putText(
                frame,
                "Starting soon...",
                (30, 100),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7,
                (255, 255, 255),
                2
            )

            cv2.imshow(
                "APTLY - Calibration",
                frame
            )

            if cv2.waitKey(1) & 0xFF == ord("q"):
                cap.release()
                cv2.destroyAllWindows()
                exit()

            timestamp += 33

        start_collecting = time.time()

        while time.time() - start_collecting < 3:

            ret, frame = cap.read()

            if not ret:
                continue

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

                left_iris = average_x(
                    landmarks,
                    LEFT_IRIS
                )

                right_iris = average_x(
                    landmarks,
                    RIGHT_IRIS
                )

                left_position = calculate_eye_position(
                    left_iris,
                    landmarks[LEFT_EYE_LEFT].x,
                    landmarks[LEFT_EYE_RIGHT].x
                )

                right_position = calculate_eye_position(
                    right_iris,
                    landmarks[RIGHT_EYE_LEFT].x,
                    landmarks[RIGHT_EYE_RIGHT].x
                )

                combined_position = (
                    left_position +
                    right_position
                ) / 2

                calibration_data[direction].append(
                    combined_position
                )

                cv2.putText(
                    frame,
                    f"{instruction}",
                    (30, 60),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.8,
                    (0, 255, 0),
                    2
                )

                cv2.putText(
                    frame,
                    f"Samples: {len(calibration_data[direction])}",
                    (30, 100),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.7,
                    (255, 255, 255),
                    2
                )

            cv2.imshow(
                "APTLY - Calibration",
                frame
            )

            if cv2.waitKey(1) & 0xFF == ord("q"):
                cap.release()
                cv2.destroyAllWindows()
                exit()

            timestamp += 33


cap.release()
cv2.destroyAllWindows()


# Calculate averages

calibration_results = {}

for direction, values in calibration_data.items():

    if values:

        calibration_results[direction] = (
            sum(values) / len(values)
        )

    else:

        calibration_results[direction] = None


print()
print("================================")
print("CALIBRATION RESULTS")
print("================================")

for direction, value in calibration_results.items():

    print(
        f"{direction.upper():8} : {value}"
    )


with open(
    "calibration_data.json",
    "w"
) as file:

    json.dump(
        calibration_results,
        file,
        indent=4
    )

print()
print("Calibration saved to calibration_data.json")