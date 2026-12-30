import json
import re
from typing import Any, Dict, Optional, List
import openai
from app.config import config

class LLMClient:
    def __init__(self):
        self.provider = config.PROVIDER
        print(f"🔧 LLM Provider selected: {self.provider}")
        
        if self.provider == "groq":
            try:
                self.client = openai.OpenAI(
                    base_url="https://api.groq.com/openai/v1",
                    api_key=config.GROQ_API_KEY
                )
                self.model_name = config.GROQ_MODEL
                print(f"🔧 Using Groq model: {self.model_name}")
            except Exception as e:
                print(f"❌ Groq init error: {e}")
                self.provider = "mock"
        elif self.provider == "openai":
            try:
                self.client = openai.OpenAI(api_key=config.OPENAI_API_KEY)
                self.model_name = "gpt-3.5-turbo"
                print(f"🔧 Using OpenAI model: {self.model_name}")
            except Exception as e:
                print(f"❌ OpenAI init error: {e}")
                self.provider = "mock"
        elif self.provider == "gemini":
            try:
                # Try google.generativeai if installed
                import google.generativeai as genai
                genai.configure(api_key=config.GEMINI_API_KEY)
                self.genai_model = genai.GenerativeModel("gemini-1.5-flash")
                print("🔧 Using Gemini SDK model: gemini-1.5-flash")
            except Exception as e:
                print(f"❌ Gemini init fallback to mock: {e}")
                self.provider = "mock"
        else:
            self.provider = "mock"
            print("⚠️ Running in MOCK mode (No external API key set or active)")

    def generate(self, prompt: str, temperature: float = 0.3, max_tokens: int = 1500) -> str:
        if self.provider == "mock":
            return json.dumps(self._get_mock_response(prompt))

        if self.provider in ["groq", "openai"]:
            try:
                response = self.client.chat.completions.create(
                    model=self.model_name,
                    messages=[{"role": "user", "content": prompt}],
                    temperature=temperature,
                    max_tokens=min(max_tokens, 4000)
                )
                return response.choices[0].message.content or ""
            except Exception as e:
                print(f"❌ API Error ({self.provider}): {e}")
                return json.dumps(self._get_mock_response(prompt))

        if self.provider == "gemini":
            try:
                response = self.genai_model.generate_content(prompt)
                return response.text or ""
            except Exception as e:
                print(f"❌ Gemini Error: {e}")
                return json.dumps(self._get_mock_response(prompt))

        return json.dumps(self._get_mock_response(prompt))

    def generate_json(self, prompt: str, temperature: float = 0.3, max_tokens: int = 1500) -> Any:
        try:
            response = self.generate(prompt, temperature, max_tokens)
            try:
                return json.loads(response)
            except json.JSONDecodeError:
                json_match = re.search(r'\{.*\}', response, re.DOTALL)
                if json_match:
                    try:
                        return json.loads(json_match.group())
                    except:
                        pass
                array_match = re.search(r'\[.*\]', response, re.DOTALL)
                if array_match:
                    try:
                        return json.loads(array_match.group())
                    except:
                        pass
                print(f"⚠️ Could not parse JSON from response, using mock fallback")
                return self._get_mock_response(prompt)
        except Exception as e:
            print(f"❌ generate_json error: {e}")
            return self._get_mock_response(prompt)

    def _get_mock_response(self, prompt: str) -> Any:
        prompt_lower = prompt.lower()
        if "analyze this job description" in prompt_lower or "jd_analysis" in prompt_lower or "recruiter" in prompt_lower:
            return {
                "title": "Software Engineer",
                "experience_required": "3+ years",
                "required_skills": ["Python", "React", "REST APIs", "System Design", "Problem Solving"],
                "industry": "Technology",
                "key_responsibilities": ["Develop full-stack web applications", "Optimize backend API performance", "Collaborate with cross-functional teams"],
                "interview_focus_areas": ["Data Structures", "System Architecture", "Behavioral Leadership"],
                "role_level": "mid"
            }
        elif "analyze this resume" in prompt_lower:
            return {
                "name": "Candidate",
                "years_experience": "4",
                "skills": ["Python", "JavaScript", "React", "FastAPI", "SQL"],
                "projects": ["Built a web application", "Optimized database queries"],
                "achievements": ["Improved system performance by 30%"],
                "education": "B.S. in Computer Science"
            }
        elif "generate" in prompt_lower and "questions" in prompt_lower:
            return [
                {
                    "id": "q_1",
                    "text": "Tell me about a challenging technical project you worked on recently and how you overcame the key obstacles.",
                    "type": "behavioral",
                    "difficulty": "medium",
                    "expected_concepts": ["Problem Solving", "STAR Framework", "Technical Challenges"],
                    "persona": "Technical Lead"
                },
                {
                    "id": "q_2",
                    "text": "How do you handle microservice communication and latency optimization in high-throughput applications?",
                    "type": "technical",
                    "difficulty": "medium",
                    "expected_concepts": ["REST", "Caching", "Async Processing", "Message Queues"],
                    "persona": "System Architect"
                },
                {
                    "id": "q_3",
                    "text": "Describe a scenario where you had a conflicting opinion with a team member on an architectural decision. How was it resolved?",
                    "type": "behavioral",
                    "difficulty": "medium",
                    "expected_concepts": ["Collaboration", "Conflict Resolution", "Trade-off Analysis"],
                    "persona": "HR"
                }
            ]
        elif "swot" in prompt_lower:
            return {
                "strengths": [
                    {"item": "Strong technical problem-solving structure", "evidence": "Detailed step-by-step breakdown"},
                    {"item": "Good communication flow", "evidence": "Clear articulation of trade-offs"}
                ],
                "weaknesses": [
                    {"item": "Occasional use of filler words", "evidence": "Detected um/uh pauses"},
                    {"item": "Variable eye contact during complex answers", "evidence": "Looking away while thinking"}
                ],
                "opportunities": [
                    {"item": "Practice STAR framework for behavioral answers", "how": "Focus on explicit quantifiable results"}
                ],
                "threats": [
                    {"item": "Rushing into implementation details without clarifying scope", "severity": "medium"}
                ]
            }
        elif "candidate profile archetype" in prompt_lower or "dna" in prompt_lower:
            return {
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
        elif "feedback" in prompt_lower:
            return {
                "what_went_well": "Clear explanation of core technical concepts and direct response to the prompt.",
                "what_went_wrong": "Could provide more specific numerical results or metrics.",
                "score": 8.2,
                "improvement_tip": "Quantify your achievements using concrete numbers and percentages.",
                "better_answer_example": "In my previous role, I re-architected the API pipeline using asynchronous FastAPI workers, which reduced average response latency by 45%."
            }

        return {
            "relevance_score": 8.0,
            "completeness": 8.5,
            "clarity": 8.0,
            "specificity": 7.5,
            "score": 8.0,
            "strengths": ["Clear structure", "Direct relevance"],
            "weaknesses": ["Minor filler words"],
            "claims": []
        }
