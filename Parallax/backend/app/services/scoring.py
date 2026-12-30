"""
Deterministic, normalized, and traceable interview performance scoring module.
"""

def calculate_score(vision: dict = None, emotion: dict = None, audio: dict = None, answer_quality: float = None) -> dict:
    """
    Calculate deterministic interview performance metrics combining answer quality, voice signals, and visual presence.
    Dynamic weighting redistributes weights when data sources are missing.
    """
    vision = vision or {}
    emotion = emotion or {}
    audio = audio or {}

    # Track availability
    has_vision = bool(
        vision and (
            "eye_contact_percentage" in vision or
            "look_away_percentage" in vision or
            "head_movement" in vision or
            "head_pose" in vision
        )
    )
    has_audio = bool(
        audio and (
            "fillerWords" in audio or
            "filler_word_count" in audio or
            "pauses" in audio or
            "pause_count" in audio or
            "subtitles" in audio or
            "transcript" in audio or
            "durationSeconds" in audio or
            "duration_seconds" in audio
        )
    )
    has_answer = answer_quality is not None

    # 1. AUDIO / COMMUNICATION METRICS & SCORE
    communication_score = 80.0
    audio_metrics_summary = {}

    if has_audio:
        # Extract text/word count
        subtitles = audio.get("subtitles") or audio.get("transcript") or ""
        total_words = len(subtitles.split()) if subtitles else 0

        # Extract filler count
        filler_words_obj = audio.get("fillerWords") or {}
        filler_count = (
            filler_words_obj.get("count")
            if isinstance(filler_words_obj, dict)
            else int(audio.get("filler_word_count", 0))
        )

        duration = float(audio.get("durationSeconds") or audio.get("duration_seconds") or 30.0)

        # Filler rate = fillers / total_words (or estimated words from duration)
        if total_words > 0:
            filler_rate = filler_count / max(1, total_words)
        else:
            estimated_words = max(1, int(duration * 2.5))
            filler_rate = filler_count / estimated_words

        # Pauses
        pauses_obj = audio.get("pauses") or {}
        pause_count = (
            pauses_obj.get("count")
            if isinstance(pauses_obj, dict)
            else int(audio.get("pause_count", 0))
        )
        pause_duration = (
            pauses_obj.get("totalDurationSeconds")
            if isinstance(pauses_obj, dict)
            else float(audio.get("pause_duration", 0.0))
        )

        pause_rate = pause_duration / max(1.0, duration)

        # Normalized penalties:
        # Filler penalty: <=2% filler rate is excellent (0 penalty), >=10% filler rate is max 35 penalty
        filler_penalty = min(35.0, (filler_rate / 0.10) * 35.0) if filler_rate > 0.02 else 0.0

        # Pause penalty: <=15% pause rate is normal (0 penalty), >=40% pause rate is max 25 penalty
        pause_penalty = min(25.0, ((pause_rate - 0.15) / 0.25) * 25.0) if pause_rate > 0.15 else 0.0

        communication_score = max(0.0, min(100.0, 100.0 - filler_penalty - pause_penalty))

        audio_metrics_summary = {
            "total_words": total_words,
            "duration_seconds": round(duration, 1),
            "filler_count": filler_count,
            "filler_rate": round(filler_rate, 4),
            "pause_count": pause_count,
            "pause_duration": round(pause_duration, 1),
            "pause_rate": round(pause_rate, 4),
            "filler_penalty": round(filler_penalty, 1),
            "pause_penalty": round(pause_penalty, 1),
        }

    # 2. VISION METRICS & SCORE
    visual_presence_score = 80.0
    vision_metrics_summary = {}

    if has_vision:
        eye_contact = float(vision.get("eye_contact_percentage", 80.0))
        look_away = float(vision.get("look_away_percentage", 20.0))
        blink_count = int(vision.get("blink_count", 0))

        head_pose = vision.get("head_pose") or {}
        head_movement = float(head_pose.get("average_head_movement", vision.get("head_movement", 1.0)))

        # Visual presence formula: 65% eye contact + 35% head stability
        head_stability_score = max(0.0, min(100.0, 100.0 - (head_movement * 10.0)))
        visual_presence_score = max(0.0, min(100.0, (eye_contact * 0.65) + (head_stability_score * 0.35)))

        vision_metrics_summary = {
            "eye_contact_percentage": round(eye_contact, 1),
            "look_away_percentage": round(look_away, 1),
            "blink_count": blink_count,
            "head_movement": round(head_movement, 1),
            "head_stability_score": round(head_stability_score, 1),
        }

    # 3. CONFIDENCE SCORE (Derived from actual evidence)
    confidence_components = []
    if has_vision:
        confidence_components.append(vision_metrics_summary.get("eye_contact_percentage", 80.0))
    if has_audio:
        confidence_components.append(communication_score)
    if has_answer:
        ans_100 = answer_quality if answer_quality > 10 else answer_quality * 10.0
        confidence_components.append(ans_100)

    if confidence_components:
        confidence_score = round(sum(confidence_components) / len(confidence_components), 1)
    else:
        confidence_score = 75.0

    dominant_expression = emotion.get("dominant_expression") or emotion.get("dominant_emotion") or "NEUTRAL"
    expression_confidence = float(emotion.get("confidence", 75.0))

    # 4. OVERALL SCORE & DYNAMIC WEIGHTING
    available_weights = {}

    if has_answer:
        ans_score_100 = answer_quality if answer_quality > 10 else answer_quality * 10.0
        available_weights["answer_quality"] = {"score": ans_score_100, "weight": 0.50}

    if has_audio:
        available_weights["communication"] = {"score": communication_score, "weight": 0.25}

    if has_vision:
        available_weights["visual_presence"] = {"score": visual_presence_score, "weight": 0.25}

    if not available_weights:
        overall_score = 75.0
        weights_applied = {"default": 1.0}
    else:
        total_weight = sum(item["weight"] for item in available_weights.values())
        weighted_sum = sum(item["score"] * item["weight"] for item in available_weights.values())
        overall_score = round(weighted_sum / total_weight, 1)
        weights_applied = {k: round(v["weight"] / total_weight, 2) for k, v in available_weights.items()}

    score_breakdown = {
        "overall_score": overall_score,
        "category_scores": {
            "answer_quality": round(available_weights.get("answer_quality", {}).get("score", answer_quality or 0), 1),
            "communication": round(communication_score, 1),
            "visual_presence": round(visual_presence_score, 1),
            "confidence": round(confidence_score, 1),
        },
        "weights_applied": weights_applied,
        "availability": {
            "has_answer_quality": has_answer,
            "has_audio_metrics": has_audio,
            "has_vision_metrics": has_vision,
        },
        "source_metrics": {
            "audio": audio_metrics_summary,
            "vision": vision_metrics_summary,
            "emotion": {
                "dominant_expression": dominant_expression,
                "confidence": expression_confidence,
                "note": "Expression used as weak behavioural indicator only",
            },
        },
        "scoring_formula_explanation": "Overall score calculated dynamically via normalized sum(category_score * weight) / sum(weights) across available data sources.",
    }

    return {
        "overall_score": overall_score,
        "confidence_score": confidence_score,
        "visual_presence_score": round(visual_presence_score, 1),
        "communication_score": round(communication_score, 1),
        "answer_quality_score": round(available_weights.get("answer_quality", {}).get("score", 80.0), 1),
        "dominant_expression": dominant_expression,
        "expression_confidence": expression_confidence,
        "eye_contact_percentage": vision_metrics_summary.get("eye_contact_percentage", 0.0),
        "look_away_percentage": vision_metrics_summary.get("look_away_percentage", 0.0),
        "head_movement": vision_metrics_summary.get("head_movement", 0.0),
        "score_breakdown": score_breakdown,
    }
