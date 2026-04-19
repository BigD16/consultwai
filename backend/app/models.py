import uuid
from datetime import datetime
from typing import Literal

from pydantic import EmailStr
from sqlalchemy import Column, DateTime, SmallInteger, Text, func
from sqlmodel import Field, Relationship, SQLModel


# Shared properties
class UserBase(SQLModel):
    email: EmailStr = Field(unique=True, index=True, max_length=255)
    is_active: bool = True
    is_superuser: bool = False
    account_type: str = Field(default="consultant", max_length=32)
    full_name: str | None = Field(default=None, max_length=255)
    company_name: str | None = Field(default=None, max_length=255)
    nickname: str | None = Field(default=None, max_length=100)
    phone_number: str | None = Field(default=None, max_length=50)
    profile_image_data: str | None = Field(default=None, sa_column=Column(Text))


# Properties to receive via API on creation
class UserCreate(UserBase):
    password: str = Field(min_length=8, max_length=128)
    client_id: uuid.UUID | None = None


class UserRegister(SQLModel):
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)
    full_name: str | None = Field(default=None, max_length=255)
    company_name: str | None = Field(default=None, max_length=255)


# Properties to receive via API on update, all are optional
class UserUpdate(UserBase):
    email: EmailStr | None = Field(default=None, max_length=255)  # type: ignore
    password: str | None = Field(default=None, min_length=8, max_length=128)
    client_id: uuid.UUID | None = None


class UserUpdateMe(SQLModel):
    full_name: str | None = Field(default=None, max_length=255)
    email: EmailStr | None = Field(default=None, max_length=255)
    company_name: str | None = Field(default=None, max_length=255)
    nickname: str | None = Field(default=None, max_length=100)
    phone_number: str | None = Field(default=None, max_length=50)
    profile_image_data: str | None = Field(default=None)


