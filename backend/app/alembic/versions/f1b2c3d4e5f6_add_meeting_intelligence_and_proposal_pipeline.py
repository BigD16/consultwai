"""Add meeting intelligence and proposal pipeline fields

Revision ID: f1b2c3d4e5f6
Revises: c7f9c2a1b8de
Create Date: 2026-04-06 00:00:00.000000
"""
from collections.abc import Sequence
from typing import Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = "f1b2c3d4e5f6"
down_revision: Union[str, None] = "c7f9c2a1b8de"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "proposal_draft",
        sa.Column("base_draft_id", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.add_column(
        "proposal_draft",
        sa.Column("version_number", sa.Integer(), nullable=False, server_default="1"),
    )
    op.add_column(
        "proposal_draft",
        sa.Column("status", sa.String(length=32), nullable=False, server_default="draft"),
    )
    op.add_column(
        "proposal_draft",
        sa.Column("share_token_hash", sa.String(length=64), nullable=True),
    )
    op.add_column(
        "proposal_draft",
        sa.Column("share_expires_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "proposal_draft",
        sa.Column("shared_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "proposal_draft",
        sa.Column("approved_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "proposal_draft",
        sa.Column("redline_notes", sa.Text(), nullable=True),
    )
    op.add_column(
        "proposal_draft",
        sa.Column("converted_to_project_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "proposal_draft",
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )
    op.create_index(
        "ix_proposal_draft_share_token_hash",
        "proposal_draft",
        ["share_token_hash"],
        unique=False,
    )
    op.create_foreign_key(
        "fk_proposal_draft_base_draft_id",
        "proposal_draft",
        "proposal_draft",
        ["base_draft_id"],
        ["id"],
        ondelete="CASCADE",
    )

    op.execute("UPDATE proposal_draft SET version_number = 1 WHERE version_number IS NULL")
    op.execute("UPDATE proposal_draft SET status = 'draft' WHERE status IS NULL")
    op.execute("UPDATE proposal_draft SET base_draft_id = id WHERE base_draft_id IS NULL")

    op.alter_column("proposal_draft", "version_number", server_default=None)
    op.alter_column("proposal_draft", "status", server_default=None)

    op.add_column(
        "meeting",
        sa.Column("client_id", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.add_column("meeting", sa.Column("transcript", sa.Text(), nullable=True))
    op.add_column("meeting", sa.Column("ai_summary", sa.Text(), nullable=True))
    op.add_column("meeting", sa.Column("decision_log", sa.Text(), nullable=True))
    op.add_column("meeting", sa.Column("next_steps", sa.Text(), nullable=True))
    op.create_foreign_key(
        "fk_meeting_client_id_client",
        "meeting",
        "client",
        ["client_id"],
        ["id"],
        ondelete="SET NULL",
    )


def downgrade() -> None:
    op.drop_constraint("fk_meeting_client_id_client", "meeting", type_="foreignkey")
    op.drop_column("meeting", "next_steps")
    op.drop_column("meeting", "decision_log")
    op.drop_column("meeting", "ai_summary")
    op.drop_column("meeting", "transcript")
    op.drop_column("meeting", "client_id")

    op.drop_constraint("fk_proposal_draft_base_draft_id", "proposal_draft", type_="foreignkey")
    op.drop_index("ix_proposal_draft_share_token_hash", table_name="proposal_draft")
    op.drop_column("proposal_draft", "updated_at")
    op.drop_column("proposal_draft", "converted_to_project_at")
    op.drop_column("proposal_draft", "redline_notes")
    op.drop_column("proposal_draft", "approved_at")
    op.drop_column("proposal_draft", "shared_at")
    op.drop_column("proposal_draft", "share_expires_at")
    op.drop_column("proposal_draft", "share_token_hash")
    op.drop_column("proposal_draft", "status")
    op.drop_column("proposal_draft", "version_number")
    op.drop_column("proposal_draft", "base_draft_id")
