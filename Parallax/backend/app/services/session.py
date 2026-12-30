import uuid
from typing import Dict, Any, Optional
from app.services.orchestrator import InterviewOrchestrator

class SessionManager:
    def __init__(self):
        self.sessions: Dict[str, Dict[str, Any]] = {}
        self.orchestrators: Dict[str, InterviewOrchestrator] = {}

    def create_session(self, role_title: str, jd_text: str, resume_text: Optional[str],
                       interview_type: str, question_count: int, difficulty: str,
                       role_analysis: dict, questions: list,
                       duration_minutes: Optional[Any] = 10) -> dict:
        import time
        session_id = f"sess_{uuid.uuid4().hex[:10]}"
        session = {
            "session_id": session_id,
            "status": "in_progress",
            "role_title": role_title,
            "jd_text": jd_text,
            "resume_text": resume_text,
            "interview_type": interview_type,
            "question_count": question_count,
            "duration_minutes": duration_minutes,
            "start_time": time.time(),
            "difficulty": difficulty,
            "role_analysis": role_analysis,
            "questions": questions,
            "current_question_index": 0,
            "answers": [],
            "combined_metrics": {
                "total_filler_words": 0,
                "total_pauses": 0,
                "avg_eye_contact": 0.0,
                "eye_contact_samples": []
            },
            "final_report": None
        }
        self.sessions[session_id] = session
        self.orchestrators[session_id] = InterviewOrchestrator(session)
        return session

    def get_session(self, session_id: str) -> Optional[dict]:
        return self.sessions.get(session_id)

    def get_orchestrator(self, session_id: str) -> Optional[InterviewOrchestrator]:
        return self.orchestrators.get(session_id)

    def add_answer(self, session_id: str, question_id: str, answer_text: str,
                   answer_analysis: dict, feedback: dict,
                   audio_metrics: Optional[dict] = None,
                   vision_metrics: Optional[dict] = None,
                   emotion_metrics: Optional[dict] = None) -> Optional[dict]:
        session = self.get_session(session_id)
        if not session:
            return None

        question = next((q for q in session["questions"] if q.get("id") == question_id), None)
        if not question and session["current_question_index"] < len(session["questions"]):
            question = session["questions"][session["current_question_index"]]

        answer_record = {
            "question": question or {"id": question_id, "text": "Interview Question"},
            "answer": answer_text,
            "analysis": answer_analysis,
            "feedback": feedback,
            "score": feedback.get("score", answer_analysis.get("overall", answer_analysis.get("combined_score", 80.0))),
            "audio_metrics": audio_metrics or {},
            "vision_metrics": vision_metrics or {},
            "emotion_metrics": emotion_metrics or {}
        }

        session["answers"].append(answer_record)
        return answer_record

session_manager = SessionManager()