class UpdatePassword(SQLModel):
    current_password: str = Field(min_length=8, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


# Database model, database table inferred from class name
class User(UserBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    client_id: uuid.UUID | None = Field(
        default=None, foreign_key="client.id", nullable=True, ondelete="SET NULL"
    )
    hashed_password: str
    items: list["Item"] = Relationship(back_populates="owner", cascade_delete=True)


# Properties to return via API, id is always required
class UserPublic(UserBase):
    id: uuid.UUID
    client_id: uuid.UUID | None = None


class UsersPublic(SQLModel):
    data: list[UserPublic]
    count: int


class ConsultantProfilePublic(SQLModel):
    full_name: str | None = None
    company_name: str | None = None
    nickname: str | None = None
    email: EmailStr | None = None
    phone_number: str | None = None
    profile_image_data: str | None = None


# Shared properties
class ItemBase(SQLModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=255)


# Properties to receive on item creation
class ItemCreate(ItemBase):
    pass


# Properties to receive on item update
class ItemUpdate(ItemBase):
    title: str | None = Field(default=None, min_length=1, max_length=255)  # type: ignore


# Database model, database table inferred from class name
class Item(ItemBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    owner_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE"
    )
    owner: User | None = Relationship(back_populates="items")


class ClientBase(SQLModel):
    name: str = Field(min_length=1, max_length=255)
    contact_name: str | None = Field(default=None, max_length=255)
    notes: str | None = Field(default=None, sa_column=Column(Text))
    monthly_token_limit: int = Field(default=120000, ge=1000, le=5000000)
    max_input_tokens: int = Field(default=6000, ge=256, le=64000)
    max_output_tokens: int = Field(default=1800, ge=128, le=16000)
    guardrail_level: str = Field(default="standard", max_length=32)


class Client(ClientBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    owner_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE"
    )
    created_at: datetime = Field(
        sa_column=Column(
            DateTime(timezone=True),
            nullable=False,
            server_default=func.now(),
        )
    )
    updated_at: datetime = Field(
        sa_column=Column(
            DateTime(timezone=True),
            nullable=False,
            server_default=func.now(),
            onupdate=func.now(),
        )
    )


class ClientCreate(ClientBase):
    pass


class ClientPublic(ClientBase):
    id: uuid.UUID
    owner_id: uuid.UUID
    created_at: datetime
    updated_at: datetime


class ClientTokenPolicyPublic(SQLModel):
    client_id: uuid.UUID
    monthly_token_limit: int
    max_input_tokens: int
    max_output_tokens: int
    guardrail_level: str
    current_month_tokens_used: int
    remaining_tokens: int


class ClientLLMUsage(SQLModel, table=True):
    __tablename__ = "client_llm_usage"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    client_id: uuid.UUID = Field(
        foreign_key="client.id", nullable=False, ondelete="CASCADE", index=True
    )
    owner_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE"
    )
    operation: str = Field(max_length=64, index=True)
    model: str = Field(max_length=255)
    prompt_tokens: int = Field(default=0, ge=0)
    completion_tokens: int = Field(default=0, ge=0)
    total_tokens: int = Field(default=0, ge=0)
    blocked: bool = False
    blocked_reason: str | None = Field(default=None, sa_column=Column(Text))
    created_at: datetime = Field(
        sa_column=Column(
            DateTime(timezone=True),
            nullable=False,
            server_default=func.now(),
        )
    )


class ClientLLMUsagePublic(SQLModel):
    id: uuid.UUID
    client_id: uuid.UUID
    owner_id: uuid.UUID
    operation: str
    model: str
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int
    blocked: bool
    blocked_reason: str | None = None
    created_at: datetime


class ProposalDraftBase(SQLModel):
    title: str = Field(min_length=1, max_length=255)
    content: str = Field(sa_column=Column(Text), min_length=1)


class ProposalDraft(ProposalDraftBase, table=True):
    __tablename__ = "proposal_draft"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    owner_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE"
    )
    client_id: uuid.UUID | None = Field(
        default=None, foreign_key="client.id", nullable=True, ondelete="SET NULL"
    )
    base_draft_id: uuid.UUID | None = Field(
        default=None,
        foreign_key="proposal_draft.id",
        nullable=True,
        ondelete="CASCADE",
    )
    version_number: int = Field(default=1)
    status: str = Field(default="draft", max_length=32)
    share_token_hash: str | None = Field(default=None, max_length=64, index=True)
    share_expires_at: datetime | None = Field(
        default=None, sa_column=Column(DateTime(timezone=True), nullable=True)
    )
    shared_at: datetime | None = Field(
        default=None, sa_column=Column(DateTime(timezone=True), nullable=True)
    )
    approved_at: datetime | None = Field(
        default=None, sa_column=Column(DateTime(timezone=True), nullable=True)
    )
    redline_notes: str | None = Field(default=None, sa_column=Column(Text))
    converted_to_project_at: datetime | None = Field(
        default=None, sa_column=Column(DateTime(timezone=True), nullable=True)
    )
    created_at: datetime = Field(
        sa_column=Column(
            DateTime(timezone=True),
            nullable=False,
            server_default=func.now(),
        )
    )
    updated_at: datetime = Field(
        sa_column=Column(
            DateTime(timezone=True),
            nullable=False,
            server_default=func.now(),
            onupdate=func.now(),
        )
    )


class ProposalDraftCreate(ProposalDraftBase):
    pass


class ProposalDraftPublic(ProposalDraftBase):
    id: uuid.UUID
    owner_id: uuid.UUID
    client_id: uuid.UUID | None = None
    base_draft_id: uuid.UUID | None = None
    version_number: int
    status: str
    share_expires_at: datetime | None = None
    shared_at: datetime | None = None
    approved_at: datetime | None = None
    redline_notes: str | None = None
    converted_to_project_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class ClientInviteBase(SQLModel):
    email: EmailStr = Field(index=True, max_length=255)
    full_name: str | None = Field(default=None, max_length=255)
    company_name: str | None = Field(default=None, max_length=255)
    client_id: uuid.UUID | None = Field(default=None, foreign_key="client.id", nullable=True)


class ClientInvite(ClientInviteBase, table=True):
    __tablename__ = "client_invite"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    token_hash: str = Field(max_length=64, index=True)
    expires_at: datetime = Field(
        sa_column=Column(DateTime(timezone=True), nullable=False, index=True)
    )
    used_at: datetime | None = Field(
        default=None, sa_column=Column(DateTime(timezone=True), nullable=True)
    )
    revoked_at: datetime | None = Field(
        default=None, sa_column=Column(DateTime(timezone=True), nullable=True)
    )
    invited_by_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE"
    )
    created_at: datetime = Field(
        sa_column=Column(
            DateTime(timezone=True),
            nullable=False,
            server_default=func.now(),
        )
    )


