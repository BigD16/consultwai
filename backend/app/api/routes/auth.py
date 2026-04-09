import hmac
import logging
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import quote

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlmodel import func, select

from app import crud
from app.api.deps import SessionDep, get_current_active_superuser
from app.core import security
from app.core.config import settings
from app.core.rate_limit import RateLimitConfig, enforce_rate_limit
from app.core.security import (
    generate_invite_token,
    get_invite_token_hash,
    get_password_hash,
    validate_password_strength,
)
from app.models import (
    AcceptInviteRequest,
    AcceptInviteResponse,
    AuthLoginRequest,
    Client,
    ClientInvite,
    ClientInviteCreate,
    ClientInvitePublic,
    ClientInvitesPublic,
    InviteAcceptanceResult,
    InviteClientResponse,
    InviteStatusMessage,
    SetPasswordFromInviteRequest,
    Token,
    User,
    UserCreate,
)
from app.utils import generate_client_invite_email, send_email

router = APIRouter(tags=["auth"])
logger = logging.getLogger(__name__)

GENERIC_INVITE_ERROR = "Invalid or expired invite"
GENERIC_LOGIN_ERROR = "Invalid email or password"

LOGIN_RATE_LIMIT = RateLimitConfig(
    scope="auth-login",
    limit=settings.AUTH_RATE_LIMIT_LOGIN_ATTEMPTS,
    window_seconds=settings.AUTH_RATE_LIMIT_WINDOW_SECONDS,
)
INVITE_RATE_LIMIT = RateLimitConfig(
    scope="auth-accept-invite",
    limit=settings.AUTH_RATE_LIMIT_INVITE_ATTEMPTS,
    window_seconds=settings.AUTH_RATE_LIMIT_WINDOW_SECONDS,
)
SET_PASSWORD_RATE_LIMIT = RateLimitConfig(
    scope="auth-set-password",
    limit=settings.AUTH_RATE_LIMIT_SET_PASSWORD_ATTEMPTS,
    window_seconds=settings.AUTH_RATE_LIMIT_WINDOW_SECONDS,
)


def authenticate_and_issue_token(
    *,
    session: SessionDep,
    email: str,
    password: str,
) -> Token:
    user = crud.authenticate(session=session, email=email, password=password)
    if not user or not user.is_active:
        raise HTTPException(status_code=400, detail=GENERIC_LOGIN_ERROR)
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return Token(
        access_token=security.create_access_token(
            user.id,
            expires_delta=access_token_expires,
        )
    )


def _invite_link(token: str) -> str:
    return f"{settings.FRONTEND_HOST}/accept-invite?token={quote(token)}"


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def _revoke_pending_invites(*, session: SessionDep, email: str, now: datetime) -> None:
    statement = select(ClientInvite).where(
        ClientInvite.email == email,
        ClientInvite.used_at.is_(None),
        ClientInvite.revoked_at.is_(None),
    )
    for invite in session.exec(statement).all():
        invite.revoked_at = now
        session.add(invite)


