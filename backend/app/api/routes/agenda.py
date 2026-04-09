import json
from datetime import datetime
from typing import Sequence
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlmodel import select

from app.api.deps import CurrentUser, SessionDep, get_current_consultant_user
from app.models import (
    Client,
    Meeting,
    MeetingAnalysisRequest,
    MeetingAnalysisResponse,
    MeetingCreate,
    MeetingPublic,
    MeetingUpdate,
    Todo,
    TodoCreate,
    TodoPublic,
    TodoUpdate,
)
from app.services.llm import call_model

router = APIRouter(
    prefix="/agenda",
    tags=["agenda"],
    dependencies=[Depends(get_current_consultant_user)],
)

MEETING_ANALYSIS_SYSTEM = """
You are an operations copilot for a consulting firm.

Analyze the meeting transcript and notes, then return strict JSON with this shape:
{
  "summary": "2-4 sentence concise meeting summary",
  "decisions": ["decision 1", "decision 2"],
  "next_steps": [
    {
      "title": "short action item",
      "notes": "one sentence with owner/context",
      "due_hint": "optional due timing hint or null"
    }
  ]
}

Rules:
- Use only valid JSON.
- Keep decisions and next_steps concise.
- If the meeting lacks enough detail, return an empty array for decisions or next_steps.
"""


def _get_owned_meeting(session: SessionDep, current_user: CurrentUser, meeting_id: UUID) -> Meeting:
    meeting = session.get(Meeting, meeting_id)
    if not meeting or meeting.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meeting not found")
    return meeting


def _ensure_owned_client(session: SessionDep, current_user: CurrentUser, client_id: UUID | None) -> None:
    if not client_id:
        return
    client = session.get(Client, client_id)
    if not client or client.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Client not found")


def _meeting_context(meeting: Meeting) -> str:
    details = [
        f"Title: {meeting.title}",
        f"Start: {meeting.start_datetime.isoformat()}",
        f"End: {meeting.end_datetime.isoformat()}",
    ]
    if meeting.location:
        details.append(f"Location: {meeting.location}")
    if meeting.description:
        details.append(f"Description: {meeting.description}")
    if meeting.transcript:
        details.append(f"Transcript:\n{meeting.transcript}")
    return "\n".join(details)


def _parse_analysis_payload(raw: str) -> tuple[str, str | None, str | None, list[dict[str, str | None]]]:
    try:
        payload = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise HTTPException(
            status_code=502,
            detail="Model returned an invalid meeting analysis response.",
        ) from exc

    summary = str(payload.get("summary") or "").strip()
    decisions = payload.get("decisions") or []
    next_steps = payload.get("next_steps") or []

    if not summary:
        raise HTTPException(
            status_code=502,
            detail="Model did not return a meeting summary.",
        )

    decision_log = "\n".join(
        f"- {str(decision).strip()}"
        for decision in decisions
        if str(decision).strip()
    ) or None

    normalized_steps: list[dict[str, str | None]] = []
    for step in next_steps:
        if not isinstance(step, dict):
            continue
        title = str(step.get("title") or "").strip()
        if not title:
            continue
        notes = str(step.get("notes") or "").strip() or None
        due_hint = str(step.get("due_hint") or "").strip() or None
        normalized_steps.append({"title": title, "notes": notes, "due_hint": due_hint})

    next_steps_text = "\n".join(
        f"- {item['title']}" + (f": {item['notes']}" if item["notes"] else "")
        for item in normalized_steps
    ) or None

    return summary, decision_log, next_steps_text, normalized_steps


@router.get("/meetings", response_model=list[MeetingPublic])
def list_meetings(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    start: datetime = Query(...),
    end: datetime = Query(...),
) -> Sequence[Meeting]:
    stmt = (
        select(Meeting)
        .where(Meeting.owner_id == current_user.id)
        .where(Meeting.start_datetime <= end)
        .where(Meeting.end_datetime >= start)
        .order_by(Meeting.start_datetime)
    )
    return session.exec(stmt).all()


@router.post("/meetings", response_model=MeetingPublic, status_code=status.HTTP_201_CREATED)
def create_meeting(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    meeting_in: MeetingCreate,
) -> Meeting:
    _ensure_owned_client(session, current_user, meeting_in.client_id)
    meeting = Meeting(**meeting_in.model_dump(), owner_id=current_user.id)
    session.add(meeting)
    session.commit()
    session.refresh(meeting)
    return meeting