class ClientInviteCreate(ClientInviteBase):
    pass


class ClientInvitePublic(ClientInviteBase):
    id: uuid.UUID
    expires_at: datetime
    used_at: datetime | None
    revoked_at: datetime | None
    invited_by_id: uuid.UUID
    created_at: datetime


class ClientInvitesPublic(SQLModel):
    data: list[ClientInvitePublic]
    count: int


class InviteClientResponse(SQLModel):
    invite: ClientInvitePublic
    invite_link: str | None = None
    email_sent: bool = False


class AcceptInviteRequest(SQLModel):
    token: str = Field(min_length=32, max_length=512)


class AcceptInviteResponse(SQLModel):
    email: EmailStr
    full_name: str | None = None
    company_name: str | None = None
    client_id: uuid.UUID | None = None
    expires_at: datetime


class SetPasswordFromInviteRequest(SQLModel):
    token: str = Field(min_length=32, max_length=512)
    new_password: str = Field(min_length=8, max_length=128)
    full_name: str | None = Field(default=None, max_length=255)


class InviteAcceptanceResult(SQLModel):
    message: str
    access_token: str
    token_type: str = "bearer"


class AuthLoginRequest(SQLModel):
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=1, max_length=128)


class InviteStatusMessage(SQLModel):
    message: str


AccountStatus = Literal["invited", "active", "revoked"]


class MeetingBase(SQLModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, sa_column=Column(Text))
    location: str | None = Field(default=None, max_length=255)
    start_datetime: datetime = Field(index=True)
    end_datetime: datetime = Field(index=True)
    client_id: uuid.UUID | None = Field(default=None, foreign_key="client.id", nullable=True, ondelete="SET NULL")
    transcript: str | None = Field(default=None, sa_column=Column(Text))
    ai_summary: str | None = Field(default=None, sa_column=Column(Text))
    decision_log: str | None = Field(default=None, sa_column=Column(Text))
    next_steps: str | None = Field(default=None, sa_column=Column(Text))


class Meeting(MeetingBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    owner_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE"
    )
    created_at: datetime = Field(
        sa_column=Column(
            DateTime(timezone=True),
            nullable=False,
            server_default=func.now(),
        )
    )
    updated_at: datetime = Field(
        sa_column=Column(
            DateTime(timezone=True),
            nullable=False,
            server_default=func.now(),
            onupdate=func.now(),
        )
    )


class MeetingCreate(MeetingBase):
    pass


class MeetingUpdate(SQLModel):
    title: str | None = Field(default=None, max_length=255)
    description: str | None = Field(default=None, sa_column=Column(Text))
    location: str | None = Field(default=None, max_length=255)
    start_datetime: datetime | None = Field(default=None)
    end_datetime: datetime | None = Field(default=None)
    client_id: uuid.UUID | None = Field(default=None)
    transcript: str | None = Field(default=None, sa_column=Column(Text))
    ai_summary: str | None = Field(default=None, sa_column=Column(Text))
    decision_log: str | None = Field(default=None, sa_column=Column(Text))
    next_steps: str | None = Field(default=None, sa_column=Column(Text))


class MeetingPublic(MeetingBase):
    id: uuid.UUID
    owner_id: uuid.UUID
    created_at: datetime
    updated_at: datetime


class MeetingAnalysisRequest(SQLModel):
    sync_to_client_file: bool = True
    create_todos: bool = True


class MeetingAnalysisResponse(SQLModel):
    meeting: MeetingPublic
    created_todo_ids: list[uuid.UUID] = []


class TodoBase(SQLModel):
    title: str = Field(min_length=1, max_length=255)
    notes: str | None = Field(default=None, sa_column=Column(Text))
    due_datetime: datetime | None = Field(default=None, index=True)
    priority: int | None = Field(
        default=None, sa_column=Column(SmallInteger, nullable=True)
    )
    completed: bool = False


