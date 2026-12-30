from app.utils.llm_client import LLMClient
from app.models.schemas import Question, RoleAnalysisResponse
from app.models.prompts import QUESTION_GENERATION_PROMPT, FOLLOW_UP_PROMPT
import uuid
import json

class InterviewEngine:
    def __init__(self):
        self.llm = LLMClient()
    
    def generate_questions(self, role_analysis: RoleAnalysisResponse, 
                          interview_type: str = "mixed",
                          count: int = 5,
                          difficulty: str = None) -> list:
        if not difficulty:
            difficulty = role_analysis.personalized_difficulty
        
        prompt = QUESTION_GENERATION_PROMPT.format(
            count=count,
            role_level=role_analysis.role_level,
            title=role_analysis.title,
            skills=", ".join(role_analysis.required_skills[:10]),
            industry=role_analysis.industry,
            focus_areas=", ".join(role_analysis.interview_focus_areas),
            difficulty=difficulty,
            interview_type=interview_type
        )
        
        questions_data = self.llm.generate_json(prompt, temperature=0.7, max_tokens=2000)
        if not isinstance(questions_data, list):
            questions_data = []
        
        questions = []
        for idx, q_data in enumerate(questions_data):
            if isinstance(q_data, dict) and "text" in q_data:
                questions.append(Question(
                    id=q_data.get("id", f"q_{idx+1}_{uuid.uuid4().hex[:4]}"),
                    text=q_data["text"],
                    type=q_data.get("type", "mixed"),
                    difficulty=q_data.get("difficulty", difficulty or "medium"),
                    expected_concepts=q_data.get("expected_concepts", []),
                    persona=q_data.get("persona", "Technical Interviewer")
                ))

        if not questions:
            # Fallback default questions if generator returns empty list
            default_questions = [
                {
                    "text": f"Can you describe your experience as a {role_analysis.title} and highlight a project where you used {role_analysis.required_skills[0] if role_analysis.required_skills else 'core engineering'} skills?",
                    "type": "behavioral",
                    "persona": "HR Manager"
                },
                {
                    "text": "Tell me about a complex technical decision or trade-off you had to make. What were the alternatives and why did you choose your approach?",
                    "type": "technical",
                    "persona": "Lead Architect"
                },
                {
                    "text": "How do you handle unexpected system failures or bugs under tight production deadlines?",
                    "type": "problem_solving",
                    "persona": "Engineering Director"
                }
            ]
            for i, q in enumerate(default_questions[:count]):
                questions.append(Question(
                    id=f"q_{i+1}",
                    text=q["text"],
                    type=q["type"],
                    difficulty=difficulty or "medium",
                    expected_concepts=role_analysis.required_skills[:3],
                    persona=q["persona"]
                ))

        return questions[:count]
    
    def generate_follow_up(self, question: Question, answer: str, 
                          interview_history: list,
                          role_analysis: RoleAnalysisResponse,
                          speech_analysis: dict = None) -> dict:
        if len(answer.strip()) < 30:
            return {
                "ask_follow_up": True,
                "question_text": "Could you elaborate a bit more on that point? I'd love to hear specific details or examples.",
                "reasoning": "Answer was brief",
                "focus_area": "completeness"
            }
        
        history_summary = json.dumps(interview_history[-3:]) if interview_history else "[]"
        
        prompt = FOLLOW_UP_PROMPT.format(
            question_text=question.text,
            answer=answer,
            history=history_summary,
            role_context=json.dumps(role_analysis.dict())
        )
        
        res = self.llm.generate_json(prompt, temperature=0.5)
        if not isinstance(res, dict):
            res = {
                "ask_follow_up": False,
                "question_text": "",
                "reasoning": "Sufficient detail",
                "focus_area": "none"
            }
        return res
