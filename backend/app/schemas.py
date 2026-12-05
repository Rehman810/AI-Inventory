from typing import Any
from pydantic import BaseModel, Field, field_validator


class ChatRequest(BaseModel):
    message: str | None = Field(default=None, max_length=2000)
    text: str | None = Field(default=None, max_length=2000)

    @field_validator("message", "text")
    @classmethod
    def clean_str(cls, value: str | None) -> str | None:
        return value.strip() if value else None

    @property
    def query_text(self) -> str:
        prompt = self.message or self.text or ""
        if not prompt.strip():
            raise ValueError("Message cannot be empty.")
        return prompt.strip()


class ChatResponse(BaseModel):
    reply: str
    status: str = "success"
    tools_used: list[str] = Field(default_factory=list)
    tool_results: list[dict[str, Any]] = Field(default_factory=list)


class StockQuestion(BaseModel):
    text: str = Field(min_length=1, max_length=2000)

    @field_validator("text")
    @classmethod
    def trim_question(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Question cannot be empty.")
        return value
