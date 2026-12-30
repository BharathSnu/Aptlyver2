const API_BASE_URL = 'http://127.0.0.1:5000/api';

export async function checkBackendHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/health`);
    const data = await res.json();
    return data.status === 'healthy';
  } catch (err) {
    console.warn('Backend health check warning:', err);
    return false;
  }
}

export async function analyzeRole(jdText: string, resumeText?: string) {
  const res = await fetch(`${API_BASE_URL}/analyze-role`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jd_text: jdText, resume_text: resumeText || null }),
  });
  if (!res.ok) throw new Error('Role analysis failed');
  return res.json();
}

export async function generateQuestions(roleAnalysis: any, interviewType: string, count: number, difficulty?: string) {
  const res = await fetch(`${API_BASE_URL}/generate-questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role_analysis: roleAnalysis,
      interview_type: interviewType,
      count: count,
      difficulty: difficulty || null,
    }),
  });
  if (!res.ok) throw new Error('Question generation failed');
  return res.json();
}

export async function createSession(data: {
  role_title: string;
  jd_text: string;
  resume_text?: string;
  interview_type: string;
  question_count: number;
  duration_minutes?: number | 'adaptive';
  difficulty: string;
}) {
  const res = await fetch(`${API_BASE_URL}/session/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Session creation failed');
  return res.json();
}

export async function submitAnswer(
  sessionId: string,
  questionId: string,
  answerText: string,
  audioMetrics?: any,
  visionMetrics?: any,
  emotionMetrics?: any
) {
  const res = await fetch(`${API_BASE_URL}/session/${sessionId}/answer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question_id: questionId,
      answer_text: answerText,
      audio_metrics: audioMetrics || null,
      vision_metrics: visionMetrics || null,
      emotion_metrics: emotionMetrics || null,
    }),
  });
  if (!res.ok) throw new Error('Failed to submit answer');
  return res.json();
}

export async function generateFinalReport(sessionId?: string, allAnswers?: any[], roleAnalysis?: any) {
  const res = await fetch(`${API_BASE_URL}/generate-report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      session_id: sessionId || null,
      all_answers: allAnswers || [],
      role_analysis: roleAnalysis || {},
    }),
  });
  if (!res.ok) throw new Error('Report generation failed');
  return res.json();
}

export async function fetchPracticeSchedule(userId: string = 'user_default', daysOrDate: number | string = 7, days?: number) {
  try {
    const numDays = typeof daysOrDate === 'number' ? daysOrDate : (days || 7);
    const res = await fetch(`${API_BASE_URL}/create-schedule`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, days_until_interview: numDays }),
    });
    if (!res.ok) throw new Error('Schedule request failed');
    return res.json();
  } catch (err) {
    console.warn('Practice schedule API notice:', err);
    return null;
  }
}

export async function fetchUserProgress(userId: string = 'user_default') {
  try {
    const res = await fetch(`${API_BASE_URL}/track-progress/${userId}`);
    if (!res.ok) throw new Error('Progress request failed');
    return res.json();
  } catch (err) {
    console.warn('Progress API notice:', err);
    return null;
  }
}

export async function fetchVocabularyRecommendations(userId: string = 'user_default') {
  try {
    const res = await fetch(`${API_BASE_URL}/vocabulary/${userId}`);
    if (!res.ok) throw new Error('Vocabulary request failed');
    return res.json();
  } catch (err) {
    console.warn('Vocabulary API notice:', err);
    return null;
  }
}

// Aliases for compatibility
export const fetchProgress = fetchUserProgress;
export const fetchVocabulary = fetchVocabularyRecommendations;
export const createSchedule = fetchPracticeSchedule;


