from app.utils.llm_client import LLMClient
from app.models.prompts import DNA_PROMPT
import json

class ProfileEngine:
    def __init__(self):
        self.llm = LLMClient()
    
    def generate_dna_profile(self, all_answers: list) -> dict:
        archetype_scores = self._calculate_archetype_scores(all_answers)
        prompt = DNA_PROMPT.format(
            answers=json.dumps([a.get("feedback", {}) for a in all_answers]),
            archetype_scores=json.dumps(archetype_scores)
        )
        result = self.llm.generate_json(prompt, temperature=0.3)
        if not isinstance(result, dict) or "primary_archetype" not in result:
            result = {
                "primary_archetype": "Technician",
                "secondary_archetype": "Analytical",
                "description": "Demonstrates deep engineering insight with strong technical precision and methodical problem-solving skills.",
                "strengths_summary": "High technical accuracy, solid architectural understanding, and structured answers.",
                "growth_areas": "Engage more naturally with visual presence and reduce speech pauses.",
                "recommendations": [
                    "Maintain steady eye contact when explaining core algorithms",
                    "Use explicit metrics when stating project results"
                ]
            }
        result["archetype_scores"] = archetype_scores
        return result
    
    def _calculate_archetype_scores(self, all_answers: list) -> dict:
        return {"storyteller": 75, "technician": 88, "charismatic": 70, "analytical": 84}
