import cv2
import mediapipe as mp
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
# LANDMARKS
# ============================================================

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

# ============================================================
# HELPER FUNCTIONS
# ============================================================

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


def average(values):
    if not values:
        return 0

    return sum(values) / len(values)


# ============================================================
# TEMPORAL FILTERS
# ============================================================

horizontal_history = deque(maxlen=7)
vertical_history = deque(maxlen=7)
eye_history = deque(maxlen=3)

# ============================================================
# ANALYTICS VARIABLES
# ============================================================

start_time = time.time()

last_state = None
last_frame_time = time.time()

look_away_start = None
look_away_direction = None

look_away_events = []

eye_contact_time = 0
look_away_time = 0

blink_count = 0
last_blink_time = -999

LOOK_AWAY_MINIMUM = 0.40
BLINK_THRESHOLD = 0.25
BLINK_COOLDOWN = 0.18

# ============================================================
# MAIN LOOP
# ============================================================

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

        current_time = time.time()
        elapsed = current_time - start_time

        # ====================================================
        # FACE DETECTED
        # ====================================================

        if results.face_landmarks:

            landmarks = results.face_landmarks[0]

            # =================================================
            # EYE OPENNESS
            # =================================================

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

            # =================================================
            # EYE STATE
            # =================================================

            if smooth_eye < 0.18:

                eye_state = "CLOSED"

            elif smooth_eye < 0.25:

                eye_state = "BLINK"

            else:

                eye_state = "OPEN"

            # =================================================
            # BLINK DETECTION
            # =================================================

            if (
                smooth_eye < BLINK_THRESHOLD
                and smooth_eye > 0.08
                and current_time - last_blink_time > BLINK_COOLDOWN
            ):
                blink_count += 1
                last_blink_time = current_time

            # =================================================
            # HORIZONTAL GAZE
            # =================================================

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

            # =================================================
            # VERTICAL GAZE
            # =================================================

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

            # =================================================
            # SMOOTHING
            # =================================================

            horizontal_history.append(horizontal)
            vertical_history.append(vertical)

            smooth_h = average(
                horizontal_history
            )

            smooth_v = average(
                vertical_history
            )

            # =================================================
            # GAZE CLASSIFICATION
            # =================================================

            if eye_state in ["CLOSED", "BLINK"]:

                gaze_state = "BLINK"

                horizontal_direction = "CENTER"

                vertical_direction = "CENTER"

            else:

                # Horizontal
                if smooth_h < 0.35:

                    horizontal_direction = "LEFT"

                elif smooth_h > 0.65:

                    horizontal_direction = "RIGHT"

                else:

                    horizontal_direction = "CENTER"

                # Vertical
                if smooth_v < 0.38:

                    vertical_direction = "UP"

                elif smooth_v > 0.46:

                    vertical_direction = "DOWN"

                else:

                    vertical_direction = "CENTER"

                gaze_state = (
                    horizontal_direction
                    + " / "
                    + vertical_direction
                )

            # =================================================
            # EYE CONTACT DECISION
            # =================================================

            if eye_state in ["CLOSED", "BLINK"]:

                contact_state = "BLINK"

            elif horizontal_direction == "CENTER":

                contact_state = "CAMERA"

            else:

                contact_state = "LOOK_AWAY"

            # =================================================
            # TIME ACCUMULATION
            # =================================================

            frame_delta = (
                current_time - last_frame_time
            )

            if frame_delta < 0:
                frame_delta = 0

            if frame_delta > 0.2:
                frame_delta = 0.2

            if contact_state == "CAMERA":

                eye_contact_time += frame_delta

            elif contact_state == "LOOK_AWAY":

                look_away_time += frame_delta

            last_frame_time = current_time

            # =================================================
            # LOOK-AWAY EVENT DETECTION
            # =================================================

            if contact_state == "LOOK_AWAY":

                if look_away_start is None:

                    look_away_start = elapsed

                    look_away_direction = gaze_state

            else:

                if look_away_start is not None:

                    duration = (
                        elapsed - look_away_start
                    )

                    if duration >= LOOK_AWAY_MINIMUM:

                        look_away_events.append(
                            {
                                "start": round(
                                    look_away_start,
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
                                "direction": look_away_direction
                            }
                        )

                    look_away_start = None
                    look_away_direction = None

            last_state = contact_state

            # =================================================
            # DISPLAY
            # =================================================

            cv2.putText(
                frame,
                f"Eye state: {eye_state}",
                (20, 35),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.65,
                (0, 255, 0),
                2
            )

            cv2.putText(
                frame,
                f"Openness: {smooth_eye:.3f}",
                (20, 65),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.55,
                (255, 255, 255),
                2
            )

            cv2.putText(
                frame,
                f"H: {smooth_h:.3f}",
                (20, 95),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.55,
                (255, 255, 255),
                2
            )

            cv2.putText(
                frame,
                f"V: {smooth_v:.3f}",
                (20, 125),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.55,
                (255, 255, 255),
                2
            )

            cv2.putText(
                frame,
                f"Gaze: {gaze_state}",
                (20, 160),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.65,
                (0, 255, 255),
                2
            )

            cv2.putText(
                frame,
                f"Contact: {contact_state}",
                (20, 195),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.65,
                (255, 255, 0),
                2
            )

            cv2.putText(
                frame,
                f"Eye contact: {eye_contact_time:.1f}s",
                (20, 230),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (255, 255, 255),
                2
            )

            cv2.putText(
                frame,
                f"Look away: {look_away_time:.1f}s",
                (20, 265),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (255, 255, 255),
                2
            )

            cv2.putText(
                frame,
                f"Look-away events: {len(look_away_events)}",
                (20, 300),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (255, 255, 255),
                2
            )

            cv2.putText(
                frame,
                f"Blinks: {blink_count}",
                (20, 335),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (255, 255, 255),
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

        # ====================================================
        # SHOW CAMERA
        # ====================================================

        cv2.imshow(
            "APTLY - Eye Contact Analyzer",
            frame
        )

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

        timestamp += 33

# ============================================================
# RELEASE CAMERA
# ============================================================

cap.release()
cv2.destroyAllWindows()

# ============================================================
# FINISH FINAL LOOK-AWAY EVENT
# ============================================================

end_time = time.time()

total_duration = (
    end_time - start_time
)

if look_away_start is not None:

    duration = (
        total_duration
        - look_away_start
    )

    if duration >= LOOK_AWAY_MINIMUM:

        look_away_events.append(
            {
                "start": round(
                    look_away_start,
                    2
                ),
                "end": round(
                    total_duration,
                    2
                ),
                "duration": round(
                    duration,
                    2
                ),
                "direction": look_away_direction
            }
        )

# ============================================================
# CALCULATE FINAL METRICS
# ============================================================

if total_duration > 0:

    eye_contact_percentage = (
        eye_contact_time
        / total_duration
    ) * 100

    look_away_percentage = (
        look_away_time
        / total_duration
    ) * 100

else:

    eye_contact_percentage = 0
    look_away_percentage = 0

# ============================================================
# LONGEST LOOK-AWAY
# ============================================================

if look_away_events:

    longest_look_away = max(
        event["duration"]
        for event in look_away_events
    )

else:

    longest_look_away = 0

# ============================================================
# FINAL REPORT
# ============================================================

report = {
    "duration_seconds": round(
        total_duration,
        2
    ),

    "eye_contact_percentage": round(
        eye_contact_percentage,
        2
    ),

    "look_away_percentage": round(
        look_away_percentage,
        2
    ),

    "blink_count": blink_count,

    "look_away_event_count": len(
        look_away_events
    ),

    "longest_look_away_seconds": round(
        longest_look_away,
        2
    ),

    "look_away_events": look_away_events
}

# ============================================================
# SAVE JSON
# ============================================================

with open(
    "interview_vision.json",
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
print("        APTLY VISION REPORT")
print("========================================")

print(
    f"Interview duration: "
    f"{total_duration:.2f} seconds"
)

print(
    f"Eye contact: "
    f"{eye_contact_percentage:.2f}%"
)

print(
    f"Look-away: "
    f"{look_away_percentage:.2f}%"
)

print(
    f"Blink count: "
    f"{blink_count}"
)

print(
    f"Look-away events: "
    f"{len(look_away_events)}"
)

print(
    f"Longest look-away: "
    f"{longest_look_away:.2f} seconds"
)

print()
print("Look-away events:")

for event in look_away_events:

    print(
        f"  {event['start']}s -> "
        f"{event['end']}s | "
        f"{event['duration']}s | "
        f"{event['direction']}"
    )

print()
print("Report saved to interview_vision.json")
print("========================================")