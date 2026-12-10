"""Pydantic validation schemas for API requests and responses."""
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    organization_name: str = Field(default="My Organization", min_length=2, max_length=120)
    industry: str = Field(default="general")


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)


class CustomerCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone_number: Optional[str] = None
    department: Optional[str] = None
    role_title: Optional[str] = None


class DatasetImportSampleRequest(BaseModel):
    sample_key: Literal["ai_academy", "sales", "finance", "inventory", "operations"]


class ReportGenerateRequest(BaseModel):
    dataset_id: str
    title: str = Field(min_length=2, max_length=160)
    report_type: str = Field(default="performance")
    format: Literal["pdf", "docx", "excel", "csv"] = "pdf"
    template_id: Optional[str] = None
    customer_id: Optional[str] = None
    group_by: Optional[str] = None
    selected_metrics: Optional[List[str]] = None
    filters: Optional[Dict[str, Any]] = None
    sort_by: Optional[str] = None
    sort_desc: bool = True
    search_query: Optional[str] = None
    include_ai_summary: bool = True
    notes: Optional[str] = None


class ReportCompareRequest(BaseModel):
    report_a_id: str
    report_b_id: str


class AskDataRequest(BaseModel):
    dataset_id: str
    question: str = Field(min_length=2, max_length=1000)


class NLReportBuilderRequest(BaseModel):
    dataset_id: str
    prompt: str = Field(min_length=4, max_length=1000)


class EmailDraftRequest(BaseModel):
    report_id: str
    recipient_name: Optional[str] = None
    tone: Literal["executive", "coaching", "urgent", "friendly"] = "executive"


class SendReportEmailRequest(BaseModel):
    report_id: str
    recipients: List[EmailStr] = Field(min_length=1)
    cc: List[EmailStr] = Field(default_factory=list)
    bcc: List[EmailStr] = Field(default_factory=list)
    subject: Optional[str] = None
    body: Optional[str] = None
    format: Optional[Literal["pdf", "docx", "excel", "csv"]] = None


class ScheduleCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=140)
    dataset_id: str
    template_id: Optional[str] = None
    report_title: str = Field(min_length=2, max_length=160)
    report_type: str = "performance"
    format: Literal["pdf", "docx", "excel", "csv"] = "pdf"
    frequency: Literal["daily", "weekly", "monthly"]
    run_time: str = Field(default="08:00", pattern=r"^\d{2}:\d{2}$")
    day_of_week: Optional[str] = "monday"
    day_of_month: Optional[int] = Field(default=1, ge=1, le=28)
    recipients: List[EmailStr] = Field(min_length=1)
    include_ai_summary: bool = True
    is_active: bool = True


class ScheduleUpdateRequest(BaseModel):
    is_active: Optional[bool] = None
    frequency: Optional[Literal["daily", "weekly", "monthly"]] = None
    run_time: Optional[str] = None
    recipients: Optional[List[EmailStr]] = None


class TemplateCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=140)
    description: Optional[str] = ""
    sector: str = "general"
    report_type: str = "executive"
    default_format: Literal["pdf", "docx", "excel", "csv"] = "pdf"
    config: Dict[str, Any] = Field(default_factory=dict)


class SettingsUpdateRequest(BaseModel):
    organization_name: Optional[str] = None
    industry: Optional[str] = None
    default_sender: Optional[str] = None
    timezone: Optional[str] = None


class AutoMLRequest(BaseModel):
    dataset_id: str
    target_column: Optional[str] = None


class WhatIfPredictRequest(BaseModel):
    dataset_id: str
    target_column: Optional[str] = None
    inputs: Dict[str, Any] = Field(default_factory=dict)


class KMeansRequest(BaseModel):
    dataset_id: str
    n_clusters: int = Field(default=3, ge=2, le=8)