class Todo(TodoBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    owner_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE"
    )
    created_at: datetime = Field(
        sa_column=Column(
            DateTime(timezone=True),
            nullable=False,
            server_default=func.now(),
        )
    )
    updated_at: datetime = Field(
        sa_column=Column(
            DateTime(timezone=True),
            nullable=False,
            server_default=func.now(),
            onupdate=func.now(),
        )
    )


class TodoCreate(TodoBase):
    pass


class TodoUpdate(SQLModel):
    title: str | None = Field(default=None, max_length=255)
    notes: str | None = Field(default=None, sa_column=Column(Text))
    due_datetime: datetime | None = Field(default=None)
    priority: int | None = Field(default=None)
    completed: bool | None = Field(default=None)


class TodoPublic(TodoBase):
    id: uuid.UUID
    owner_id: uuid.UUID
    created_at: datetime
    updated_at: datetime


# Properties to return via API, id is always required
class ItemPublic(ItemBase):
    id: uuid.UUID
    owner_id: uuid.UUID


class ItemsPublic(SQLModel):
    data: list[ItemPublic]
    count: int


# Generic message
class Message(SQLModel):
    message: str


# JSON payload containing access token
class Token(SQLModel):
    access_token: str
    token_type: str = "bearer"


# Contents of JWT token
class TokenPayload(SQLModel):
    sub: str | None = None


class NewPassword(SQLModel):
    token: str
    new_password: str = Field(min_length=8, max_length=128)


class ProposalShareResponse(SQLModel):
    share_link: str
    expires_at: datetime


class ProposalVersionPublic(ProposalDraftPublic):
    pass


class ProposalDraftListItem(ProposalDraftPublic):
    client_name: str | None = None
    version_count: int = 1


class ProposalFeedbackRequest(SQLModel):
    approved: bool = False
    redline_notes: str | None = Field(default=None, max_length=8000)


class SharedProposalPublic(SQLModel):
    id: uuid.UUID
    base_draft_id: uuid.UUID | None = None
    title: str
    content: str
    version_number: int
    status: str
    client_name: str | None = None
    created_at: datetime
    expires_at: datetime | None = None
    approved_at: datetime | None = None
    redline_notes: str | None = None
    consultant: ConsultantProfilePublic | None = None


class PortalOverviewPublic(SQLModel):
    client_id: uuid.UUID
    client_name: str
    pending_approvals: int
    shared_files: int
    active_open_items: int
    unread_messages: int
    recent_updates: int


class PortalFileBase(SQLModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, sa_column=Column(Text))


class PortalFile(PortalFileBase, table=True):
    __tablename__ = "portal_file"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    client_id: uuid.UUID = Field(
        foreign_key="client.id", nullable=False, ondelete="CASCADE", index=True
    )
    owner_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE", index=True
    )
    file_name: str = Field(max_length=255)
    mime_type: str = Field(max_length=255)
    size_bytes: int = Field(default=0, ge=0)
    file_data_base64: str = Field(sa_column=Column(Text))
    created_at: datetime = Field(
        sa_column=Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    )
    updated_at: datetime = Field(
        sa_column=Column(
            DateTime(timezone=True),
            nullable=False,
            server_default=func.now(),
            onupdate=func.now(),
        )
    )


class PortalFileCreate(PortalFileBase):
    file_name: str = Field(min_length=1, max_length=255)
    file_data_url: str = Field(min_length=32)


class PortalFilePublic(PortalFileBase):
    id: uuid.UUID
    client_id: uuid.UUID
    owner_id: uuid.UUID
    file_name: str
    mime_type: str
    size_bytes: int
    created_at: datetime
    updated_at: datetime


class PortalFileDownload(SQLModel):
    file_name: str
    mime_type: str
    data_base64: str


class PortalUpdateBase(SQLModel):
    title: str = Field(min_length=1, max_length=255)
    body: str = Field(min_length=1, sa_column=Column(Text))
    category: str = Field(default="general", max_length=64)


class PortalUpdate(PortalUpdateBase, table=True):
    __tablename__ = "portal_update"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    client_id: uuid.UUID = Field(
        foreign_key="client.id", nullable=False, ondelete="CASCADE", index=True
    )
    owner_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE", index=True
    )
    created_at: datetime = Field(
        sa_column=Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    )


