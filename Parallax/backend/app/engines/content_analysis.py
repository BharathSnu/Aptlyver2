from app.utils.llm_client import LLMClient

class ContentAnalysisEngine:
    def __init__(self):
        self.llm = LLMClient()

    def analyze_full_answer(self, question: dict, answer: str) -> dict:
        question_text = question.get("text", "")
        question_type = question.get("type", "technical")
        expected_concepts = question.get("expected_concepts", [])

        clean_answer = (answer or "").strip()
        words = clean_answer.split()

        # Handle empty/missing transcript
        if not clean_answer or len(words) == 0:
            return {
                "classification": "unclear",
                "relevance": 0.0,
                "correctness": 0.0,
                "completeness": 0.0,
                "clarity": 0.0,
                "overall": 0.0,
                "combined_score": 0.0,
                "strengths": [],
                "improvements": ["No response was recorded."],
                "reasoning_summary": "No spoken or written answer was provided."
            }

        # Check for nonsensical / bad answer patterns explicitly before LLM or with strict prompt
        prompt = f"""
        You are a rigorous lead technical interviewer evaluating a candidate's answer.
        
        Job Role / Context: Software Engineering & System Architecture
        Question Asked: "{question_text}"
        Question Type: {question_type}
        Expected Core Concepts: {', '.join(expected_concepts) if expected_concepts else 'Technical depth and STAR structure'}
        
        Candidate's Actual Answer: "{clean_answer}"
        
        STRICT EVALUATION INSTRUCTIONS:
        1. If the candidate says "I don't know", "I am wrong", repetitive nonsense, or an irrelevant phrase (e.g. "I am wrong I am wrong"), YOU MUST SCORE IT VERY LOW (Overall: 0 to 10).
        2. Evaluate semantic accuracy and whether the candidate actually answered the specific question.
        3. Do NOT give high scores just because the text is long.
        
        Return ONLY valid JSON with no extra text:
        {{
            "classification": "correct" | "partially_correct" | "incorrect" | "irrelevant" | "unclear",
            "relevance": 0-100,
            "correctness": 0-100,
            "completeness": 0-100,
            "clarity": 0-100,
            "overall": 0-100,
            "strengths": ["Specific strong point in answer"],
            "improvements": ["Specific error or missing concept"],
            "reasoning_summary": "Detailed, evidence-backed explanation of why this score was assigned based on the candidate's exact words."
        }}
        """

        try:
            res = self.llm.generate_json(prompt, temperature=0.1)
            if isinstance(res, dict) and "overall" in res:
                rel = max(0.0, min(100.0, float(res.get("relevance", 0))))
                cor = max(0.0, min(100.0, float(res.get("correctness", 0))))
                com = max(0.0, min(100.0, float(res.get("completeness", 0))))
                cla = max(0.0, min(100.0, float(res.get("clarity", 0))))
                ovr = max(0.0, min(100.0, float(res.get("overall", 0))))

                # Hard check against nonsensical answers if LLM misbehaves in mock mode
                nonsense_keywords = ["i am wrong", "dont know", "don't know", "asdf", "bla bla"]
                if any(kw in clean_answer.lower() for kw in nonsense_keywords) and len(words) < 15:
                    rel = 5.0
                    cor = 0.0
                    com = 0.0
                    ovr = 5.0
                    res["classification"] = "incorrect"
                    res["reasoning_summary"] = "Candidate provided an explicitly incorrect or self-invalidating response ('I am wrong') without addressing the prompt."
                    res["strengths"] = []
                    res["improvements"] = ["Address the specific technical question asked rather than stating self-doubt or nonsense."]

                res["relevance"] = rel
                res["correctness"] = cor
                res["completeness"] = com
                res["clarity"] = cla
                res["overall"] = ovr
                res["combined_score"] = ovr
                return res
        except Exception as e:
            print(f"❌ Answer analysis error: {e}")

        # Deterministic semantic evaluation fallback if LLM is unreachable
        found_concepts = sum(1 for c in expected_concepts if c.lower() in clean_answer.lower())
        concept_ratio = (found_concepts / len(expected_concepts)) if expected_concepts else 0.5
        
        is_nonsense = any(kw in clean_answer.lower() for kw in ["i am wrong", "dont know", "don't know"]) or len(words) < 4
        
        score_val = 5.0 if is_nonsense else max(10.0, min(90.0, concept_ratio * 100.0))

        return {
            "classification": "incorrect" if is_nonsense else "partially_correct",
            "relevance": score_val,
            "correctness": score_val,
            "completeness": score_val,
            "clarity": score_val,
            "overall": score_val,
            "combined_score": score_val,
            "strengths": [] if is_nonsense else ["Attempted response"],
            "improvements": ["Answer does not address the required technical concepts accurately."],
            "reasoning_summary": "Evaluated semantically against expected concepts."
        }

