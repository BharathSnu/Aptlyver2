export type InterviewType = 'HR' | 'Technical' | 'Behavioral' | 'Mixed';

export interface Question {
  id: string;
  text: string;
  type: string;
  difficulty: string;
  expected_concepts?: string[];
  persona?: string;
}

export interface RoleAnalysis {
  title: string;
  experience_required: string;
  candidate_experience?: string;
  experience_gap?: string;
  required_skills: string[];
  candidate_skills?: string[];
  skill_gaps: string[];
  role_level: string;
  industry: string;
  interview_focus_areas: string[];
  personalized_difficulty: string;
  match_score?: number;
}

export interface VisionMetrics {
  eye_contact_percentage: number;
  look_away_percentage: number;
  blink_count: number;
  head_pose: {
    average_head_movement: number;
  };
}

export interface EmotionMetrics {
  dominant_expression: string;
  confidence: number;
}

export interface AudioMetrics {
  durationSeconds: number;
  subtitles: string;
  volumeTrend: number[];
  fillerWords: {
    count: number;
    detectedWords: string[];
  };
  pauses: {
    count: number;
    totalDurationSeconds: number;
    averageDurationSeconds: number;
    longestDurationSeconds: number;
  };
  summary: string;
}

export interface AnswerRecord {
  question: Question;
  answer: string;
  score: number;
  analysis?: any;
  feedback?: {
    what_went_well: string;
    what_went_wrong: string;
    score: number;
    improvement_tip: string;
    better_answer_example: string;
  };
  audio_metrics?: any;
  vision_metrics?: any;
  emotion_metrics?: any;
}

export interface DeliveryTimelinePoint {
  q: string;
  pace: number;
  filler: number;
  confidence: number;
  score: number;
}

export interface FinalReport {
  overall_scores: {
    overall: number;
    answer_quality: number;
    communication: number;
    visual_presence: number;
    confidence: number;
  };
  behavioral_metrics: {
    confidence_score: number;
    nervousness_score: number;
    stress_score: number;
    engagement_score: number;
    visual_presence_score: number;
    communication_score: number;
    dominant_expression: string;
    expression_confidence: number;
    eye_contact_percentage: number;
    look_away_percentage: number;
    blink_count: number;
    head_movement: number;
    speech_rate: number;
    pause_ratio: number;
    voice_confidence: number;
    duration_seconds: number;
    filler_word_count: number;
    pause_count: number;
  };
  swot_analysis: {
    strengths: { item: string; evidence: string }[];
    weaknesses: { item: string; evidence: string }[];
    opportunities: { item: string; how: string }[];
    threats: { item: string; severity: string }[];
  };
  interview_dna: {
    primary_archetype: string;
    secondary_archetype: string;
    description: string;
    strengths_summary: string;
    growth_areas: string;
    recommendations: string[];
    archetype_scores?: Record<string, number>;
  };
  top_habits: {
    habit: string;
    evidence: string;
    severity: string;
    drill: string;
    improvement_target: string;
  }[];
  per_question_answers: AnswerRecord[];
  delivery_timeline?: DeliveryTimelinePoint[];
}