class PortalUpdateCreate(PortalUpdateBase):
    pass


class PortalUpdatePublic(PortalUpdateBase):
    id: uuid.UUID
    client_id: uuid.UUID
    owner_id: uuid.UUID
    created_at: datetime


class PortalOpenItemBase(SQLModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, sa_column=Column(Text))
    status: str = Field(default="open", max_length=32)
    owner_type: str = Field(default="consultant", max_length=32)
    due_datetime: datetime | None = Field(default=None)


class PortalOpenItem(PortalOpenItemBase, table=True):
    __tablename__ = "portal_open_item"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    client_id: uuid.UUID = Field(
        foreign_key="client.id", nullable=False, ondelete="CASCADE", index=True
    )
    owner_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE", index=True
    )
    created_at: datetime = Field(
        sa_column=Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    )
    updated_at: datetime = Field(
        sa_column=Column(
            DateTime(timezone=True),
            nullable=False,
            server_default=func.now(),
            onupdate=func.now(),
        )
    )


class PortalOpenItemCreate(PortalOpenItemBase):
    pass


class PortalOpenItemUpdate(SQLModel):
    title: str | None = Field(default=None, max_length=255)
    description: str | None = Field(default=None, sa_column=Column(Text))
    status: str | None = Field(default=None, max_length=32)
    owner_type: str | None = Field(default=None, max_length=32)
    due_datetime: datetime | None = None


class PortalOpenItemPublic(PortalOpenItemBase):
    id: uuid.UUID
    client_id: uuid.UUID
    owner_id: uuid.UUID
    created_at: datetime
    updated_at: datetime


class PortalMessageBase(SQLModel):
    body: str = Field(min_length=1, sa_column=Column(Text))


class PortalMessage(PortalMessageBase, table=True):
    __tablename__ = "portal_message"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    client_id: uuid.UUID = Field(
        foreign_key="client.id", nullable=False, ondelete="CASCADE", index=True
    )
    owner_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE", index=True
    )
    sender_user_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE", index=True
    )
    sender_role: str = Field(default="consultant", max_length=32)
    is_read: bool = False
    created_at: datetime = Field(
        sa_column=Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    )


class PortalMessageCreate(PortalMessageBase):
    pass


class PortalMessagePublic(PortalMessageBase):
    id: uuid.UUID
    client_id: uuid.UUID
    owner_id: uuid.UUID
    sender_user_id: uuid.UUID
    sender_role: str
    sender_name: str | None = None
    is_read: bool
    created_at: datetime


class ConsultingIntakeAnswers(SQLModel):
    model_config = {"populate_by_name": True}

    practice_name: str = Field(alias="practiceName", min_length=1, max_length=255)
    contact_name: str = Field(default="", alias="contactName", max_length=255)
    specialty: str = Field(default="", max_length=255)
    location: str = Field(default="", max_length=255)
    num_providers: str = Field(default="", alias="numProviders", max_length=255)
    num_staff: str = Field(default="", alias="numStaff", max_length=255)
    num_exam_rooms: str = Field(default="", alias="numExamRooms", max_length=255)
    num_locations: str = Field(default="", alias="numLocations", max_length=255)
    current_ehr: str = Field(default="", alias="currentEHR", max_length=255)
    current_it_summary: str = Field(default="", alias="currentITSummary", sa_column=Column(Text))
    pain_points: str = Field(default="", alias="painPoints", sa_column=Column(Text))
    compliance_concerns: str = Field(default="", alias="complianceConcerns", sa_column=Column(Text))
    budget: str = Field(default="", max_length=255)
    timeline: str = Field(default="", max_length=255)
    hosting_preference: str = Field(default="", alias="hostingPreference", max_length=255)
    extra_notes: str = Field(default="", alias="extraNotes", sa_column=Column(Text))


class ConsultingWorkflowIntakeRequest(SQLModel):
    model_config = {"populate_by_name": True}

    client_id: uuid.UUID = Field(alias="clientId")
    answers: ConsultingIntakeAnswers


class ConsultingPlanSection(SQLModel):
    title: str
    content: str


