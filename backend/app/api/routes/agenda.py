from datetime import datetime
from typing import Sequence
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query, status
from sqlmodel import select

from app.api.deps import CurrentUser, SessionDep
from app.models import (
    Meeting,
    MeetingCreate,
    MeetingPublic,
    MeetingUpdate,
    Todo,
    TodoCreate,
    TodoPublic,
    TodoUpdate,
)

router = APIRouter(prefix="/agenda", tags=["agenda"])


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
    meeting = session.get(Meeting, meeting_id)
    if not meeting or meeting.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meeting not found")
    for key, value in meeting_in.model_dump(exclude_unset=True).items():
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
    meeting = session.get(Meeting, meeting_id)
    if not meeting or meeting.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meeting not found")
    session.delete(meeting)
    session.commit()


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
