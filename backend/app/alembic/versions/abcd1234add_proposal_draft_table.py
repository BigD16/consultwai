"""Add proposal_draft table

Revision ID: abcd1234add
Revises: d98dd8ec85a3
Create Date: 2025-02-15 00:00:00.000000
"""
from collections.abc import Sequence
from typing import Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "abcd1234add"
down_revision: Union[str, None] = "1a31ce608336"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
  op.create_table(
      "proposal_draft",
      sa.Column(
          "id",
          postgresql.UUID(as_uuid=True),
          server_default=sa.text("uuid_generate_v4()"),
          nullable=False,
      ),
      sa.Column("title", sa.String(length=255), nullable=False),
      sa.Column("content", sa.Text(), nullable=False),
      sa.Column("owner_id", postgresql.UUID(as_uuid=True), nullable=False),
      sa.Column(
          "created_at",
          sa.DateTime(timezone=True),
          server_default=sa.func.now(),
          nullable=False,
      ),
      sa.ForeignKeyConstraint(
          ["owner_id"], ["user.id"], ondelete="CASCADE"
      ),
      sa.PrimaryKeyConstraint("id"),
  )


def downgrade() -> None:
  op.drop_table("proposal_draft")
