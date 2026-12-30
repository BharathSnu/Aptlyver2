from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

# 1. Health check
res = client.get('/api/health')
print('Health check status:', res.status_code, res.json())
assert res.status_code == 200

# 2. Session create
session_res = client.post('/api/session/create', json={
    'role_title': 'Senior Full Stack Engineer',
    'jd_text': 'Python, React, TypeScript, FastAPI',
    'interview_type': 'Mixed',
    'question_count': 3,
    'difficulty': 'medium'
})
print('Session create status:', session_res.status_code)
assert session_res.status_code == 200
session_data = session_res.json()
print('Created session_id:', session_data.get('session_id'))

# 3. Answer submission
ans_res = client.post(f"/api/session/{session_data['session_id']}/answer", json={
    'question_id': session_data['questions'][0]['id'],
    'answer_text': 'I have built scalable microservices using Python and React with REST endpoints.',
    'audio_metrics': {
        'durationSeconds': 15.0,
        'subtitles': 'I built scalable microservices',
        'fillerWords': {'count': 1, 'detectedWords': ['like']},
        'pauses': {'count': 1, 'totalDurationSeconds': 1.0, 'averageDurationSeconds': 1.0, 'longestDurationSeconds': 1.0},
        'volumeTrend': [40, 50, 45]
    },
    'vision_metrics': {
        'eye_contact_percentage': 88,
        'look_away_percentage': 12,
        'blink_count': 5,
        'head_pose': {'average_head_movement': 2.0}
    },
    'emotion_metrics': {'dominant_expression': 'POSITIVE', 'confidence': 85}
})
print('Answer submit status:', ans_res.status_code, ans_res.json()['status'])
assert ans_res.status_code == 200

# 4. Generate report
report_res = client.post('/api/generate-report', json={
    'session_id': session_data['session_id'],
    'all_answers': [ans_res.json()['answer_record']],
    'role_analysis': session_data['role_analysis']
})
print('Report generate status:', report_res.status_code, 'Overall score:', report_res.json().get('overall_scores', {}).get('overall'))
assert report_res.status_code == 200

print('ALL BACKEND API TESTS PASSED SUCCESSFULLY!')
