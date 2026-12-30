import json
import os


def load_json(filename):
    if not os.path.exists(filename):
        print(f"WARNING: {filename} not found.")
        return {}

    try:
        with open(filename, "r") as file:
            return json.load(file)
    except Exception as e:
        print(f"ERROR reading {filename}: {e}")
        return {}


def calculate_score(vision=None, emotion=None, audio=None):
    """
    Calculate interview performance scores.

    Parameters
    ----------
    vision : dict
        Vision metrics such as eye contact, look-away percentage,
        blink count and head movement.

    emotion : dict
        Facial-expression metrics.

    audio : dict
        Speech/audio metrics.

    Returns
    -------
    dict
        Final interview scoring report.
    """

    vision = vision or {}
    emotion = emotion or {}
    audio = audio or {}

    # ============================================================
    # VISION METRICS
    # ============================================================

    eye_contact = float(
        vision.get("eye_contact_percentage", 0)
    )

    look_away = float(
        vision.get("look_away_percentage", 0)
    )

    blink_count = int(
        vision.get("blink_count", 0)
    )

    head_pose = vision.get(
        "head_pose",
        {}
    )

    head_movement = float(
        head_pose.get(
            "average_head_movement",
            vision.get("head_movement", 0)
        )
    )

    # ============================================================
    # FACIAL EXPRESSION
    # ============================================================

    dominant_expression = emotion.get(
        "dominant_expression",
        emotion.get(
            "dominant_emotion",
            "NEUTRAL"
        )
    )

    expression_confidence = float(
        emotion.get(
            "confidence",
            emotion.get(
                "emotion_confidence",
                0
            )
        )
    )

    # ============================================================
    # AUDIO
    # ============================================================

    speech_rate = float(
        audio.get(
            "speech_rate",
            0
        )
    )

    pause_ratio = float(
        audio.get(
            "pause_ratio",
            0
        )
    )

    voice_confidence = float(
        audio.get(
            "voice_confidence",
            0
        )
    )

    duration_seconds = float(
        audio.get(
            "duration_seconds",
            0
        )
    )

    filler_word_count = int(
        audio.get(
            "filler_word_count",
            0
        )
    )

    pause_count = int(
        audio.get(
            "pause_count",
            0
        )
    )

    # ============================================================
    # CONFIDENCE SCORE
    # ============================================================

    confidence_score = 50

    confidence_score += (
        eye_contact - 50
    ) * 0.35

    confidence_score -= (
        look_away - 20
    ) * 0.20

    confidence_score -= (
        pause_ratio - 0.20
    ) * 20

    expression = str(
        dominant_expression
    ).lower()

    if expression in [
        "positive",
        "neutral"
    ]:
        confidence_score += 10

    elif expression in [
        "negative",
        "tension"
    ]:
        confidence_score -= 5

    confidence_score = max(
        0,
        min(
            100,
            confidence_score
        )
    )

    # ============================================================
    # NERVOUSNESS
    # ============================================================

    nervousness_score = 0

    nervousness_score += max(
        0,
        look_away - 20
    ) * 0.7

    nervousness_score += max(
        0,
        pause_ratio - 0.20
    ) * 40

    if expression in [
        "tension",
        "negative"
    ]:
        nervousness_score += 15

    nervousness_score = max(
        0,
        min(
            100,
            nervousness_score
        )
    )

    # ============================================================
    # STRESS
    # ============================================================

    stress_score = (
        nervousness_score * 0.6
        +
        max(
            0,
            head_movement
        ) * 0.4
    )

    stress_score = max(
        0,
        min(
            100,
            stress_score
        )
    )

    # ============================================================
    # ENGAGEMENT
    # ============================================================

    engagement_score = (
        eye_contact * 0.7
        +
        max(
            0,
            100 - look_away
        ) * 0.3
    )

    engagement_score = max(
        0,
        min(
            100,
            engagement_score
        )
    )

    # ============================================================
    # FINAL REPORT
    # ============================================================

    report = {

        "confidence_score": round(
            confidence_score,
            2
        ),

        "nervousness_score": round(
            nervousness_score,
            2
        ),

        "stress_score": round(
            stress_score,
            2
        ),

        "engagement_score": round(
            engagement_score,
            2
        ),

        "dominant_expression":
            dominant_expression,

        "expression_confidence":
            round(
                expression_confidence,
                2
            ),

        "eye_contact_percentage":
            round(
                eye_contact,
                2
            ),

        "look_away_percentage":
            round(
                look_away,
                2
            ),

        "blink_count":
            blink_count,

        "head_movement":
            round(
                head_movement,
                2
            ),

        "speech_rate":
            round(
                speech_rate,
                2
            ),

        "pause_ratio":
            round(
                pause_ratio,
                4
            ),

        "voice_confidence":
            round(
                voice_confidence,
                2
            ),

        "duration_seconds":
            round(
                duration_seconds,
                2
            ),

        "filler_word_count":
            filler_word_count,

        "pause_count":
            pause_count
    }

    return report


def calculate_score_from_files():
    """
    Backwards-compatible function.

    Reads the existing JSON files from the vision directory
    and generates final_report.json.
    """

    vision = load_json(
        "vision_report.json"
    )

    emotion = load_json(
        "emotion_report.json"
    )

    audio = load_json(
        "audio_report.json"
    )

    report = calculate_score(
        vision=vision,
        emotion=emotion,
        audio=audio
    )

    with open(
        "final_report.json",
        "w"
    ) as file:

        json.dump(
            report,
            file,
            indent=4
        )

    return report


if __name__ == "__main__":

    report = calculate_score_from_files()

    print()
    print("========================================")
    print("       APTLY INTERVIEW REPORT")
    print("========================================")

    print(
        f"Confidence  : "
        f"{report['confidence_score']:.1f}/100"
    )

    print(
        f"Nervousness : "
        f"{report['nervousness_score']:.1f}/100"
    )

    print(
        f"Stress      : "
        f"{report['stress_score']:.1f}/100"
    )

    print(
        f"Engagement  : "
        f"{report['engagement_score']:.1f}/100"
    )

    print(
        f"Expression  : "
        f"{report['dominant_expression']}"
    )

    print(
        f"Eye Contact : "
        f"{report['eye_contact_percentage']:.1f}%"
    )

    print(
        f"Blinks      : "
        f"{report['blink_count']}"
    )

    print()
    print("Saved -> final_report.json")
    print("========================================")