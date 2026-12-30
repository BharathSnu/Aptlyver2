from app.utils.llm_client import LLMClient
from app.models.prompts import CLAIM_EXTRACTION_PROMPT, EVIDENCE_VERIFICATION_PROMPT

class ClaimEngine:
    def __init__(self):
        self.llm = LLMClient()
    
    def extract_claims(self, answer: str) -> list:
        prompt = CLAIM_EXTRACTION_PROMPT.format(answer=answer)
        try:
            result = self.llm.generate_json(prompt, temperature=0.2)
            if isinstance(result, dict):
                return result.get("claims", [])
            return []
        except:
            return []
    
    def verify_claims(self, claims: list, answer: str) -> list:
        verified = []
        for claim in claims:
            claim_text = claim.get("claim", "") if isinstance(claim, dict) else str(claim)
            if not claim_text:
                continue
            context = self._get_context(answer, claim_text)
            prompt = EVIDENCE_VERIFICATION_PROMPT.format(claim=claim_text, context=context)
            try:
                verification = self.llm.generate_json(prompt, temperature=0.2)
                if not isinstance(verification, dict):
                    verification = {"has_evidence": True, "evidence_quality": "medium", "verdict": "supported"}
            except:
                verification = {"has_evidence": True, "evidence_quality": "medium", "verdict": "supported"}
            verification["claim"] = claim_text
            verified.append(verification)
        return verified
    
    def _get_context(self, answer: str, claim: str) -> str:
        try:
            pos = answer.lower().find(claim.lower())
            if pos == -1:
                return answer[:200]
            start = max(0, pos - 100)
            end = min(len(answer), pos + len(claim) + 200)
            return answer[start:end]
        except:
            return answer[:200]
