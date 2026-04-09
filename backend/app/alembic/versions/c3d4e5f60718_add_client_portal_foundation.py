"""Add client portal foundation

Revision ID: c3d4e5f60718
Revises: b2c4d6e8f0a1
Create Date: 2026-04-08 00:00:00.000000
"""
from collections.abc import Sequence
from typing import Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "c3d4e5f60718"
down_revision: Union[str, None] = "b2c4d6e8f0a1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "user",
        sa.Column("account_type", sa.String(length=32), nullable=False, server_default="consultant"),
    )
    op.add_column("user", sa.Column("client_id", postgresql.UUID(as_uuid=True), nullable=True))
    op.create_foreign_key(
        "fk_user_client_id_client",
        "user",
        "client",
        ["client_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_index("ix_user_client_id", "user", ["client_id"], unique=False)
    op.alter_column("user", "account_type", server_default=None)

    op.add_column("client_invite", sa.Column("client_id", postgresql.UUID(as_uuid=True), nullable=True))
    op.create_foreign_key(
        "fk_client_invite_client_id_client",
        "client_invite",
        "client",
        ["client_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_index("ix_client_invite_client_id", "client_invite", ["client_id"], unique=False)

    op.create_table(
        "portal_file",
        sa.Column("id", postgresql.UUID(as_uuid=True), server_default=sa.text("uuid_generate_v4()"), nullable=False),
        sa.Column("client_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("owner_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("file_name", sa.String(length=255), nullable=False),
        sa.Column("mime_type", sa.String(length=255), nullable=False),
        sa.Column("size_bytes", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("file_data_base64", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["client_id"], ["client.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["owner_id"], ["user.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_portal_file_client_id", "portal_file", ["client_id"], unique=False)
    op.create_index("ix_portal_file_owner_id", "portal_file", ["owner_id"], unique=False)

    op.create_table(
        "portal_update",
        sa.Column("id", postgresql.UUID(as_uuid=True), server_default=sa.text("uuid_generate_v4()"), nullable=False),
        sa.Column("client_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("owner_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("category", sa.String(length=64), nullable=False, server_default="general"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["client_id"], ["client.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["owner_id"], ["user.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_portal_update_client_id", "portal_update", ["client_id"], unique=False)
    op.create_index("ix_portal_update_owner_id", "portal_update", ["owner_id"], unique=False)

    op.create_table(
        "portal_open_item",
        sa.Column("id", postgresql.UUID(as_uuid=True), server_default=sa.text("uuid_generate_v4()"), nullable=False),
        sa.Column("client_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("owner_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("status", sa.String(length=32), nullable=False, server_default="open"),
        sa.Column("owner_type", sa.String(length=32), nullable=False, server_default="consultant"),
        sa.Column("due_datetime", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["client_id"], ["client.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["owner_id"], ["user.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_portal_open_item_client_id", "portal_open_item", ["client_id"], unique=False)
    op.create_index("ix_portal_open_item_owner_id", "portal_open_item", ["owner_id"], unique=False)

    op.create_table(
        "portal_message",
        sa.Column("id", postgresql.UUID(as_uuid=True), server_default=sa.text("uuid_generate_v4()"), nullable=False),
        sa.Column("client_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("owner_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("sender_user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("sender_role", sa.String(length=32), nullable=False, server_default="consultant"),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("is_read", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["client_id"], ["client.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["owner_id"], ["user.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["sender_user_id"], ["user.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_portal_message_client_id", "portal_message", ["client_id"], unique=False)
    op.create_index("ix_portal_message_owner_id", "portal_message", ["owner_id"], unique=False)
    op.create_index("ix_portal_message_sender_user_id", "portal_message", ["sender_user_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_portal_message_sender_user_id", table_name="portal_message")
    op.drop_index("ix_portal_message_owner_id", table_name="portal_message")
    op.drop_index("ix_portal_message_client_id", table_name="portal_message")
    op.drop_table("portal_message")

    op.drop_index("ix_portal_open_item_owner_id", table_name="portal_open_item")
    op.drop_index("ix_portal_open_item_client_id", table_name="portal_open_item")
    op.drop_table("portal_open_item")

    op.drop_index("ix_portal_update_owner_id", table_name="portal_update")
    op.drop_index("ix_portal_update_client_id", table_name="portal_update")
    op.drop_table("portal_update")

    op.drop_index("ix_portal_file_owner_id", table_name="portal_file")
    op.drop_index("ix_portal_file_client_id", table_name="portal_file")
    op.drop_table("portal_file")

    op.drop_index("ix_client_invite_client_id", table_name="client_invite")
    op.drop_constraint("fk_client_invite_client_id_client", "client_invite", type_="foreignkey")
    op.drop_column("client_invite", "client_id")

    op.drop_index("ix_user_client_id", table_name="user")
    op.drop_constraint("fk_user_client_id_client", "user", type_="foreignkey")
    op.drop_column("user", "client_id")
    op.drop_column("user", "account_type")
