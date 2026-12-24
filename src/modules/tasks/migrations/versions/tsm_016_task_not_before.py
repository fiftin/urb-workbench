"""tasks: a task gets not_before_at — the moment before which it is not to be taken up

The second date a task is assigned. ``deadline_at`` says when the work is due; ``not_before_at``
says when it may begin: a task that waits for a date — a release, an expiry, somebody's return —
stays in the list without being picked up early. Nullable, no default: an existing task waits for
nothing, so the upgrade touches no data. The downgrade drops the column with whatever was set.

There is no index: no query sorts or filters by this date — it is read with the row.

The column stands where the model has it — right before ``deadline_at``, the start of the window
before its end — on SQLite, where batch mode places a column only when it rebuilds the table, so
the revision has it rebuild. PostgreSQL alters in place and appends the column at the end; nothing
reads by position.

On SQLite the rebuild of ``tasks`` drops the old table, and it is the parent of ``tasks_link``,
``tasks_stage``, ``tasks_journal``, ``tasks_note`` and ``tasks_file`` with ``ON DELETE CASCADE``:
the revision relies on the runner turning foreign keys off around the migration
(``core/database/sqlite.py::foreign_keys_disabled``), which also checks for violations after.

Revision ID: tsm_016_task_not_before
Revises: tsm_015_drop_notes
Create Date: 2026-12-24
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from src.core.database.types import timestamp

revision: str = "tsm_016_task_not_before"
down_revision: Union[str, None] = "tsm_015_drop_notes"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_TS = timestamp()
# The column the new one follows: the last of the text block, so it lands before ``deadline_at``.
_ANCHOR = "result"


def _sqlite() -> bool:
    return op.get_bind().dialect.name == "sqlite"


def upgrade() -> None:
    # Placement exists only when batch mode rebuilds the table; PostgreSQL alters in place, and
    # alembic refuses ``insert_after`` there outright instead of ignoring it.
    placed = {"insert_after": _ANCHOR} if _sqlite() else {}
    with op.batch_alter_table("tasks", recreate="always" if _sqlite() else "auto") as batch_op:
        batch_op.add_column(sa.Column("not_before_at", _TS, nullable=True), **placed)


def downgrade() -> None:
    with op.batch_alter_table("tasks") as batch_op:
        batch_op.drop_column("not_before_at")
