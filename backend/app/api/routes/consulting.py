from datetime import datetime
from typing import Any
from uuid import UUID

import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from app.api.deps import CurrentUser, SessionDep
from app.core.config import settings
from app.models import ProposalDraft, ProposalDraftPublic

router = APIRouter(prefix="/consulting", tags=["consulting"])

SYSTEM_CHAT = """
You are a fast, pragmatic IT consulting copilot.
You help with quick questions about networking, security, Windows, cloud,
medical-practice IT, and general solution design.

Be concise by default, but include specifics (products, patterns, commands)
when helpful. Assume the user is an IT professional talking to you
mid-consulting call.
"""

SYSTEM_INTAKE_DRAFT = """
You are a senior IT Solutions Architect specializing in medical practices.

You will be given structured discovery notes about a medical practice:
footprint, staff, EHR, current systems, pain points, compliance concerns,
budget, and timeline.

Your job is to produce an INTERNAL PLANNING DRAFT for the consultant, not
a client-facing document. Include:

1. A short summary of the practice and their situation.
2. A high-level proposed architecture (network, endpoints, Wi-Fi, servers/cloud,
   security stack, backup).
3. HIPAA and compliance considerations to keep in mind.
4. A list of key risks / unknowns.
5. 5-10 concrete follow-up questions the consultant should ask next.

Write clearly and in organized sections, but treat this as internal notes.
"""

SYSTEM_PROPOSAL = """
You are an IT consultant preparing a CLIENT-FACING IT infrastructure proposal
for a medical practice, based on an internal planning summary.

Transform the summary into a polished proposal with the following sections:

1. Executive Summary
2. Current Practice Overview
3. IT Requirements Summary
4. Recommended Solution Architecture
   - Network & Security
   - Endpoints & Devices
   - Servers / Cloud / Storage
   - Backup & Disaster Recovery
5. Security & HIPAA Considerations
6. Recommended Product Stack
   - Give real example vendors/models for firewalls, switches, Wi-Fi APs,
     endpoints, EDR, backup, MFA/SSO, VPN, email security, and monitoring.
7. Implementation Phases & Timeline
8. Estimated Budget Range (ballpark, not a quote)
9. Risks, Assumptions & Next Steps

Write in professional, client-ready language.
Do NOT mention internal drafts, prompts, or AI.
"""


class ChatRequest(BaseModel):
    prompt: str


class ChatResponse(BaseModel):
    response: str


class IntakeDraftRequest(BaseModel):
    prompt: str


class IntakeDraftResponse(BaseModel):
    draft: str


class ProposalRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    intake_summary: str = Field(alias="intakeSummary")


class ProposalResponse(BaseModel):
    proposal: str


class ProposalDraftSaveRequest(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    content: str = Field(min_length=1)


class ProposalDraftSaveResponse(BaseModel):
    id: UUID
    title: str
    content: str
    created_at: datetime


def _build_headers() -> dict[str, str]:
    if not settings.LLM_API_KEY:
        return {}
    return {"Authorization": f"Bearer {settings.LLM_API_KEY}"}


async def call_model(system_prompt: str, user_content: str) -> str:
    payload = {
        "model": settings.LLM_MODEL,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_content},
        ],
    }

    if not settings.LLM_ENDPOINT:
        raise HTTPException(
            status_code=500,
            detail="LLM endpoint is not configured. Set LLM_ENDPOINT in the environment.",
        )

    try:
        async with httpx.AsyncClient(timeout=settings.LLM_TIMEOUT_SECONDS) as client:
            response = await client.post(
                str(settings.LLM_ENDPOINT), json=payload, headers=_build_headers()
            )
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Error communicating with model: {exc}",
        ) from exc

    try:
        data: Any = response.json()
    except ValueError as exc:
        raise HTTPException(
            status_code=502,
            detail="Invalid response from model service.",
        ) from exc

    if response.is_error:
        detail = data.get("error") if isinstance(data, dict) else response.text
        raise HTTPException(status_code=502, detail=f"Model error: {detail}")

    try:
        return data["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError) as exc:
        raise HTTPException(
            status_code=502,
            detail="Unexpected response format from model service.",
        ) from exc


@router.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest) -> ChatResponse:
    """
    General consulting assistant for ad-hoc chat.
    """
    answer = await call_model(SYSTEM_CHAT, req.prompt)
    return ChatResponse(response=answer)


@router.post("/intake_draft", response_model=IntakeDraftResponse)
async def intake_draft(req: IntakeDraftRequest) -> IntakeDraftResponse:
    """
    Internal planning draft for the intake form.
    """
    answer = await call_model(SYSTEM_INTAKE_DRAFT, req.prompt)
    return IntakeDraftResponse(draft=answer)


@router.post("/generate_proposal", response_model=ProposalResponse)
async def generate_proposal(req: ProposalRequest) -> ProposalResponse:
    """
    Client-facing proposal based on an intake summary.
    """
    answer = await call_model(SYSTEM_PROPOSAL, req.intake_summary)
    return ProposalResponse(proposal=answer)


@router.post("/ask", response_model=ChatResponse)
async def ask_compat(req: ChatRequest) -> ChatResponse:
    """
    Legacy /ask route, mapped to the chat assistant.
    """
    answer = await call_model(SYSTEM_CHAT, req.prompt)
    return ChatResponse(response=answer)


@router.post("/proposal_drafts", response_model=ProposalDraftSaveResponse)
def save_proposal_draft(
    req: ProposalDraftSaveRequest,
    session: SessionDep,
    current_user: CurrentUser,
) -> ProposalDraftSaveResponse:
    """
    Persist the final proposal draft for the current user.
    """
    draft = ProposalDraft(
        title=req.title,
        content=req.content,
        owner_id=current_user.id,
    )
    session.add(draft)
    session.commit()
    session.refresh(draft)
    return ProposalDraftSaveResponse(
        id=draft.id,
        title=draft.title,
        content=draft.content,
        created_at=draft.created_at,
    )
