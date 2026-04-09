import base64
from datetime import datetime, timezone
from typing import Sequence
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import select

from app.api.deps import (
    CurrentUser,
    SessionDep,
    get_current_client_user,
    get_current_consultant_user,
)
from app.models import (
    Client,
    Message,
    PortalFile,
    PortalFileCreate,
    PortalFileDownload,
    PortalFilePublic,
    PortalMessage,
    PortalMessageCreate,
    PortalMessagePublic,
    PortalOpenItem,
    PortalOpenItemCreate,
    PortalOpenItemPublic,
    PortalOpenItemUpdate,
    PortalOverviewPublic,
    PortalUpdate,
    PortalUpdateCreate,
    PortalUpdatePublic,
    ProposalDraft,
    ProposalDraftListItem,
    ProposalFeedbackRequest,
    SharedProposalPublic,
    User,
)
from app.api.routes.consulting import _serialize_shared_draft

router = APIRouter(prefix="/portal", tags=["portal"])

MAX_PORTAL_FILE_BYTES = 5_000_000


def _get_owned_client(session: SessionDep, consultant: User, client_id: UUID) -> Client:
    client = session.get(Client, client_id)
    if not client or (client.owner_id != consultant.id and not consultant.is_superuser):
        raise HTTPException(status_code=404, detail="Client not found")
    return client


def _get_portal_client(session: SessionDep, client_user: User) -> Client:
    client = session.get(Client, client_user.client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


def _get_proposal_for_client(session: SessionDep, client_id: UUID, draft_id: UUID) -> ProposalDraft:
    draft = session.get(ProposalDraft, draft_id)
    if not draft or draft.client_id != client_id:
        raise HTTPException(status_code=404, detail="Proposal not found")
    return draft


def _proposal_item(draft: ProposalDraft, version_count: int) -> ProposalDraftListItem:
    return ProposalDraftListItem.model_validate(
        draft,
        update={"client_name": None, "version_count": version_count},
    )


def _portal_drafts(session: SessionDep, client_id: UUID) -> list[ProposalDraft]:
    return list(
        session.exec(
            select(ProposalDraft)
            .where(ProposalDraft.client_id == client_id)
            .order_by(ProposalDraft.updated_at.desc())
        ).all()
    )


def _portal_message_public(message: PortalMessage, sender: User | None) -> PortalMessagePublic:
    sender_name = sender.full_name or sender.nickname or sender.email if sender else None
    return PortalMessagePublic.model_validate(message, update={"sender_name": sender_name})


def _parse_file_data_url(data_url: str) -> tuple[str, str, int]:
    cleaned = data_url.strip()
    if not cleaned.startswith("data:") or ";base64," not in cleaned:
        raise HTTPException(status_code=400, detail="File format is invalid.")
    header, encoded = cleaned.split(";base64,", 1)
    mime_type = header.removeprefix("data:") or "application/octet-stream"
    try:
        decoded = base64.b64decode(encoded, validate=True)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=400, detail="File contents are invalid.") from exc
    if len(decoded) > MAX_PORTAL_FILE_BYTES:
        raise HTTPException(status_code=400, detail="Files must be under 5 MB.")
    return mime_type, encoded, len(decoded)


@router.get("/overview", response_model=PortalOverviewPublic)
def read_portal_overview(
    session: SessionDep,
    current_user: User = Depends(get_current_client_user),
) -> PortalOverviewPublic:
    client = _get_portal_client(session, current_user)
    drafts = _portal_drafts(session, client.id)
    pending_approvals = sum(1 for draft in drafts if draft.status in {"shared", "changes_requested"})
    shared_files = len(session.exec(select(PortalFile).where(PortalFile.client_id == client.id)).all())
    active_open_items = len(
        session.exec(
            select(PortalOpenItem).where(
                PortalOpenItem.client_id == client.id,
                PortalOpenItem.status.in_(["open", "pending", "awaiting_response"]),
            )
        ).all()
    )
    unread_messages = len(
        session.exec(
            select(PortalMessage).where(
                PortalMessage.client_id == client.id,
                PortalMessage.sender_role == "consultant",
                PortalMessage.is_read.is_(False),
            )
        ).all()
    )
    recent_updates = len(session.exec(select(PortalUpdate).where(PortalUpdate.client_id == client.id)).all())
    return PortalOverviewPublic(
        client_id=client.id,
        client_name=client.name,
        pending_approvals=pending_approvals,
        shared_files=shared_files,
        active_open_items=active_open_items,
        unread_messages=unread_messages,
        recent_updates=recent_updates,
    )


