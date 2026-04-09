"""Add user profile personalization fields

Revision ID: b2c4d6e8f0a1
Revises: a9b8c7d6e5f4
Create Date: 2026-04-08 00:00:00.000000
"""
from collections.abc import Sequence
from typing import Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "b2c4d6e8f0a1"
down_revision: Union[str, None] = "a9b8c7d6e5f4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("user", sa.Column("company_name", sa.String(length=255), nullable=True))
    op.add_column("user", sa.Column("nickname", sa.String(length=100), nullable=True))
    op.add_column("user", sa.Column("phone_number", sa.String(length=50), nullable=True))
    op.add_column("user", sa.Column("profile_image_data", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("user", "profile_image_data")
    op.drop_column("user", "phone_number")
    op.drop_column("user", "nickname")
    op.drop_column("user", "company_name")
