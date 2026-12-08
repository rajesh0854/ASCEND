"""Pydantic schemas for structured LLM outputs."""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class KeyPoint(BaseModel):
    point: str = Field(description="One specific thing a strong answer must mention, phrased as a short statement.")
    importance: Literal["core", "bonus"] = Field(description="core = expected at the hiring bar; bonus = senior-level extra.")


class RubricOut(BaseModel):
    key_points: list[KeyPoint] = Field(description="5-9 key points, core first.")
    model_answer_md: str = Field(description="A model answer in markdown, as a strong candidate would say it, 150-350 words.")
    common_mistakes: list[str] = Field(description="2-4 mistakes weak candidates make on this question.")


class DimensionScore(BaseModel):
    name: str
    score: int = Field(ge=1, le=5)
    evidence: str = Field(description="A short verbatim quote from the answer supporting the score, or '' if nothing relevant was said.")
    comment: str = Field(description="One sentence explaining the score.")


class EvaluationOut(BaseModel):
    dimensions: list[DimensionScore]
    covered_points: list[str] = Field(description="Key points (from the rubric) the answer covered.")
    missed_points: list[str] = Field(description="Key points (from the rubric) the answer missed or got wrong.")
    strengths: list[str] = Field(description="1-3 concrete strengths.")
    improvements: list[str] = Field(description="1-3 concrete, actionable improvements.")
    improved_answer_md: str = Field(description="A stronger version of the candidate's own answer, in first person, keeping their real details, 120-300 words.")
    summary: str = Field(description="One or two sentence verdict for this answer.")


class FollowupOut(BaseModel):
    followup: str = Field(description="One natural follow-up question probing the weakest or most interesting part of the answer. Empty string if no follow-up is warranted.")


class GeneratedQuestion(BaseModel):
    text: str
    qtype: Literal["conceptual", "experience", "scenario", "system_design", "coding", "debugging", "behavioral"]
    difficulty: Literal["easy", "medium", "hard"]
    topics: list[str] = Field(description="1-3 topic ids from the provided list.")


class GeneratedQuestionsOut(BaseModel):
    questions: list[GeneratedQuestion]


class FocusArea(BaseModel):
    topic_id: str
    why: str = Field(description="Why this needs work, citing evidence from the answers.")


class InterviewReportOut(BaseModel):
    summary: str = Field(description="3-4 sentence overall debrief, written to the candidate.")
    strengths: list[str] = Field(description="2-4 strengths across the interview.")
    focus_areas: list[FocusArea] = Field(description="2-4 topics to study next, most important first.")
    next_steps: list[str] = Field(description="3-5 concrete next actions.")


class EnrichItem(BaseModel):
    id: int
    qtype: Literal["conceptual", "experience", "scenario", "system_design", "coding", "debugging", "behavioral"]
    difficulty: Literal["easy", "medium", "hard"]
    topics: list[str] = Field(description="1-3 topic ids from the provided taxonomy, most relevant first.")


class EnrichOut(BaseModel):
    items: list[EnrichItem]


class SummaryOut(BaseModel):
    summary_md: str
