import cv2
import mediapipe as mp
import urllib.request
import os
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

HISTORY_SIZE = 8

# ============================================================
# DOWNLOAD MODEL IF NEEDED
# ============================================================

if not os.path.exists(MODEL_PATH):
    print("Downloading MediaPipe face model...")
    urllib.request.urlretrieve(MODEL_URL, MODEL_PATH)
    print("Model downloaded.")

# ============================================================
# MEDIAPIPE SETUP
# ============================================================

BaseOptions = mp.tasks.BaseOptions
FaceLandmarker = mp.tasks.vision.FaceLandmarker
FaceLandmarkerOptions = mp.tasks.vision.FaceLandmarkerOptions
RunningMode = mp.tasks.vision.RunningMode

options = FaceLandmarkerOptions(
    base_options=BaseOptions(
        model_asset_path=MODEL_PATH
    ),
    running_mode=RunningMode.VIDEO,
    num_faces=1,
    min_face_detection_confidence=0.5,
    min_face_presence_confidence=0.5,
    min_tracking_confidence=0.5,
    output_face_blendshapes=True
)

# ============================================================
# BLENDSHAPE HELPER
# ============================================================

def get_blendshape(blendshapes, name):
    for item in blendshapes:
        if item.category_name == name:
            return item.score
    return 0.0


def average(values):
    if not values:
        return 0.0
    return sum(values) / len(values)


# ============================================================
# HISTORY
# ============================================================

smile_history = deque(maxlen=HISTORY_SIZE)
frown_history = deque(maxlen=HISTORY_SIZE)
brow_history = deque(maxlen=HISTORY_SIZE)
squint_history = deque(maxlen=HISTORY_SIZE)
jaw_history = deque(maxlen=HISTORY_SIZE)

# ============================================================
# CAMERA
# ============================================================

cap = cv2.VideoCapture(0)

if not cap.isOpened():
    print("ERROR: Could not access webcam.")
    exit()

# ============================================================
# ANALYTICS
# ============================================================

start_time = time.time()

expression_history = []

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

        if results.face_blendshapes:

            blendshapes = results.face_blendshapes[0]

            # ------------------------------------------------
            # SMILE
            # ------------------------------------------------

            smile_left = get_blendshape(
                blendshapes,
                "mouthSmileLeft"
            )

            smile_right = get_blendshape(
                blendshapes,
                "mouthSmileRight"
            )

            smile = (
                smile_left +
                smile_right
            ) / 2

            # ------------------------------------------------
            # FROWN
            # ------------------------------------------------

            frown_left = get_blendshape(
                blendshapes,
                "mouthFrownLeft"
            )

            frown_right = get_blendshape(
                blendshapes,
                "mouthFrownRight"
            )

            frown = (
                frown_left +
                frown_right
            ) / 2

            # ------------------------------------------------
            # BROW TENSION
            # ------------------------------------------------

            brow_left = get_blendshape(
                blendshapes,
                "browDownLeft"
            )

            brow_right = get_blendshape(
                blendshapes,
                "browDownRight"
            )

            brow_tension = (
                brow_left +
                brow_right
            ) / 2

            # ------------------------------------------------
            # EYE SQUINT
            # ------------------------------------------------

            squint_left = get_blendshape(
                blendshapes,
                "eyeSquintLeft"
            )

            squint_right = get_blendshape(
                blendshapes,
                "eyeSquintRight"
            )

            squint = (
                squint_left +
                squint_right
            ) / 2

            # ------------------------------------------------
            # JAW OPEN
            # ------------------------------------------------

            jaw_open = get_blendshape(
                blendshapes,
                "jawOpen"
            )

            # ------------------------------------------------
            # SMOOTHING
            # ------------------------------------------------

            smile_history.append(smile)
            frown_history.append(frown)
            brow_history.append(brow_tension)
            squint_history.append(squint)
            jaw_history.append(jaw_open)

            smooth_smile = average(smile_history)
            smooth_frown = average(frown_history)
            smooth_brow = average(brow_history)
            smooth_squint = average(squint_history)
            smooth_jaw = average(jaw_history)

            # =================================================
            # EXPRESSION CLASSIFICATION
            # =================================================

            if smooth_smile > 0.45:

                expression = "POSITIVE"

            elif (
                smooth_frown > 0.35
                and smooth_brow > 0.30
            ):

                expression = "NEGATIVE"

            elif smooth_brow > 0.45:

                expression = "TENSION"

            elif smooth_squint > 0.45:

                expression = "TENSION"

            else:

                expression = "NEUTRAL"

            # =================================================
            # SAVE TEMPORAL DATA
            # =================================================

            expression_history.append(
                {
                    "time": round(elapsed, 2),
                    "expression": expression,
                    "smile": round(smooth_smile, 3),
                    "frown": round(smooth_frown, 3),
                    "brow_tension": round(smooth_brow, 3),
                    "eye_squint": round(smooth_squint, 3),
                    "jaw_open": round(smooth_jaw, 3)
                }
            )

            # =================================================
            # DISPLAY
            # =================================================

            cv2.putText(
                frame,
                f"Expression: {expression}",
                (20, 40),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.75,
                (0, 255, 255),
                2
            )

            cv2.putText(
                frame,
                f"Smile: {smooth_smile:.2f}",
                (20, 80),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.60,
                (255, 255, 255),
                2
            )

            cv2.putText(
                frame,
                f"Frown: {smooth_frown:.2f}",
                (20, 115),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.60,
                (255, 255, 255),
                2
            )

            cv2.putText(
                frame,
                f"Brow tension: {smooth_brow:.2f}",
                (20, 150),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.60,
                (255, 255, 255),
                2
            )

            cv2.putText(
                frame,
                f"Eye squint: {smooth_squint:.2f}",
                (20, 185),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.60,
                (255, 255, 255),
                2
            )

            cv2.putText(
                frame,
                f"Jaw open: {smooth_jaw:.2f}",
                (20, 220),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.60,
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
        # WINDOW
        # ====================================================

        cv2.imshow(
            "APTLY - Affective Cue Analyzer",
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
# SAVE REPORT
# ============================================================

total_duration = time.time() - start_time

report = {
    "duration_seconds": round(total_duration, 2),
    "expression_samples": expression_history
}

with open(
    "emotion_report.json",
    "w"
) as file:

    json.dump(
        report,
        file,
        indent=4
    )

# ============================================================
# FINAL OUTPUT
# ============================================================

print()
print("========================================")
print("       APTLY AFFECTIVE REPORT")
print("========================================")

print(
    f"Duration: {total_duration:.2f} seconds"
)

print(
    f"Samples: {len(expression_history)}"
)

print()
print("Report saved to emotion_report.json")
print("========================================")