class ConsultingWorkflowPlanResponse(SQLModel):
    sections: list[ConsultingPlanSection]
    follow_up_questions: list[str]
    raw_draft: str
    token_policy: ClientTokenPolicyPublic


class ConsultingWorkflowProposalRequest(SQLModel):
    model_config = {"populate_by_name": True}

    client_id: uuid.UUID = Field(alias="clientId")
    internal_plan: str = Field(alias="internalPlan", min_length=1)
    additional_guidance: str | None = Field(default=None, alias="additionalGuidance", max_length=4000)


class ConsultingWorkflowProposalResponse(SQLModel):
    proposal: str
    token_policy: ClientTokenPolicyPublic


class ConsultingWorkflowChatRequest(SQLModel):
    model_config = {"populate_by_name": True}

    client_id: uuid.UUID = Field(alias="clientId")
    question: str = Field(min_length=1, max_length=4000)
    context: str | None = Field(default=None, max_length=12000)
    stage: str = Field(default="planning", max_length=64)


class ConsultingWorkflowChatResponse(SQLModel):
    response: str
    token_policy: ClientTokenPolicyPublic


class ConsultingIntakeDraftAnswers(SQLModel):
    model_config = {"populate_by_name": True}

    practice_name: str = Field(default="", alias="practiceName", max_length=255)
    contact_name: str = Field(default="", alias="contactName", max_length=255)
    specialty: str = Field(default="", max_length=255)
    location: str = Field(default="", max_length=255)
    num_providers: str = Field(default="", alias="numProviders", max_length=255)
    num_staff: str = Field(default="", alias="numStaff", max_length=255)
    num_exam_rooms: str = Field(default="", alias="numExamRooms", max_length=255)
    num_locations: str = Field(default="", alias="numLocations", max_length=255)
    current_ehr: str = Field(default="", alias="currentEHR", max_length=255)
    current_it_summary: str = Field(default="", alias="currentITSummary")
    pain_points: str = Field(default="", alias="painPoints")
    compliance_concerns: str = Field(default="", alias="complianceConcerns")
    budget: str = Field(default="", max_length=255)
    timeline: str = Field(default="", max_length=255)
    hosting_preference: str = Field(default="", alias="hostingPreference", max_length=255)
    extra_notes: str = Field(default="", alias="extraNotes")


class ConsultingIntakeSuggestion(SQLModel):
    model_config = {"populate_by_name": True}

    field_key: str = Field(alias="fieldKey", min_length=1, max_length=64)
    value: str = Field(default="", max_length=8000)
    confidence: float = Field(default=0.0, ge=0.0, le=1.0)
    source_excerpt: str | None = Field(default=None, alias="sourceExcerpt", max_length=4000)
    status: str = Field(default="review", max_length=32)


class ConsultingTranscriptImportRequest(SQLModel):
    model_config = {"populate_by_name": True}

    client_id: uuid.UUID = Field(alias="clientId")
    transcript: str = Field(min_length=1, max_length=120000)
    source: str = Field(default="manual", max_length=64)
    existing_answers: ConsultingIntakeDraftAnswers | None = Field(
        default=None, alias="existingAnswers"
    )


class ConsultingTranscriptImportResponse(SQLModel):
    model_config = {"populate_by_name": True}

    transcript_summary: str = Field(alias="transcriptSummary")
    answers: ConsultingIntakeDraftAnswers
    suggested_answers: list[ConsultingIntakeSuggestion] = Field(alias="suggestedAnswers")
    missing_fields: list[str] = Field(alias="missingFields")
    assumptions: list[str]
    next_step: str = Field(alias="nextStep")
    token_policy: ClientTokenPolicyPublic


class ConsultingVoiceCaptureResponse(SQLModel):
    model_config = {"populate_by_name": True}

    transcript: str
    answers: ConsultingIntakeDraftAnswers
    suggested_answers: list[ConsultingIntakeSuggestion] = Field(alias="suggestedAnswers")
    missing_fields: list[str] = Field(alias="missingFields")
    assumptions: list[str]
    next_step: str = Field(alias="nextStep")
    auto_advance_field: str | None = Field(default=None, alias="autoAdvanceField")
    token_policy: ClientTokenPolicyPublic
