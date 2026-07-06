"""Add game stats columns to users table

Revision ID: 002_user_stats
Revises: 001_initial_users
Create Date: 2026-06-27

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "002_user_stats"
down_revision: Union[str, None] = "001_initial_users"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("wins", sa.Integer, nullable=False, server_default="0"))
    op.add_column("users", sa.Column("total_games", sa.Integer, nullable=False, server_default="0"))
    op.add_column("users", sa.Column("total_correct", sa.Integer, nullable=False, server_default="0"))
    op.add_column("users", sa.Column("total_wrong", sa.Integer, nullable=False, server_default="0"))


def downgrade() -> None:
    op.drop_column("users", "total_wrong")
    op.drop_column("users", "total_correct")
    op.drop_column("users", "total_games")
    op.drop_column("users", "wins")
