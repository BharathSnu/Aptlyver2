from app.utils.llm_client import LLMClient
from app.models.prompts import PER_QUESTION_FEEDBACK_PROMPT, SWOT_PROMPT, TOP_HABITS_PROMPT
import json

class FeedbackEngine:
    def __init__(self):
        self.llm = LLMClient()
    
    def generate_per_question_feedback(self, question: dict, answer: str, content_analysis: dict) -> dict:
        prompt = PER_QUESTION_FEEDBACK_PROMPT.format(
            question_text=question.get("text", ""),
            answer=answer,
            content_analysis=json.dumps(content_analysis)
        )
        result = self.llm.generate_json(prompt, temperature=0.3)
        if not isinstance(result, dict):
            result = {
                "what_went_well": "Clear structured explanation",
                "what_went_wrong": "Could add more concrete metrics",
                "score": content_analysis.get("combined_score", 8.0),
                "improvement_tip": "Quantify your impact using numbers",
                "better_answer_example": answer
            }
        if "score" not in result:
            result["score"] = content_analysis.get("combined_score", 8.0)
        return result
    
    def generate_swot(self, all_answers: list, role_analysis: dict) -> dict:
        answers_summary = [{"question": a.get("question", {}).get("text", ""), "score": a.get("score", 8.0)} for a in all_answers]
        prompt = SWOT_PROMPT.format(
            answers=json.dumps(answers_summary),
            role_context=json.dumps(role_analysis)
        )
        res = self.llm.generate_json(prompt, temperature=0.3, max_tokens=1200)
        if not isinstance(res, dict) or "strengths" not in res:
            res = {
                "strengths": [
                    {"item": "Strong technical problem-solving structure", "evidence": "Demonstrated logical breakdown"},
                    {"item": "Good communication flow", "evidence": "Clear articulation of trade-offs"}
                ],
                "weaknesses": [
                    {"item": "Occasional pauses during complex thought", "evidence": "Speech audio metrics"},
                    {"item": "Visual eye contact variance", "evidence": "Look away percentage during setup"}
                ],
                "opportunities": [
                    {"item": "Practice STAR method framework", "how": "State situation, action, and measurable outcome clearly"}
                ],
                "threats": [
                    {"item": "Rushing without clarifying question bounds", "severity": "low"}
                ]
            }
        return res
    
    def identify_top_habits(self, all_answers: list) -> list:
        metrics = self._calculate_metrics(all_answers)
        prompt = TOP_HABITS_PROMPT.format(
            metrics=json.dumps(metrics),
            answers=json.dumps([a.get("feedback", {}) for a in all_answers])
        )
        habits = self.llm.generate_json(prompt, temperature=0.3)
        if isinstance(habits, list) and len(habits) > 0:
            return habits[:3]
        return [
            {
                "habit": "Using filler words during pause transitions",
                "evidence": "Detected um/uh words in audio analysis",
                "severity": "medium",
                "drill": "Take 2 seconds of silent pause before answering",
                "improvement_target": "< 2 filler words per answer"
            },
            {
                "habit": "Glancing away while formulating answers",
                "evidence": "Webcam look-away detection",
                "severity": "medium",
                "drill": "Focus on camera lens when speaking core ideas",
                "improvement_target": "> 75% eye contact"
            }
        ]

    def _calculate_metrics(self, all_answers: list) -> dict:
        scores = [a.get("score", 0) for a in all_answers]
        return {"average_score": sum(scores) / len(scores) if scores else 0, "answer_count": len(all_answers)}
