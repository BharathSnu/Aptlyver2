import uuid
import json
from typing import Dict, Any, List, Optional
from app.utils.llm_client import LLMClient
from app.engines.content_analysis import ContentAnalysisEngine

class InterviewOrchestrator:
    def __init__(self, session_data: Dict[str, Any]):
        self.llm = LLMClient()
        self.content_engine = ContentAnalysisEngine()
        
        self.session_id = session_data.get("session_id")
        self.role_title = session_data.get("role_title", "Software Engineer")
        self.jd_text = session_data.get("jd_text", "")
        self.role_analysis = session_data.get("role_analysis", {})
        self.question_count = session_data.get("question_count", 5)
        self.duration_minutes = session_data.get("duration_minutes", 10)
        self.start_time = session_data.get("start_time", 0)
        
        required_skills = self.role_analysis.get("required_skills", [])
        if not required_skills:
            required_skills = ["Core Engineering", "Problem Solving", "System Design", "Communication"]
            
        self.state = {
            "session_id": self.session_id,
            "role_title": self.role_title,
            "duration_minutes": self.duration_minutes,
            "start_time": self.start_time,
            "required_skills": required_skills,
            "skills_covered": [],
            "skills_not_covered": list(required_skills),
            "questions_asked": [],
            "answers": [],
            "evaluations": [],
            "follow_up_history": [],
            "current_topic_index": 0,
            "current_topic_follow_ups": 0,
            "max_follow_ups_per_topic": 1,
            "total_questions_asked": 0,
            "status": "in_progress"
        }

    def process_answer(
        self,
        question: Dict[str, Any],
        answer_text: str,
        audio_metrics: Optional[Dict[str, Any]] = None,
        vision_metrics: Optional[Dict[str, Any]] = None,
        emotion_metrics: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Runs answer evaluation -> state update -> follow-up decision -> next question generation.
        """
        # Step 1: Content & STAR/Technical Analysis via Content Engine
        evaluation = self.content_engine.analyze_full_answer(question, answer_text)
        overall_ans_score = evaluation.get("overall", 75.0)

        # Step 2: Follow-Up Decision Engine via LLM
        follow_up_decision = self._decide_follow_up(
            question=question,
            answer_text=answer_text,
            evaluation=evaluation
        )

        # Apply follow-up safety limits (Max 1-2 per topic, prevent infinite loops)
        should_ask_follow_up = False
        if follow_up_decision.get("follow_up_needed", False):
            if self.state["current_topic_follow_ups"] < self.state["max_follow_ups_per_topic"]:
                should_ask_follow_up = True

        # Step 3: Record Answer and State
        answer_record = {
            "question_id": question.get("id"),
            "question": question,
            "answer": answer_text,
            "evaluation": evaluation,
            "score": overall_ans_score,
            "audio_metrics": audio_metrics or {},
            "vision_metrics": vision_metrics or {},
            "emotion_metrics": emotion_metrics or {},
            "is_follow_up": question.get("is_follow_up", False)
        }

        self.state["answers"].append(answer_record)
        self.state["questions_asked"].append(question)
        self.state["evaluations"].append(evaluation)

        # Update covered skills
        concepts = question.get("expected_concepts", [])
        for concept in concepts:
            if concept not in self.state["skills_covered"]:
                self.state["skills_covered"].append(concept)
            if concept in self.state["skills_not_covered"]:
                self.state["skills_not_covered"].remove(concept)

        # Step 4: Determine Next Question / Topic Strategy & Time Check
        import time
        elapsed_sec = time.time() - (self.start_time or time.time())
        is_adaptive = self.duration_minutes == 'adaptive'
        target_max_sec = 600 if is_adaptive else (float(self.duration_minutes or 10) * 60)

        # Time constraint check (grace period: wraps up if remaining time < 90s)
        time_expired = not is_adaptive and (elapsed_sec >= (target_max_sec - 90))

        if time_expired:
            self.state["status"] = "completed"
            next_action = "WRAP_UP"
            next_question = None
        elif should_ask_follow_up and follow_up_decision.get("follow_up_question"):
            self.state["current_topic_follow_ups"] += 1
            follow_up_q = {
                "id": f"q_followup_{uuid.uuid4().hex[:6]}",
                "text": follow_up_decision["follow_up_question"],
                "type": question.get("type", "follow_up"),
                "difficulty": question.get("difficulty", "medium"),
                "expected_concepts": question.get("expected_concepts", []),
                "persona": question.get("persona", "AI Interviewer"),
                "is_follow_up": True,
                "parent_question_id": question.get("id")
            }
            next_action = "FOLLOW_UP"
            next_question = follow_up_q
        else:
            # Advance topic
            self.state["current_topic_index"] += 1
            self.state["current_topic_follow_ups"] = 0

            # Check if total topics reached
            if self.state["current_topic_index"] >= self.question_count:
                self.state["status"] = "completed"
                next_action = "WRAP_UP"
                next_question = None
            else:
                next_action = "NEXT_TOPIC"
                next_question = self._select_next_topic_question()

        return {
            "evaluation": evaluation,
            "answer_record": answer_record,
            "follow_up_decision": follow_up_decision,
            "next_action": next_action,
            "next_question": next_question,
            "state_summary": {
                "skills_covered": self.state["skills_covered"],
                "skills_not_covered": self.state["skills_not_covered"],
                "current_topic_index": self.state["current_topic_index"],
                "total_topics": self.question_count,
                "status": self.state["status"]
            }
        }

    def _decide_follow_up(self, question: Dict[str, Any], answer_text: str, evaluation: Dict[str, Any]) -> Dict[str, Any]:
        """
        Calls LLM with context to determine if follow-up question is needed.
        """
        words = len(answer_text.strip().split())
        
        # Rule check: if answer is extremely complete (> 120 words and score > 85), no follow-up needed
        if words > 120 and evaluation.get("overall", 0) > 85:
            return {
                "answer_quality": evaluation.get("overall", 85),
                "follow_up_needed": False,
                "follow_up_reason": "Answer was detailed and complete",
                "follow_up_question": "",
                "next_question_strategy": "NEW_TOPIC"
            }

        prompt = f"""
        You are an expert AI Interviewer conducting a live adaptive interview for a {self.role_title} role.
        
        Question Asked: "{question.get('text')}"
        Candidate's Answer: "{answer_text}"
        Answer Scores: Relevance={evaluation.get('relevance')}, Completeness={evaluation.get('completeness')}, Clarity={evaluation.get('clarity')}
        
        Follow-up Criteria:
        1. Candidate gave a brief or vague answer (< 40 words).
        2. Candidate claimed experience without specific evidence or metrics.
        3. Candidate mentioned an interesting design decision, tool, or system trade-off that requires deeper probing.
        4. Technical explanation was incomplete or lacked trade-offs.
        
        If follow-up is needed, craft a sharp, direct follow-up question referencing specific words from the candidate's answer.
        
        Return ONLY valid JSON:
        {{
            "answer_quality": {evaluation.get('overall', 75)},
            "follow_up_needed": true/false,
            "follow_up_reason": "Reason for follow-up or skipping",
            "follow_up_question": "Direct context-aware follow-up question (or empty string)",
            "next_question_strategy": "FOLLOW_UP or NEW_TOPIC"
        }}
        """

        try:
            res = self.llm.generate_json(prompt, temperature=0.4)
            if isinstance(res, dict) and "follow_up_needed" in res:
                return res
        except Exception as e:
            print(f"⚠️ Follow-up decision error: {e}")

        # Fallback decision rule if LLM call fails
        if words < 35:
            return {
                "answer_quality": evaluation.get("overall", 60),
                "follow_up_needed": True,
                "follow_up_reason": "Answer was brief and lacked specific examples.",
                "follow_up_question": f"Could you elaborate further on how you handled this in your past projects?",
                "next_question_strategy": "FOLLOW_UP"
            }

        return {
            "answer_quality": evaluation.get("overall", 80),
            "follow_up_needed": False,
            "follow_up_reason": "Answer provided reasonable coverage.",
            "follow_up_question": "",
            "next_question_strategy": "NEW_TOPIC"
        }

    def _select_next_topic_question(self) -> Dict[str, Any]:
        """
        Generates or selects the next topic question, prioritizing uncovered competencies.
        """
        uncovered = self.state["skills_not_covered"]
        target_skill = uncovered[0] if uncovered else "system engineering & best practices"

        prompt = f"""
        Generate the next interview question for a {self.role_title} position.
        Target Competency/Skill to cover: "{target_skill}"
        
        Return ONLY valid JSON:
        {{
            "id": "q_{self.state['current_topic_index'] + 1}_{uuid.uuid4().hex[:4]}",
            "text": "The technical or behavioral question text",
            "type": "technical",
            "difficulty": "medium",
            "expected_concepts": ["{target_skill}"],
            "persona": "Technical Lead"
        }}
        """

        try:
            res = self.llm.generate_json(prompt, temperature=0.6)
            if isinstance(res, dict) and "text" in res:
                return res
        except Exception as e:
            print(f"⚠️ Next topic question gen error: {e}")

        return {
            "id": f"q_{self.state['current_topic_index'] + 1}_{uuid.uuid4().hex[:4]}",
            "text": f"How do you approach {target_skill} in production environments, and what trade-offs do you consider?",
            "type": "technical",
            "difficulty": "medium",
            "expected_concepts": [target_skill],
            "persona": "Engineering Director"
        }