@router.patch("/meetings/{meeting_id}", response_model=MeetingPublic)
def update_meeting(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    meeting_id: UUID,
    meeting_in: MeetingUpdate,
) -> Meeting:
    meeting = _get_owned_meeting(session, current_user, meeting_id)
    incoming = meeting_in.model_dump(exclude_unset=True)
    if "client_id" in incoming:
        _ensure_owned_client(session, current_user, incoming["client_id"])
    for key, value in incoming.items():
        setattr(meeting, key, value)
    session.add(meeting)
    session.commit()
    session.refresh(meeting)
    return meeting


@router.delete("/meetings/{meeting_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_meeting(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    meeting_id: UUID,
) -> None:
    meeting = _get_owned_meeting(session, current_user, meeting_id)
    session.delete(meeting)
    session.commit()


@router.post("/meetings/{meeting_id}/analyze", response_model=MeetingAnalysisResponse)
async def analyze_meeting(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    meeting_id: UUID,
    analysis_in: MeetingAnalysisRequest,
) -> MeetingAnalysisResponse:
    meeting = _get_owned_meeting(session, current_user, meeting_id)
    if not meeting.transcript and not meeting.description:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Add meeting notes or a transcript before running analysis.",
        )

    analysis = await call_model(
        MEETING_ANALYSIS_SYSTEM,
        _meeting_context(meeting),
        max_output_tokens=1400,
    )
    summary, decision_log, next_steps_text, normalized_steps = _parse_analysis_payload(
        analysis.content
    )

    meeting.ai_summary = summary
    meeting.decision_log = decision_log
    meeting.next_steps = next_steps_text

    if analysis_in.sync_to_client_file and meeting.client_id:
        client = session.get(Client, meeting.client_id)
        if client and client.owner_id == current_user.id:
            existing_notes = (client.notes or "").strip()
            client_update = (
                f"Meeting intelligence synced {datetime.utcnow().strftime('%Y-%m-%d')}:\n"
                f"{summary}"
            )
            if decision_log:
                client_update += f"\n\nDecisions:\n{decision_log}"
            if next_steps_text:
                client_update += f"\n\nNext steps:\n{next_steps_text}"
            client.notes = f"{existing_notes}\n\n{client_update}".strip() if existing_notes else client_update
            session.add(client)

    created_todo_ids: list[UUID] = []
    if analysis_in.create_todos:
        for step in normalized_steps:
            todo = Todo(
                title=step["title"],
                notes=step["notes"] or f"Generated from meeting: {meeting.title}",
                owner_id=current_user.id,
            )
            session.add(todo)
            session.flush()
            created_todo_ids.append(todo.id)

    session.add(meeting)
    session.commit()
    session.refresh(meeting)
    return MeetingAnalysisResponse(
        meeting=MeetingPublic.model_validate(meeting),
        created_todo_ids=created_todo_ids,
    )


@router.get("/todos", response_model=list[TodoPublic])
def list_todos(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    completed: bool | None = Query(default=None),
) -> Sequence[Todo]:
    stmt = select(Todo).where(Todo.owner_id == current_user.id).order_by(Todo.created_at.desc())
    if completed is not None:
        stmt = stmt.where(Todo.completed == completed)
    return session.exec(stmt).all()


@router.post("/todos", response_model=TodoPublic, status_code=status.HTTP_201_CREATED)
def create_todo(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    todo_in: TodoCreate,
) -> Todo:
    todo = Todo(**todo_in.model_dump(), owner_id=current_user.id)
    session.add(todo)
    session.commit()
    session.refresh(todo)
    return todo


@router.patch("/todos/{todo_id}", response_model=TodoPublic)
def update_todo(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    todo_id: UUID,
    todo_in: TodoUpdate,
) -> Todo:
    todo = session.get(Todo, todo_id)
    if not todo or todo.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Todo not found")
    for key, value in todo_in.model_dump(exclude_unset=True).items():
        setattr(todo, key, value)
    session.add(todo)
    session.commit()
    session.refresh(todo)
    return todo


@router.delete("/todos/{todo_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_todo(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    todo_id: UUID,
) -> None:
    todo = session.get(Todo, todo_id)
    if not todo or todo.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Todo not found")
    session.delete(todo)
    session.commit()
