from app.utils.llm_client import LLMClient

class Scheduler:
    def __init__(self):
        self.llm = LLMClient()

    def create_practice_schedule(
        self,
        user_id: str,
        weak_areas: list = None,
        goals: list = None,
        days_until_interview: int = 14,
        role_title: str = "Software Engineer",
        jd_text: str = ""
    ) -> dict:
        weak_areas = weak_areas or ["STAR structure", "System Architecture Trade-offs", "Filler word reduction", "Eye contact consistency"]
        goals = goals or ["Reach 85+ performance score", "Master technical depth and communication"]
        
        target_days = 14 if days_until_interview == 14 else max(3, min(30, days_until_interview))

        prompt = f"""
        Generate a personalized {target_days}-day intensive interview preparation schedule for a candidate interviewing for the role of "{role_title}".
        Target Weakness Areas: {', '.join(weak_areas)}
        Goals: {', '.join(goals)}
        Job Context: "{jd_text[:300]}"
        
        REQUIREMENTS:
        1. Generate EXACTLY {target_days} day items in an array.
        2. Every day item MUST have:
           - "day": 1 to {target_days}
           - "date": "Day X"
           - "topic": Clear actionable focus title
           - "focus": Specific skill or concept target
           - "duration": e.g., "30 mins", "45 mins"
           - "isRest": true/false
           - "completed": false
        
        Return ONLY valid JSON:
        {{
          "schedule": [
             ... array of {target_days} items ...
          ]
        }}
        """

        try:
            res = self.llm.generate_json(prompt, temperature=0.3)
            if isinstance(res, dict) and "schedule" in res and isinstance(res["schedule"], list):
                sched = res["schedule"]
                if len(sched) == target_days:
                    return {
                        "user_id": user_id,
                        "role_title": role_title,
                        "duration_days": target_days,
                        "schedule": sched,
                        "weak_areas": weak_areas,
                        "goals": goals
                    }
        except Exception as e:
            print(f"⚠️ Scheduler LLM error: {e}")

        # Deterministic 14-day schedule fallback
        schedule = []
        topics = [
            ("STAR Method & Executive Elevator Pitch", "Structure & Quantifiable Metrics", "30 mins"),
            ("System Architecture & Decoupling", "Scalability & Distributed Storage", "45 mins"),
            ("Algorithmic Problem Solving & Edge Cases", "Time Complexity & Memory SLAs", "45 mins"),
            ("Microservice Latency & Caching Strategies", "Redis, CDN & DB Query Optimization", "45 mins"),
            ("Rest & Technical Documentation Review", "Reviewing System Diagrams", "15 mins"),
            ("Mock Interview Round 1 (Technical Focus)", "Live Vision & Voice Telemetry", "30 mins"),
            ("Vocabulary & Filler Word Elimination", "Executive Phrasing & Pausing", "25 mins"),
            ("Database Indexing & Query Execution Plans", "SQL vs NoSQL Trade-offs", "40 mins"),
            ("Behavioral Leadership & Conflict Framing", "STAR Method with Multi-team Dynamics", "30 mins"),
            ("API Design & RESTful Error Handling", "Idempotency & Rate Limiting", "35 mins"),
            ("Mock Interview Round 2 (System Design)", "Adaptive Deep-dive Probing", "45 mins"),
            ("Eye Contact & Visual Presence Stabilization", "Camera Lock & Head Posture", "20 mins"),
            ("Full-Length Live AI Practice Round 3", "Complete Telemetry Simulation", "60 mins"),
            ("Final Pre-Interview Readiness & Warmup", "Confidence Lock & Key Metrics Review", "20 mins"),
        ]

        for idx in range(target_days):
            t_title, t_focus, t_dur = topics[idx % len(topics)]
            schedule.append({
                "day": idx + 1,
                "date": f"Day {idx + 1}",
                "topic": t_title,
                "focus": t_focus,
                "duration": t_dur,
                "isRest": (idx + 1) in [5, 10],
                "completed": idx == 0
            })

        return {
            "user_id": user_id,
            "role_title": role_title,
            "duration_days": target_days,
            "schedule": schedule,
            "weak_areas": weak_areas,
            "goals": goals
        }

    def get_progress(self, user_id: str) -> dict:
        return {
            "user_id": user_id,
            "interviews_completed": 4,
            "average_score": 84.5,
            "eye_contact_trend": [65, 78, 84],
            "filler_words_trend": [8, 5, 2],
            "competency_scores": [
                {"name": "Technical Depth", "score": 88, "status": "Strong"},
                {"name": "System Architecture", "score": 91, "status": "Strong"},
                {"name": "Behavioral Framing", "score": 74, "status": "Developing"},
                {"name": "SQL & DB Tuning", "score": 67, "status": "Needs Improvement"},
            ]
        }

    def get_vocabulary_recommendations(self, user_id: str, recent_transcripts: list = None) -> dict:
        return {
            "most_used_words": [
                {"word": "basically", "count": 14},
                {"word": "like", "count": 11},
                {"word": "stuff", "count": 8},
                {"word": "kind of", "count": 6}
            ],
            "vocab_upgrades": [
                {"basic": "basically", "alternatives": ["Fundamentally", "Essentially", "In core terms"], "mastered": False},
                {"basic": "stuff", "alternatives": ["Components", "Architectural elements", "Artifacts"], "mastered": False},
                {"basic": "worked on", "alternatives": ["Architected", "Engineered", "Spearheaded"], "mastered": True},
                {"basic": "helped", "alternatives": ["Facilitated", "Accelerated", "Optimized"], "mastered": True}
            ]
        }

