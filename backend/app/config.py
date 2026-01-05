from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql+psycopg://coo:coo@localhost:5432/coo"


settings = Settings()
