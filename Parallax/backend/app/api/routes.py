from fastapi import APIRouter, HTTPException, Body
from typing import Dict, Any, Optional
from app.models.schemas import (
    RoleAnalysisRequest, RoleAnalysisResponse,
    QuestionRequest, FollowUpRequest, AnswerAnalysisRequest,
    AnalyzeMetricsRequest, CreateSessionRequest, SubmitAnswerRequest
)
from app.engines.role_analysis import RoleAnalysisEngine
from app.engines.interview_gen import InterviewEngine
from app.engines.content_analysis import ContentAnalysisEngine
from app.engines.claim_engine import ClaimEngine
from app.engines.feedback_gen import FeedbackEngine
from app.engines.profile_gen import ProfileEngine
from app.engines.scheduler import Scheduler
from app.services.scoring import calculate_score
from app.services.session import session_manager

router = APIRouter()

role_engine = RoleAnalysisEngine()
interview_engine = InterviewEngine()
content_engine = ContentAnalysisEngine()
claim_engine = ClaimEngine()
feedback_engine = FeedbackEngine()
profile_engine = ProfileEngine()
scheduler = Scheduler()

# ── 1. ROLE ANALYSIS ──────────────────────────────────────────────────────
@router.post("/analyze-role", response_model=RoleAnalysisResponse)
async def analyze_role(request: RoleAnalysisRequest):
    try:
        return role_engine.analyze(request)
    except Exception as e:
        print(f"❌ Role Analysis Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ── 2. QUESTION GENERATION ──────────────────────────────────────────────
@router.post("/generate-questions")
async def generate_questions(request: QuestionRequest):
    try:
        questions = interview_engine.generate_questions(
            request.role_analysis,
            request.interview_type.value,
            request.count,
            request.difficulty
        )
        return {"questions": [q.dict() for q in questions]}
    except Exception as e:
        print(f"❌ Question Generation Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/generate-follow-up")
async def generate_follow_up(request: FollowUpRequest):
    try:
        return interview_engine.generate_follow_up(
            request.question, request.answer, request.interview_history,
            request.role_analysis, request.speech_analysis
        )
    except Exception as e:
        print(f"❌ Follow-up Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ── 3. ANSWER ANALYSIS ──────────────────────────────────────────────────
@router.post("/analyze-answer")
async def analyze_answer(request: AnswerAnalysisRequest):
    try:
        content_result = content_engine.analyze_full_answer(request.question, request.answer)
        claims = claim_engine.extract_claims(request.answer)
        verified_claims = claim_engine.verify_claims(claims, request.answer)
        feedback = feedback_engine.generate_per_question_feedback(
            request.question, request.answer, content_result
        )
        return {
            "content_analysis": content_result,
            "claims": verified_claims,
            "feedback": feedback,
            "score": content_result.get("overall", content_result.get("combined_score", 75.0))
        }
    except Exception as e:
        print(f"❌ Answer Analysis Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ── 4. METRICS / SCORING ─────────────────────────────────────────────────
@router.post("/analyze-metrics")
@router.post("/analyze")
async def analyze_behavioral_metrics(request: AnalyzeMetricsRequest = Body(...)):
    try:
        report = calculate_score(
            vision=request.vision or {},
            emotion=request.emotion or {},
            audio=request.audio or {}
        )
        return {
            "success": True,
            "report": report
        }
    except Exception as e:
        print(f"❌ Metrics Scoring Error: {e}")
        return {"success": False, "error": str(e)}

# ── 5. SESSION MANAGEMENT & ADAPTIVE ORCHESTRATION ───────────────────────
@router.post("/session/create")
async def create_session(request: CreateSessionRequest):
    try:
        role_req = RoleAnalysisRequest(jd_text=request.jd_text, resume_text=request.resume_text)
        role_res = role_engine.analyze(role_req)
        
        questions = interview_engine.generate_questions(
            role_analysis=role_res,
            interview_type=request.interview_type.value,
            count=request.question_count,
            difficulty=request.difficulty
        )

        session = session_manager.create_session(
            role_title=request.role_title,
            jd_text=request.jd_text,
            resume_text=request.resume_text,
            interview_type=request.interview_type.value,
            question_count=request.question_count,
            duration_minutes=request.duration_minutes,
            difficulty=request.difficulty,
            role_analysis=role_res.dict(),
            questions=[q.dict() for q in questions]
        )
        return session
    except Exception as e:
        print(f"❌ Create Session Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/session/{session_id}")
async def get_session(session_id: str):
    session = session_manager.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session

@router.post("/session/{session_id}/answer")
async def submit_session_answer(session_id: str, request: SubmitAnswerRequest):
    session = session_manager.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    orchestrator = session_manager.get_orchestrator(session_id)

    # Locate question being answered
    question = next((q for q in session["questions"] if q.get("id") == request.question_id), None)
    if not question:
        if orchestrator and orchestrator.state["questions_asked"]:
            question = orchestrator.state["questions_asked"][-1]
        else:
            question = session["questions"][min(session["current_question_index"], len(session["questions"]) - 1)]

    if orchestrator:
        orch_res = orchestrator.process_answer(
            question=question,
            answer_text=request.answer_text,
            audio_metrics=request.audio_metrics,
            vision_metrics=request.vision_metrics,
            emotion_metrics=request.emotion_metrics
        )
        
        # Sync answer into session store
        session["answers"].append(orch_res["answer_record"])
        
        if orch_res.get("next_question"):
            session["questions"].append(orch_res["next_question"])

        return {
            "status": "success",
            "answer_record": orch_res["answer_record"],
            "evaluation": orch_res["evaluation"],
            "follow_up_decision": orch_res["follow_up_decision"],
            "next_action": orch_res["next_action"],
            "next_question": orch_res["next_question"],
            "state_summary": orch_res["state_summary"]
        }
    else:
        # Basic fallback processing
        content_result = content_engine.analyze_full_answer(question, request.answer_text)
        feedback = feedback_engine.generate_per_question_feedback(question, request.answer_text, content_result)
        record = session_manager.add_answer(
            session_id=session_id,
            question_id=request.question_id,
            answer_text=request.answer_text,
            answer_analysis=content_result,
            feedback=feedback,
            audio_metrics=request.audio_metrics,
            vision_metrics=request.vision_metrics,
            emotion_metrics=request.emotion_metrics
        )
        return {"status": "success", "answer_record": record, "next_action": "NEXT_TOPIC"}

# ── 6. DETERMINISTIC FINAL REPORT GENERATION ────────────────────────────
@router.post("/generate-report")
async def generate_report(request: dict):
    try:
        all_answers = request.get("all_answers", [])
        role_analysis = request.get("role_analysis", {})
        session_id = request.get("session_id")
        
        if session_id:
            sess = session_manager.get_session(session_id)
            if sess:
                if not all_answers:
                    all_answers = sess.get("answers", [])
                if not role_analysis:
                    role_analysis = sess.get("role_analysis", {})

        swot = feedback_engine.generate_swot(all_answers, role_analysis)
        dna = profile_engine.generate_dna_profile(all_answers)
        habits = feedback_engine.identify_top_habits(all_answers)

        # Aggregate raw metrics across all answers
        eye_contacts = []
        look_aways = []
        head_movements = []

        total_words = 0
        total_duration = 0.0
        filler_count_total = 0
        pause_count_total = 0
        pause_duration_total = 0.0
        answer_scores = []

        for a in all_answers:
            # Answer score
            ans_score = a.get("score") or a.get("evaluation", {}).get("overall") or 75.0
            answer_scores.append(float(ans_score))

            # Vision metrics
            vm = a.get("vision_metrics") or {}
            if "eye_contact_percentage" in vm:
                eye_contacts.append(float(vm["eye_contact_percentage"]))
            if "look_away_percentage" in vm:
                look_aways.append(float(vm["look_away_percentage"]))
            if "head_pose" in vm and "average_head_movement" in vm["head_pose"]:
                head_movements.append(float(vm["head_pose"]["average_head_movement"]))
            elif "head_movement" in vm:
                head_movements.append(float(vm["head_movement"]))

            # Audio metrics
            am = a.get("audio_metrics") or {}
            dur = float(am.get("durationSeconds") or am.get("duration_seconds") or 0.0)
            total_duration += dur

            subtitles = am.get("subtitles") or am.get("transcript") or ""
            if subtitles:
                total_words += len(subtitles.split())

            filler_obj = am.get("fillerWords") or {}
            if isinstance(filler_obj, dict):
                filler_count_total += int(filler_obj.get("count", 0))
            else:
                filler_count_total += int(am.get("filler_word_count", 0))

            pauses_obj = am.get("pauses") or {}
            if isinstance(pauses_obj, dict):
                pause_count_total += int(pauses_obj.get("count", 0))
                pause_duration_total += float(pauses_obj.get("totalDurationSeconds", 0.0))
            else:
                pause_count_total += int(am.get("pause_count", 0))

        # Compute average answer quality
        avg_answer_quality = sum(answer_scores) / len(answer_scores) if answer_scores else 75.0

        # Construct aggregated vision and audio objects (only populated if data exists)
        agg_vision = {}
        if eye_contacts:
            agg_vision["eye_contact_percentage"] = sum(eye_contacts) / len(eye_contacts)
        if look_aways:
            agg_vision["look_away_percentage"] = sum(look_aways) / len(look_aways)
        if head_movements:
            agg_vision["head_movement"] = sum(head_movements) / len(head_movements)

        agg_audio = {}
        if total_duration > 0 or total_words > 0 or filler_count_total > 0:
            agg_audio = {
                "duration_seconds": total_duration,
                "transcript": " ".join([a.get("answer", "") for a in all_answers]),
                "filler_word_count": filler_count_total,
                "pause_count": pause_count_total,
                "pause_duration": pause_duration_total
            }

        # Deterministic scoring via calculate_score
        scoring_report = calculate_score(
            vision=agg_vision,
            emotion={"dominant_expression": "POSITIVE", "confidence": 80},
            audio=agg_audio,
            answer_quality=avg_answer_quality
        )

        report = {
            "overall_scores": {
                "overall": scoring_report["overall_score"],
                "answer_quality": round(avg_answer_quality, 1),
                "communication": scoring_report["communication_score"],
                "visual_presence": scoring_report["visual_presence_score"],
                "confidence": scoring_report["confidence_score"]
            },
            "score_breakdown": scoring_report["score_breakdown"],
            "behavioral_metrics": scoring_report,
            "swot_analysis": swot,
            "interview_dna": dna,
            "top_habits": habits,
            "per_question_answers": all_answers
        }

        if session_id and session_manager.get_session(session_id):
            session_manager.sessions[session_id]["final_report"] = report

        return report
    except Exception as e:
        print(f"❌ Report Error: {e}")
        return {"error": str(e)}

# ── 7. SCHEDULER, PROGRESS & VOCABULARY ────────────────────────────────────
@router.post("/create-schedule")
async def create_schedule(request: dict = Body(...)):
    user_id = request.get("user_id", "unknown")
    weak_areas = request.get("weak_areas", [])
    goals = request.get("goals", [])
    days = request.get("days_until_interview", 7)
    return scheduler.create_practice_schedule(user_id, weak_areas, goals, days)

@router.get("/track-progress/{user_id}")
async def track_progress(user_id: str):
    return scheduler.get_progress(user_id)

@router.get("/vocabulary/{user_id}")
async def get_vocabulary(user_id: str):
    return scheduler.get_vocabulary_recommendations(user_id)