def _create_invite_record(
    *,
    session: SessionDep,
    payload: ClientInviteCreate,
    invited_by: User,
) -> tuple[ClientInvite, str]:
    normalized_email = _normalize_email(payload.email)
    if not payload.client_id:
        raise HTTPException(status_code=400, detail="Client record is required for portal access.")
    client = session.get(Client, payload.client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    active_user = crud.get_user_by_email(session=session, email=normalized_email)
    if active_user and active_user.is_active:
        raise HTTPException(
            status_code=409,
            detail="An active account already exists for this email.",
        )

    now = datetime.now(timezone.utc)
    _revoke_pending_invites(session=session, email=normalized_email, now=now)

    raw_token = generate_invite_token()
    invite = ClientInvite(
        email=normalized_email,
        full_name=payload.full_name,
        company_name=payload.company_name,
        client_id=payload.client_id,
        token_hash=get_invite_token_hash(raw_token),
        expires_at=now + timedelta(hours=settings.INVITE_TOKEN_EXPIRE_HOURS),
        invited_by_id=invited_by.id,
    )
    session.add(invite)
    session.commit()
    session.refresh(invite)
    logger.info(
        "client_invite_created invite_id=%s email=%s invited_by=%s",
        invite.id,
        invite.email,
        invited_by.id,
    )
    return invite, raw_token


def _get_valid_invite(*, session: SessionDep, token: str) -> ClientInvite | None:
    token_hash = get_invite_token_hash(token)
    statement = select(ClientInvite).where(ClientInvite.token_hash == token_hash)
    invite = session.exec(statement).first()
    if not invite:
        return None
    if not hmac.compare_digest(invite.token_hash, token_hash):
        return None
    now = datetime.now(timezone.utc)
    if invite.used_at or invite.revoked_at or invite.expires_at <= now:
        return None
    return invite


@router.post(
    "/admin/invite-client",
    response_model=InviteClientResponse,
)
def invite_client(
    *,
    session: SessionDep,
    payload: ClientInviteCreate,
    current_user: User = Depends(get_current_active_superuser),
) -> InviteClientResponse:
    invite, raw_token = _create_invite_record(
        session=session,
        payload=payload,
        invited_by=current_user,
    )
    invite_link = _invite_link(raw_token)
    email_sent = False
    if settings.emails_enabled:
        email_data = generate_client_invite_email(
            email_to=invite.email,
            invite_link=invite_link,
            invited_by_email=current_user.email,
            valid_hours=settings.INVITE_TOKEN_EXPIRE_HOURS,
        )
        send_email(
            email_to=invite.email,
            subject=email_data.subject,
            html_content=email_data.html_content,
        )
        email_sent = True
    return InviteClientResponse(
        invite=ClientInvitePublic.model_validate(invite),
        invite_link=invite_link,
        email_sent=email_sent,
    )


@router.get(
    "/admin/invites",
    response_model=ClientInvitesPublic,
)
def read_client_invites(
    session: SessionDep,
    current_user: User = Depends(get_current_active_superuser),
    skip: int = 0,
    limit: int = 100,
) -> Any:
    count_statement = select(func.count()).select_from(ClientInvite)
    count = session.exec(count_statement).one()
    invites = session.exec(
        select(ClientInvite)
        .order_by(ClientInvite.created_at.desc())
        .offset(skip)
        .limit(limit)
    ).all()
    return ClientInvitesPublic(data=invites, count=count)


@router.post("/admin/invite-client/{invite_id}/revoke", response_model=InviteStatusMessage)
def revoke_client_invite(
    invite_id: uuid.UUID,
    session: SessionDep,
    current_user: User = Depends(get_current_active_superuser),
) -> InviteStatusMessage:
    invite = session.get(ClientInvite, invite_id)
    if not invite:
        raise HTTPException(status_code=404, detail="Invite not found")
    if not invite.used_at and not invite.revoked_at:
        invite.revoked_at = datetime.now(timezone.utc)
        session.add(invite)
        session.commit()
        logger.info(
            "client_invite_revoked invite_id=%s revoked_by=%s",
            invite.id,
            current_user.id,
        )
    return InviteStatusMessage(message="Invite revoked")


@router.post("/admin/invite-client/{invite_id}/resend", response_model=InviteClientResponse)
def resend_client_invite(
    invite_id: uuid.UUID,
    session: SessionDep,
    current_user: User = Depends(get_current_active_superuser),
) -> InviteClientResponse:
    existing_invite = session.get(ClientInvite, invite_id)
    if not existing_invite:
        raise HTTPException(status_code=404, detail="Invite not found")
    existing_invite.revoked_at = datetime.now(timezone.utc)
    session.add(existing_invite)
    session.commit()
    payload = ClientInviteCreate(
        email=existing_invite.email,
        full_name=existing_invite.full_name,
        company_name=existing_invite.company_name,
        client_id=existing_invite.client_id,
    )
    invite, raw_token = _create_invite_record(
        session=session,
        payload=payload,
        invited_by=current_user,
    )
    invite_link = _invite_link(raw_token)
    email_sent = False
    if settings.emails_enabled:
        email_data = generate_client_invite_email(
            email_to=invite.email,
            invite_link=invite_link,
            invited_by_email=current_user.email,
            valid_hours=settings.INVITE_TOKEN_EXPIRE_HOURS,
        )
        send_email(
            email_to=invite.email,
            subject=email_data.subject,
            html_content=email_data.html_content,
        )
        email_sent = True
    logger.info(
        "client_invite_resent old_invite_id=%s new_invite_id=%s resent_by=%s",
        existing_invite.id,
        invite.id,
        current_user.id,
    )
    return InviteClientResponse(
        invite=ClientInvitePublic.model_validate(invite),
        invite_link=invite_link,
        email_sent=email_sent,
    )


@router.post("/auth/accept-invite", response_model=AcceptInviteResponse)
def accept_invite(
    request: Request,
    session: SessionDep,
    body: AcceptInviteRequest,
) -> AcceptInviteResponse:
    enforce_rate_limit(
        request,
        config=INVITE_RATE_LIMIT,
        identifier=get_invite_token_hash(body.token)[-12:],
    )
    invite = _get_valid_invite(session=session, token=body.token)
    if not invite:
        raise HTTPException(status_code=400, detail=GENERIC_INVITE_ERROR)
    if invite.client_id and not session.get(Client, invite.client_id):
        raise HTTPException(status_code=400, detail=GENERIC_INVITE_ERROR)
    return AcceptInviteResponse(
        email=invite.email,
        full_name=invite.full_name,
        company_name=invite.company_name,
        client_id=invite.client_id,
        expires_at=invite.expires_at,
    )


@router.post("/auth/set-password", response_model=InviteAcceptanceResult)
def set_password_from_invite(
    request: Request,
    session: SessionDep,
    body: SetPasswordFromInviteRequest,
) -> InviteAcceptanceResult:
    enforce_rate_limit(
        request,
        config=SET_PASSWORD_RATE_LIMIT,
        identifier=get_invite_token_hash(body.token)[-12:],
    )
    validate_password_strength(body.new_password)
    invite = _get_valid_invite(session=session, token=body.token)
    if not invite:
        raise HTTPException(status_code=400, detail=GENERIC_INVITE_ERROR)

    user = crud.get_user_by_email(session=session, email=invite.email)
    if user and user.is_active:
        raise HTTPException(status_code=400, detail=GENERIC_INVITE_ERROR)

    normalized_full_name = (body.full_name or invite.full_name or "").strip() or None
    if user:
        user.email = _normalize_email(invite.email)
        user.full_name = normalized_full_name
        user.company_name = invite.company_name
        user.account_type = "client"
        user.client_id = invite.client_id
        user.hashed_password = get_password_hash(body.new_password)
        user.is_active = True
        session.add(user)
    else:
        user = crud.create_user(
            session=session,
            user_create=UserCreate(
                email=invite.email,
                password=body.new_password,
                account_type="client",
                full_name=normalized_full_name,
                company_name=invite.company_name,
                client_id=invite.client_id,
                is_active=True,
                is_superuser=False,
            ),
        )

    invite.used_at = datetime.now(timezone.utc)
    session.add(invite)
    session.commit()
    session.refresh(user)
    logger.info(
        "client_invite_accepted invite_id=%s user_id=%s email=%s",
        invite.id,
        user.id,
        user.email,
    )

    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return InviteAcceptanceResult(
        message="Account activated successfully",
        access_token=security.create_access_token(
            user.id,
            expires_delta=access_token_expires,
        ),
    )


@router.post("/auth/login", response_model=Token)
def login(
    request: Request,
    session: SessionDep,
    body: AuthLoginRequest,
) -> Token:
    enforce_rate_limit(
        request,
        config=LOGIN_RATE_LIMIT,
        identifier=_normalize_email(body.email),
    )
    return authenticate_and_issue_token(
        session=session,
        email=body.email,
        password=body.password,
    )
