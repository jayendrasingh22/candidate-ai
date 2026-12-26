from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator


class Contact(BaseModel):
    email: str
    phone: Optional[str] = None
    location: Optional[str] = None
    linkedin: Optional[str] = None
    github: Optional[str] = None
    portfolio: Optional[str] = None
    email_college: Optional[str] = None


class Education(BaseModel):
    degree: str
    institution: str
    location: Optional[str] = None
    period: str
    score: str


class Project(BaseModel):
    name: str
    url: Optional[str] = None
    tech: list[str] = Field(default_factory=list)
    period: Optional[str] = None
    highlights: list[str]


class Experience(BaseModel):
    role: str
    organization: str
    period: str
    highlights: list[str] = Field(default_factory=list)


class Certification(BaseModel):
    name: str
    issuer: str
    date: Optional[str] = None


class CandidateProfile(BaseModel):
    name: str
    headline: str
    summary: str
    contact: Contact
    target_roles: list[str] = Field(default_factory=list)
    skills: dict[str, list[str]]
    education: list[Education]
    projects: list[Project]
    experience: list[Experience] = Field(default_factory=list)
    certifications: list[Certification] = Field(default_factory=list)
    achievements: list[str] = Field(default_factory=list)
    notes: list[str] = Field(
        default_factory=list,
        description="Facts the AI must know to answer honestly, such as what is NOT in the profile.",
    )


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    history: list[ChatMessage] = Field(default_factory=list, max_length=60)

    @field_validator("message")
    @classmethod
    def strip_and_require_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Message cannot be empty.")
        return value


class MatchRequest(BaseModel):
    job_description: str = Field(min_length=40, max_length=10000)

    @field_validator("job_description")
    @classmethod
    def strip_jd(cls, value: str) -> str:
        return value.strip()