@router.get("/proposals", response_model=list[ProposalDraftListItem])
def list_portal_proposals(
    session: SessionDep,
    current_user: User = Depends(get_current_client_user),
) -> list[ProposalDraftListItem]:
    client = _get_portal_client(session, current_user)
    drafts = _portal_drafts(session, client.id)
    counts: dict[UUID, int] = {}
    latest: dict[UUID, ProposalDraft] = {}
    for draft in drafts:
        base_id = draft.base_draft_id or draft.id
        counts[base_id] = counts.get(base_id, 0) + 1
        current = latest.get(base_id)
        if not current or draft.version_number > current.version_number:
            latest[base_id] = draft
    return [_proposal_item(draft, counts[draft.base_draft_id or draft.id]) for draft in latest.values()]


@router.get("/proposals/pending", response_model=list[ProposalDraftListItem])
def list_portal_pending_approvals(
    session: SessionDep,
    current_user: User = Depends(get_current_client_user),
) -> list[ProposalDraftListItem]:
    proposals = list_portal_proposals(session=session, current_user=current_user)
    return [proposal for proposal in proposals if proposal.status in {"shared", "changes_requested"}]


@router.get("/proposals/{draft_id}", response_model=SharedProposalPublic)
def read_portal_proposal(
    draft_id: UUID,
    session: SessionDep,
    current_user: User = Depends(get_current_client_user),
) -> SharedProposalPublic:
    client = _get_portal_client(session, current_user)
    draft = _get_proposal_for_client(session, client.id, draft_id)
    consultant = session.get(User, draft.owner_id)
    return _serialize_shared_draft(draft, client.name, consultant)


@router.post("/proposals/{draft_id}/feedback", response_model=SharedProposalPublic)
def submit_portal_proposal_feedback(
    draft_id: UUID,
    body: ProposalFeedbackRequest,
    session: SessionDep,
    current_user: User = Depends(get_current_client_user),
) -> SharedProposalPublic:
    client = _get_portal_client(session, current_user)
    draft = _get_proposal_for_client(session, client.id, draft_id)
    if body.approved:
        draft.status = "approved"
        draft.approved_at = draft.approved_at or datetime.now(timezone.utc)
        draft.redline_notes = body.redline_notes
    else:
        if not body.redline_notes or not body.redline_notes.strip():
            raise HTTPException(status_code=400, detail="Redline notes are required when requesting changes")
        draft.status = "changes_requested"
        draft.redline_notes = body.redline_notes.strip()
        draft.approved_at = None
    session.add(draft)
    session.commit()
    session.refresh(draft)
    consultant = session.get(User, draft.owner_id)
    return _serialize_shared_draft(draft, client.name, consultant)


@router.get("/files", response_model=list[PortalFilePublic])
def list_portal_files(
    session: SessionDep,
    current_user: User = Depends(get_current_client_user),
) -> Sequence[PortalFile]:
    client = _get_portal_client(session, current_user)
    return session.exec(select(PortalFile).where(PortalFile.client_id == client.id).order_by(PortalFile.created_at.desc())).all()


@router.get("/files/{file_id}/download", response_model=PortalFileDownload)
def download_portal_file(
    file_id: UUID,
    session: SessionDep,
    current_user: User = Depends(get_current_client_user),
) -> PortalFileDownload:
    client = _get_portal_client(session, current_user)
    portal_file = session.get(PortalFile, file_id)
    if not portal_file or portal_file.client_id != client.id:
        raise HTTPException(status_code=404, detail="File not found")
    return PortalFileDownload(
        file_name=portal_file.file_name,
        mime_type=portal_file.mime_type,
        data_base64=portal_file.file_data_base64,
    )


@router.get("/updates", response_model=list[PortalUpdatePublic])
def list_portal_updates(
    session: SessionDep,
    current_user: User = Depends(get_current_client_user),
) -> Sequence[PortalUpdate]:
    client = _get_portal_client(session, current_user)
    return session.exec(select(PortalUpdate).where(PortalUpdate.client_id == client.id).order_by(PortalUpdate.created_at.desc())).all()


