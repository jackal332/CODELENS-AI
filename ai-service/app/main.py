from fastapi import FastAPI, Depends, Header, HTTPException
from pydantic import BaseModel, Field
from typing import Optional
import os

from .reviewer import review_files

app = FastAPI(title="AI Code Review Service", version="0.1.0")
TOKEN = os.environ.get("AI_SERVICE_TOKEN", "change-me-internal-shared-secret")


class FileDiff(BaseModel):
    path: str
    diff: str
    language: str = "unknown"


class Metadata(BaseModel):
    title: str = ""
    description: str = ""


class ReviewRequest(BaseModel):
    pr_id: str
    commit_sha: str
    files: list[FileDiff]
    metadata: Metadata = Field(default_factory=Metadata)


class FindingOut(BaseModel):
    category: str
    severity: str
    file_path: str
    line: int
    message: str
    suggested_fix: Optional[str] = None
    confidence: float


class ReviewResponse(BaseModel):
    findings: list[FindingOut]


def require_token(authorization: str | None = Header(default=None)) -> None:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing bearer token")
    if authorization.removeprefix("Bearer ").strip() != TOKEN:
        raise HTTPException(status_code=401, detail="Invalid token")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/internal/ai-review", response_model=ReviewResponse)
def ai_review(payload: ReviewRequest, _: None = Depends(require_token)) -> ReviewResponse:
    findings = review_files(
        files=[f.model_dump() for f in payload.files],
        title=payload.metadata.title,
        description=payload.metadata.description,
    )
    return ReviewResponse(findings=[FindingOut(**item) for item in findings])
