# backend/app/models/prompts.py

JD_ANALYSIS_PROMPT = """
You are an expert technical recruiter. Analyze this job description and extract structured information.

Job Description:
{jd_text}

Return ONLY valid JSON:
{{
    "title": "Full job title",
    "experience_required": "Years of experience required",
    "required_skills": ["List of all technical and soft skills"],
    "industry": "Industry sector",
    "key_responsibilities": ["Top 5 responsibilities"],
    "interview_focus_areas": ["3-5 areas to emphasize"],
    "role_level": "entry or mid or senior or lead"
}}
"""

RESUME_ANALYSIS_PROMPT = """
You are an expert HR professional. Analyze this resume and extract structured information.

Resume:
{resume_text}

Return ONLY valid JSON:
{{
    "name": "Candidate's full name",
    "years_experience": "Total years of experience (as a number)",
    "skills": ["List of ALL skills"],
    "projects": ["Brief descriptions of key projects"],
    "achievements": ["List of quantified achievements"],
    "education": "Highest degree and field"
}}
"""

QUESTION_GENERATION_PROMPT = """
You are an expert interviewer. Generate {count} interview questions for a {role_level} {title} role.

ROLE ANALYSIS:
- Required Skills: {skills}
- Industry: {industry}
- Focus Areas: {focus_areas}
- Difficulty Level: {difficulty}
- Interview Type: {interview_type}

Generate questions with this distribution:
- Behavioral (STAR-based): 2 questions
- Technical: 2 questions  
- Problem-Solving: 1 question

Return ONLY valid JSON array:
[
    {{
        "id": "q_001",
        "text": "Question text",
        "type": "behavioral|technical|problem_solving",
        "difficulty": "easy|medium|hard",
        "expected_concepts": ["concept1", "concept2"],
        "persona": "HR|Technical Lead|Skeptical"
    }}
]
"""

FOLLOW_UP_PROMPT = """
You are an interviewer. 

QUESTION ASKED: {question_text}
CANDIDATE'S ANSWER: {answer}
INTERVIEW HISTORY: {history}
ROLE CONTEXT: {role_context}

Rules:
- If answer is shallow (< 30 words): Ask for more depth
- If answer shows strong expertise: Ask deeper clarifying question
- If answer is off-topic: Gently redirect
- If answer is comprehensive: Do NOT ask follow-up

Return JSON:
{{
    "ask_follow_up": true/false,
    "question_text": "The follow-up question",
    "reasoning": "Why you're asking this",
    "focus_area": "technical_depth|evidence|clarity|completeness|redirect"
}}
"""

STAR_ANALYSIS_PROMPT = """
Analyze this answer using the STAR framework.

ANSWER:
{answer}

Return JSON:
{{
    "situation": {{"detected": true/false, "text": "...", "quality": 0-10}},
    "task": {{"detected": true/false, "text": "...", "quality": 0-10}},
    "action": {{"detected": true/false, "text": "...", "quality": 0-10}},
    "result": {{"detected": true/false, "text": "...", "quality": 0-10}}
}}
"""

TECHNICAL_ANALYSIS_PROMPT = """
Evaluate this technical answer.

EXPECTED CONCEPTS: {expected_concepts}
ANSWER: {answer}

Return JSON:
{{
    "score": 0-10,
    "correctness": "accurate|partially_accurate|inaccurate",
    "depth": "shallow|moderate|deep",
    "terminology_quality": 0-10,
    "reasoning_quality": 0-10,
    "strengths": ["..."],
    "weaknesses": ["..."],
    "missing_concepts": ["..."]
}}
"""

RELEVANCE_ANALYSIS_PROMPT = """
Evaluate answer relevance.

QUESTION: {question_text}
ANSWER: {answer}

Return JSON:
{{
    "relevance_score": 0-10,
    "completeness": 0-10,
    "clarity": 0-10,
    "specificity": 0-10,
    "strengths": ["..."],
    "weaknesses": ["..."]
}}
"""

CLAIM_EXTRACTION_PROMPT = """
Extract factual claims from this answer.

ANSWER:
{answer}

Return JSON:
{{
    "claims": [
        {{
            "claim": "The exact claim text",
            "type": "numerical|achievement|leadership|performance|technical",
            "confidence": 0-1
        }}
    ]
}}
"""

EVIDENCE_VERIFICATION_PROMPT = """
Verify if evidence is provided for this claim.

CLAIM: {claim}
CONTEXT: {context}

Return JSON:
{{
    "has_evidence": true/false,
    "evidence_quality": "high|medium|low|none",
    "evidence_text": "The supporting text if any",
    "missing_elements": ["What's missing"],
    "verdict": "supported|partially_supported|unsupported"
}}
"""

EVIDENCE_FOLLOWUP_PROMPT = """
Generate a follow-up question to probe for evidence.

CLAIM: {claim}

Return JSON:
{{
    "question": "The follow-up question",
    "focus": "What you want to probe"
}}
"""

PER_QUESTION_FEEDBACK_PROMPT = """
Generate specific feedback for this answer.

QUESTION: {question_text}
ANSWER: {answer}
CONTENT ANALYSIS: {content_analysis}

Return JSON:
{{
    "what_went_well": "Specific strengths with quotes",
    "what_went_wrong": "Specific weaknesses with quotes",
    "score": 0-10,
    "improvement_tip": "One actionable tip",
    "better_answer_example": "A rewritten version"
}}
"""

SWOT_PROMPT = """
Generate SWOT analysis from this interview.

ANSWERS: {answers}
ROLE_CONTEXT: {role_context}

Return JSON:
{{
    "strengths": [{{"item": "...", "evidence": "..."}}],
    "weaknesses": [{{"item": "...", "evidence": "..."}}],
    "opportunities": [{{"item": "...", "how": "..."}}],
    "threats": [{{"item": "...", "severity": "high|medium|low"}}]
}}
"""

TOP_HABITS_PROMPT = """
Identify the 3 most damaging habits.

METRICS: {metrics}
ANSWERS: {answers}

Return JSON array:
[
    {{
        "habit": "...",
        "evidence": "...",
        "severity": "high|medium|low",
        "drill": "Specific practice drill",
        "improvement_target": "Measurable target"
    }}
]
"""

DRILL_GENERATION_PROMPT = """
Generate a practice drill for this habit.

HABIT: {habit}
EVIDENCE: {evidence}

Return JSON:
{{
    "name": "Drill name",
    "duration_minutes": 5-15,
    "steps": ["Step 1", "Step 2"],
    "success_criteria": "How to know it worked"
}}
"""

DNA_PROMPT = """
Create a candidate profile archetype.

ANSWERS: {answers}
ARCHETYPE_SCORES: {archetype_scores}

Return JSON:
{{
    "primary_archetype": "Storyteller|Technician|Charismatic|Analytical",
    "secondary_archetype": "...",
    "description": "2-3 sentence description",
    "strengths_summary": "...",
    "growth_areas": "...",
    "recommendations": ["Recommendation 1", "Recommendation 2"]
}}
"""
