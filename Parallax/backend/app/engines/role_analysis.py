from app.utils.llm_client import LLMClient
from app.models.schemas import RoleAnalysisRequest, RoleAnalysisResponse
from app.models.prompts import JD_ANALYSIS_PROMPT, RESUME_ANALYSIS_PROMPT
from typing import Optional

class RoleAnalysisEngine:
    def __init__(self):
        self.llm = LLMClient()
    
    def _safe_str(self, value) -> Optional[str]:
        if value is None:
            return None
        return str(value)
    
    def analyze(self, request: RoleAnalysisRequest) -> RoleAnalysisResponse:
        jd_prompt = JD_ANALYSIS_PROMPT.format(jd_text=request.jd_text)
        jd_analysis = self.llm.generate_json(jd_prompt, temperature=0.2)
        if not isinstance(jd_analysis, dict):
            jd_analysis = {}
        
        resume_analysis = None
        if request.resume_text:
            resume_prompt = RESUME_ANALYSIS_PROMPT.format(resume_text=request.resume_text)
            resume_analysis = self.llm.generate_json(resume_prompt, temperature=0.2)
            if not isinstance(resume_analysis, dict):
                resume_analysis = {}
        
        match_result = self._match_jd_resume(jd_analysis, resume_analysis) if resume_analysis else {}
        candidate_exp = resume_analysis.get("years_experience") if resume_analysis else None
        
        return RoleAnalysisResponse(
            title=jd_analysis.get("title", "Software Engineer"),
            experience_required=jd_analysis.get("experience_required", "Not specified"),
            candidate_experience=self._safe_str(candidate_exp),
            experience_gap=match_result.get("experience_gap"),
            required_skills=jd_analysis.get("required_skills", ["Problem Solving", "Communication"]),
            candidate_skills=resume_analysis.get("skills", []) if resume_analysis else None,
            skill_gaps=match_result.get("skill_gaps", []),
            role_level=jd_analysis.get("role_level", "mid"),
            industry=jd_analysis.get("industry", "Technology"),
            interview_focus_areas=jd_analysis.get("interview_focus_areas", ["Technical Depth", "Behavioral Leadership"]),
            personalized_difficulty=self._get_difficulty(resume_analysis),
            match_score=match_result.get("match_score", 85.0)
        )
    
    def _match_jd_resume(self, jd_analysis: dict, resume_analysis: dict) -> dict:
        jd_skills = set(s.lower() for s in jd_analysis.get("required_skills", []))
        resume_skills = set(s.lower() for s in resume_analysis.get("skills", []))
        
        skill_gaps = list(jd_skills - resume_skills)
        matched_skills = list(jd_skills & resume_skills)
        match_score = round((len(matched_skills) / len(jd_skills)) * 100, 1) if jd_skills else 80.0
        
        return {
            "skill_gaps": skill_gaps,
            "matched_skills": matched_skills,
            "match_score": match_score,
            "experience_gap": "Meets requirement"
        }
    
    def _get_difficulty(self, resume_analysis: Optional[dict]) -> str:
        if not resume_analysis:
            return "medium"
        try:
            years_str = resume_analysis.get("years_experience", "0")
            years = float(years_str) if isinstance(years_str, (int, float, str)) else 0
            if years < 2:
                return "easy"
            elif years < 5:
                return "medium"
            elif years < 8:
                return "medium-hard"
            else:
                return "hard"
        except:
            return "medium"
