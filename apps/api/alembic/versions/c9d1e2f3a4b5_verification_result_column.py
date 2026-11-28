"""Add verification_result JSONB column to videos and evidence tables.

Revision ID: c9d1e2f3a4b5
Revises: 837c7ef69730
Create Date: 2026-11-29 00:00:00.000000+00:00

This migration adds an advisory verification_result JSONB column to both
the videos and evidence tables. The column stores the structured output of
the evidence_verification service pipeline and defaults to an empty object
so all existing rows remain valid without a backfill.
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision = "c9d1e2f3a4b5"
down_revision = "837c7ef69730"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Set lock_timeout to avoid blocking long-running production queries.
    op.execute("SET lock_timeout = '5s'")

    op.add_column(
        "videos",
        sa.Column(
            "verification_result",
            JSONB,
            nullable=True,
            comment=(
                "Advisory forensic verification result produced by the "
                "evidence_verification service. NULL = not yet verified. "
                "Never treat as definitive proof of authenticity."
            ),
        ),
    )
    op.add_column(
        "evidence",
        sa.Column(
            "verification_result",
            JSONB,
            nullable=True,
            comment=(
                "Advisory forensic verification result for image evidence. "
                "NULL = not yet verified."
            ),
        ),
    )

    # Partial index for quickly finding unverified uploads needing review.
    op.create_index(
        "ix_videos_unverified",
        "videos",
        ["organization_id", "created_at"],
        postgresql_where=sa.text("verification_result IS NULL"),
    )


def downgrade() -> None:
    op.execute("SET lock_timeout = '5s'")

    op.drop_index("ix_videos_unverified", table_name="videos")
    op.drop_column("videos", "verification_result")
    op.drop_column("evidence", "verification_result")
