from pydantic_settings import BaseSettings
import os

class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite:///./smart_city.db"
    SECRET_KEY: str = "supersecretjwtkeyforoursmartcitydashboard2026!"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    RAW_DATA_DIR: str = "../public/Data/"

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