@router.get("/open-items", response_model=list[PortalOpenItemPublic])
def list_portal_open_items(
    session: SessionDep,
    current_user: User = Depends(get_current_client_user),
) -> Sequence[PortalOpenItem]:
    client = _get_portal_client(session, current_user)
    return session.exec(select(PortalOpenItem).where(PortalOpenItem.client_id == client.id).order_by(PortalOpenItem.created_at.desc())).all()


@router.patch("/open-items/{item_id}", response_model=PortalOpenItemPublic)
def update_portal_open_item(
    item_id: UUID,
    body: PortalOpenItemUpdate,
    session: SessionDep,
    current_user: User = Depends(get_current_client_user),
) -> PortalOpenItem:
    client = _get_portal_client(session, current_user)
    item = session.get(PortalOpenItem, item_id)
    if not item or item.client_id != client.id:
        raise HTTPException(status_code=404, detail="Open item not found")
    updates = body.model_dump(exclude_unset=True)
    allowed = {"status"}
    for key, value in updates.items():
        if key in allowed:
            setattr(item, key, value)
    session.add(item)
    session.commit()
    session.refresh(item)
    return item


@router.get("/messages", response_model=list[PortalMessagePublic])
def list_portal_messages(
    session: SessionDep,
    current_user: User = Depends(get_current_client_user),
) -> list[PortalMessagePublic]:
    client = _get_portal_client(session, current_user)
    messages = list(
        session.exec(
            select(PortalMessage).where(PortalMessage.client_id == client.id).order_by(PortalMessage.created_at.asc())
        ).all()
    )
    unread = [message for message in messages if message.sender_role == "consultant" and not message.is_read]
    for message in unread:
        message.is_read = True
        session.add(message)
    if unread:
        session.commit()
    return [_portal_message_public(message, session.get(User, message.sender_user_id)) for message in messages]


@router.post("/messages", response_model=PortalMessagePublic, status_code=status.HTTP_201_CREATED)
def create_portal_message(
    body: PortalMessageCreate,
    session: SessionDep,
    current_user: User = Depends(get_current_client_user),
) -> PortalMessagePublic:
    client = _get_portal_client(session, current_user)
    message = PortalMessage(
        client_id=client.id,
        owner_id=client.owner_id,
        sender_user_id=current_user.id,
        sender_role="client",
        body=body.body.strip(),
    )
    session.add(message)
    session.commit()
    session.refresh(message)
    return _portal_message_public(message, current_user)


@router.get("/clients/{client_id}/files", response_model=list[PortalFilePublic])
def list_consultant_portal_files(
    client_id: UUID,
    session: SessionDep,
    current_user: User = Depends(get_current_consultant_user),
) -> Sequence[PortalFile]:
    client = _get_owned_client(session, current_user, client_id)
    return session.exec(select(PortalFile).where(PortalFile.client_id == client.id).order_by(PortalFile.created_at.desc())).all()


@router.post("/clients/{client_id}/files", response_model=PortalFilePublic, status_code=status.HTTP_201_CREATED)
def create_consultant_portal_file(
    client_id: UUID,
    body: PortalFileCreate,
    session: SessionDep,
    current_user: User = Depends(get_current_consultant_user),
) -> PortalFile:
    client = _get_owned_client(session, current_user, client_id)
    mime_type, encoded, size_bytes = _parse_file_data_url(body.file_data_url)
    portal_file = PortalFile(
        client_id=client.id,
        owner_id=current_user.id,
        title=body.title,
        description=body.description,
        file_name=body.file_name,
        mime_type=mime_type,
        size_bytes=size_bytes,
        file_data_base64=encoded,
    )
    session.add(portal_file)
    session.commit()
    session.refresh(portal_file)
    return portal_file


@router.delete("/clients/{client_id}/files/{file_id}", response_model=Message)
def delete_consultant_portal_file(
    client_id: UUID,
    file_id: UUID,
    session: SessionDep,
    current_user: User = Depends(get_current_consultant_user),
) -> Message:
    client = _get_owned_client(session, current_user, client_id)
    portal_file = session.get(PortalFile, file_id)
    if not portal_file or portal_file.client_id != client.id:
        raise HTTPException(status_code=404, detail="File not found")
    session.delete(portal_file)
    session.commit()
    return Message(message="File deleted successfully")


