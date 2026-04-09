"""Add client invites

Revision ID: c7f9c2a1b8de
Revises: 6f8d3d2a9b61
Create Date: 2026-04-04 00:00:00.000000
"""
from collections.abc import Sequence
from typing import Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = "c7f9c2a1b8de"
down_revision: Union[str, None] = "6f8d3d2a9b61"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "client_invite",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("uuid_generate_v4()"),
            nullable=False,
        ),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("full_name", sa.String(length=255), nullable=True),
        sa.Column("company_name", sa.String(length=255), nullable=True),
        sa.Column("token_hash", sa.String(length=64), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("used_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("invited_by_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["invited_by_id"], ["user.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_client_invite_email", "client_invite", ["email"], unique=False)
    op.create_index(
        "ix_client_invite_token_hash",
        "client_invite",
        ["token_hash"],
        unique=False,
    )
    op.create_index(
        "ix_client_invite_expires_at",
        "client_invite",
        ["expires_at"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_client_invite_expires_at", table_name="client_invite")
    op.drop_index("ix_client_invite_token_hash", table_name="client_invite")
    op.drop_index("ix_client_invite_email", table_name="client_invite")
    op.drop_table("client_invite")
