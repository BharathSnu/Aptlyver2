import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    GROQ_API_KEY = os.getenv("GROQ_API_KEY")
    GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")
    
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY") or os.getenv("VITE_GEMINI_API_KEY")
    OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")

    @property
    def PROVIDER(self) -> str:
        if self.GROQ_API_KEY and self.GROQ_API_KEY.strip() not in ["", "your_groq_api_key_here"]:
            return "groq"
        if self.GEMINI_API_KEY and self.GEMINI_API_KEY.strip() not in ["", "your_gemini_api_key_here"]:
            return "gemini"
        if self.OPENAI_API_KEY and self.OPENAI_API_KEY.strip() not in ["", "your_openai_api_key_here"]:
            return "openai"
        return "mock"

    TEMPERATURE = float(os.getenv("TEMPERATURE", "0.3"))
    MAX_TOKENS = int(os.getenv("MAX_TOKENS", "1500"))

config = Config()
