from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from enum import Enum

class InterviewType(str, Enum):
    HR = "HR"
    TECHNICAL = "Technical"
    BEHAVIORAL = "Behavioral"
    MIXED = "Mixed"

# ── Role Analysis ────────────────────────────────────────────────────────
class RoleAnalysisRequest(BaseModel):
    jd_text: str
    resume_text: Optional[str] = None

class RoleAnalysisResponse(BaseModel):
    title: str
    experience_required: str
    candidate_experience: Optional[str] = None
    experience_gap: Optional[str] = None
    required_skills: List[str]
    candidate_skills: Optional[List[str]] = None
    skill_gaps: List[str]
    role_level: str
    industry: str
    interview_focus_areas: List[str]
    personalized_difficulty: str
    match_score: Optional[float] = None

# ── Questions ────────────────────────────────────────────────────────────
class Question(BaseModel):
    id: str
    text: str
    type: str
    difficulty: str
    expected_concepts: Optional[List[str]] = None
    persona: Optional[str] = "default"

class QuestionRequest(BaseModel):
    role_analysis: RoleAnalysisResponse
    interview_type: InterviewType = InterviewType.MIXED
    count: int = 5
    difficulty: Optional[str] = None

# ── Follow-ups ───────────────────────────────────────────────────────────
class FollowUpRequest(BaseModel):
    question: Question
    answer: str
    interview_history: List[Dict[str, Any]]
    role_analysis: RoleAnalysisResponse
    speech_analysis: Optional[Dict[str, Any]] = None

# ── Answer Analysis ──────────────────────────────────────────────────────
class AnswerAnalysisRequest(BaseModel):
    question: Dict[str, Any]
    answer: str
    role_analysis: Dict[str, Any]
    speech_analysis: Optional[Dict[str, Any]] = None
    vision_analysis: Optional[Dict[str, Any]] = None

# ── Audio & Vision Metrics ────────────────────────────────────────────────
class AudioMetricsSchema(BaseModel):
    duration_seconds: float = 0.0
    transcript: str = ""
    filler_word_count: int = 0
    filler_words: List[str] = []
    pause_count: int = 0
    pause_ratio: float = 0.0
    speech_rate: float = 0.0
    voice_confidence: float = 0.0

class VisionMetricsSchema(BaseModel):
    eye_contact_percentage: float = 0.0
    look_away_percentage: float = 0.0
    blink_count: int = 0
    head_movement: float = 0.0
    dominant_expression: str = "NEUTRAL"
    expression_confidence: float = 0.0

class AnalyzeMetricsRequest(BaseModel):
    vision: Optional[Dict[str, Any]] = {}
    emotion: Optional[Dict[str, Any]] = {}
    audio: Optional[Dict[str, Any]] = {}

# ── Session Management ───────────────────────────────────────────────────
class CreateSessionRequest(BaseModel):
    role_title: str
    jd_text: str
    resume_text: Optional[str] = None
    interview_type: InterviewType = InterviewType.MIXED
    question_count: int = 5
    duration_minutes: Optional[Any] = 10
    difficulty: str = "medium"

class SubmitAnswerRequest(BaseModel):
    question_id: str
    answer_text: str
    audio_metrics: Optional[Dict[str, Any]] = None
    vision_metrics: Optional[Dict[str, Any]] = None
    emotion_metrics: Optional[Dict[str, Any]] = None
