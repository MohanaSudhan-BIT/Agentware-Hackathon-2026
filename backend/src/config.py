import os
from typing import Optional

class Settings:
    def __init__(self):
        # API
        self.host = os.getenv("HOST", "0.0.0.0")
        self.port = int(os.getenv("PORT", "8000"))
        
        # Database
        self.database_url = os.getenv("DATABASE_URL", "sqlite:///./data/agent.db")
        
        # OpenRouter / LLM
        self.openrouter_api_key = os.getenv("OPENROUTER_API_KEY")
        self.openrouter_base_url = os.getenv("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1")
        self.default_model = os.getenv("DEFAULT_MODEL", "gpt-4o-mini")
        
        # Browser
        self.playwright_headless = os.getenv("PLAYWRIGHT_HEADLESS", "true").lower() == "true"
        self.playwright_slow_mo = int(os.getenv("PLAYWRIGHT_SLOW_MO", "100"))
        
        # Agent
        self.score_threshold = float(os.getenv("SCORE_THRESHOLD", "0.7"))
        self.max_jobs_per_run = int(os.getenv("MAX_JOBS_PER_RUN", "10"))
        self.schedule_cron = os.getenv("SCHEDULE_CRON", "0 9,13,17 * * 1-5")
        
        # Safety
        self.kill_switch_active = os.getenv("KILL_SWITCH_ACTIVE", "false").lower() == "true"

settings = Settings()