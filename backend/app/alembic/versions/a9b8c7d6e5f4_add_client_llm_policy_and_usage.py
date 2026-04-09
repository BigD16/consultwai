"""Add client llm policy and usage

Revision ID: a9b8c7d6e5f4
Revises: f1b2c3d4e5f6
Create Date: 2026-04-06 00:00:00.000000
"""
from collections.abc import Sequence
from typing import Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = "a9b8c7d6e5f4"
down_revision: Union[str, None] = "f1b2c3d4e5f6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "client",
        sa.Column("monthly_token_limit", sa.Integer(), nullable=False, server_default="120000"),
    )
    op.add_column(
        "client",
        sa.Column("max_input_tokens", sa.Integer(), nullable=False, server_default="6000"),
    )
    op.add_column(
        "client",
        sa.Column("max_output_tokens", sa.Integer(), nullable=False, server_default="1800"),
    )
    op.add_column(
        "client",
        sa.Column("guardrail_level", sa.String(length=32), nullable=False, server_default="standard"),
    )
    op.alter_column("client", "monthly_token_limit", server_default=None)
    op.alter_column("client", "max_input_tokens", server_default=None)
    op.alter_column("client", "max_output_tokens", server_default=None)
    op.alter_column("client", "guardrail_level", server_default=None)

    op.create_table(
        "client_llm_usage",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("uuid_generate_v4()"),
            nullable=False,
        ),
        sa.Column("client_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("owner_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("operation", sa.String(length=64), nullable=False),
        sa.Column("model", sa.String(length=255), nullable=False),
        sa.Column("prompt_tokens", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("completion_tokens", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("total_tokens", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("blocked", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("blocked_reason", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["client_id"], ["client.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["owner_id"], ["user.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_client_llm_usage_client_id", "client_llm_usage", ["client_id"], unique=False)
    op.create_index("ix_client_llm_usage_operation", "client_llm_usage", ["operation"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_client_llm_usage_operation", table_name="client_llm_usage")
    op.drop_index("ix_client_llm_usage_client_id", table_name="client_llm_usage")
    op.drop_table("client_llm_usage")

    op.drop_column("client", "guardrail_level")
    op.drop_column("client", "max_output_tokens")
    op.drop_column("client", "max_input_tokens")
    op.drop_column("client", "monthly_token_limit")