@router.get("/clients/{client_id}/updates", response_model=list[PortalUpdatePublic])
def list_consultant_portal_updates(
    client_id: UUID,
    session: SessionDep,
    current_user: User = Depends(get_current_consultant_user),
) -> Sequence[PortalUpdate]:
    client = _get_owned_client(session, current_user, client_id)
    return session.exec(select(PortalUpdate).where(PortalUpdate.client_id == client.id).order_by(PortalUpdate.created_at.desc())).all()


@router.post("/clients/{client_id}/updates", response_model=PortalUpdatePublic, status_code=status.HTTP_201_CREATED)
def create_consultant_portal_update(
    client_id: UUID,
    body: PortalUpdateCreate,
    session: SessionDep,
    current_user: User = Depends(get_current_consultant_user),
) -> PortalUpdate:
    client = _get_owned_client(session, current_user, client_id)
    update = PortalUpdate(client_id=client.id, owner_id=current_user.id, **body.model_dump())
    session.add(update)
    session.commit()
    session.refresh(update)
    return update


@router.get("/clients/{client_id}/open-items", response_model=list[PortalOpenItemPublic])
def list_consultant_portal_open_items(
    client_id: UUID,
    session: SessionDep,
    current_user: User = Depends(get_current_consultant_user),
) -> Sequence[PortalOpenItem]:
    client = _get_owned_client(session, current_user, client_id)
    return session.exec(select(PortalOpenItem).where(PortalOpenItem.client_id == client.id).order_by(PortalOpenItem.created_at.desc())).all()


@router.post("/clients/{client_id}/open-items", response_model=PortalOpenItemPublic, status_code=status.HTTP_201_CREATED)
def create_consultant_portal_open_item(
    client_id: UUID,
    body: PortalOpenItemCreate,
    session: SessionDep,
    current_user: User = Depends(get_current_consultant_user),
) -> PortalOpenItem:
    client = _get_owned_client(session, current_user, client_id)
    item = PortalOpenItem(client_id=client.id, owner_id=current_user.id, **body.model_dump())
    session.add(item)
    session.commit()
    session.refresh(item)
    return item


@router.patch("/clients/{client_id}/open-items/{item_id}", response_model=PortalOpenItemPublic)
def update_consultant_portal_open_item(
    client_id: UUID,
    item_id: UUID,
    body: PortalOpenItemUpdate,
    session: SessionDep,
    current_user: User = Depends(get_current_consultant_user),
) -> PortalOpenItem:
    client = _get_owned_client(session, current_user, client_id)
    item = session.get(PortalOpenItem, item_id)
    if not item or item.client_id != client.id:
        raise HTTPException(status_code=404, detail="Open item not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(item, key, value)
    session.add(item)
    session.commit()
    session.refresh(item)
    return item


@router.get("/clients/{client_id}/messages", response_model=list[PortalMessagePublic])
def list_consultant_portal_messages(
    client_id: UUID,
    session: SessionDep,
    current_user: User = Depends(get_current_consultant_user),
) -> list[PortalMessagePublic]:
    client = _get_owned_client(session, current_user, client_id)
    messages = list(
        session.exec(
            select(PortalMessage).where(PortalMessage.client_id == client.id).order_by(PortalMessage.created_at.asc())
        ).all()
    )
    return [_portal_message_public(message, session.get(User, message.sender_user_id)) for message in messages]


@router.post("/clients/{client_id}/messages", response_model=PortalMessagePublic, status_code=status.HTTP_201_CREATED)
def create_consultant_portal_message(
    client_id: UUID,
    body: PortalMessageCreate,
    session: SessionDep,
    current_user: User = Depends(get_current_consultant_user),
) -> PortalMessagePublic:
    client = _get_owned_client(session, current_user, client_id)
    message = PortalMessage(
        client_id=client.id,
        owner_id=current_user.id,
        sender_user_id=current_user.id,
        sender_role="consultant",
        body=body.body.strip(),
    )
    session.add(message)
    session.commit()
    session.refresh(message)
    return _portal_message_public(message, current_user)
