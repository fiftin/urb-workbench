"""Migration ``tsm_016``: a task gets ``not_before_at``, and everything it already had stays.

The db tests build the schema with ``create_all`` and never run this revision over a database
that already holds tasks. Here it runs for real — up, down and up again, over a task with a
deadline and the rows hanging off it:

- an existing task comes out waiting for nothing, its deadline and its text untouched;
- on SQLite the revision rebuilds ``tasks`` to put the column before ``deadline_at``, and dropping
  the old table would cascade to its children unless the runner turns foreign keys off around it —
  the tree edge, the stage and the journal entry must still be there, and so must the table's own
  CHECKs and indexes, which a rebuild has to carry over;
- on PostgreSQL batch mode alters in place, and alembic refuses a column placement there — the
  revision asks for one on SQLite only;
- the way down drops the column with the date set in it, and the way up again starts empty.
"""

from __future__ import annotations

import pytest
from alembic import command
from sqlalchemy import inspect, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import create_async_engine

from src.core.config import Config
from src.core.database.migrations import AlembicRunner
from src.core.database.sqlite import WRITE_EXECUTION_OPTIONS, configure_sqlite, foreign_keys_disabled

_BEFORE = "tsm_015_drop_notes"
# The revision under test, not the heads: a later revision may change what this one leaves behind.
_AFTER = "tsm_016_task_not_before"
# Written into the SQL as literals, not bound: a literal is a timestamp to both providers, while a
# bound string is text to PostgreSQL and a cast is a number to SQLite.
_DEADLINE = "2026-09-30 18:00:00"
_NOT_BEFORE = "2026-09-10 00:00:00"
_CHILDREN = ("tasks_link", "tasks_stage", "tasks_journal")
_INDEXES = {
    "ix_tasks_workspace_status",
    "ix_tasks_workspace_group",
    "ix_tasks_workspace_deadline",
}


async def _migrate(engine, runner: AlembicRunner, target: str, *, down: bool = False) -> None:
    """The runner's own way: outside a transaction, foreign keys off for the rebuild."""

    def run(connection):
        connection.execution_options(**WRITE_EXECUTION_OPTIONS)
        with foreign_keys_disabled(connection):
            cfg = runner._build_config(connection)
            (command.downgrade if down else command.upgrade)(cfg, target)

    async with engine.connect() as connection:
        await connection.run_sync(run)


async def _rows(engine, sql: str, **params) -> list:
    async with engine.connect() as connection:
        await connection.execution_options(**WRITE_EXECUTION_OPTIONS)
        async with connection.begin():
            result = await connection.execute(text(sql), params)
            return [tuple(row) for row in result.fetchall()] if result.returns_rows else []


async def _columns(engine) -> list[str]:
    def read(connection):
        return [column["name"] for column in inspect(connection).get_columns("tasks")]

    async with engine.connect() as connection:
        return await connection.run_sync(read)


async def _indexes(engine) -> set[str]:
    def read(connection):
        return {index["name"] for index in inspect(connection).get_indexes("tasks")}

    async with engine.connect() as connection:
        return await connection.run_sync(read)


async def _children(engine) -> list[int]:
    return [(await _rows(engine, f"SELECT count(*) FROM {table}"))[0][0] for table in _CHILDREN]


async def _dates(engine) -> list[tuple[str | None, str | None]]:
    """The two assigned dates as text: the providers hand a timestamp back in different types."""
    rows = await _rows(engine, "SELECT not_before_at, deadline_at FROM tasks")
    return [tuple(None if value is None else str(value)[:19] for value in row) for row in rows]


async def _seed_at_tsm_015(engine) -> None:
    now = "CURRENT_TIMESTAMP"
    await _rows(
        engine,
        "INSERT INTO workspaces (code, title, description, icon, color, sort, created_at, "
        f"updated_at) VALUES ('AAAAAAAAAA', 'W', '', '', '', 500, {now}, {now})",
    )
    await _rows(
        engine,
        "INSERT INTO tasks (code, workspace_code, title, type, plan, deadline_at, created_at, "
        "updated_at) VALUES ('BBBBBBBBBB', 'AAAAAAAAAA', 'T', 'extended', 'план', "
        f"'{_DEADLINE}', {now}, {now})",
    )
    await _rows(
        engine,
        f"INSERT INTO tasks_link (task_code, parent_code, sort, updated_at) "
        f"VALUES ('BBBBBBBBBB', NULL, 500, {now})",
    )
    await _rows(
        engine,
        "INSERT INTO tasks_stage (code, task_code, number, status, title, description, body, "
        f"evidence, created_at, updated_at) VALUES ('CCCCCCCCCC', 'BBBBBBBBBB', 1, 'planned', "
        f"'S', '', 'шаг', '', {now}, {now})",
    )
    await _rows(
        engine,
        "INSERT INTO tasks_journal (code, task_code, type, title, body, resolution, created_at) "
        f"VALUES ('DDDDDDDDDD', 'BBBBBBBBBB', 'fact', 'N', 'запись', '', {now})",
    )


async def _cycle(engine) -> None:
    from src.apps.app.modules import build_modules

    runner = AlembicRunner(modules=build_modules())
    # Every other branch at head, the tasks branch one step back: the database as an
    # installation has it right before this revision lands.
    await _migrate(engine, runner, "heads")
    await _migrate(engine, runner, _BEFORE, down=True)
    assert "not_before_at" not in await _columns(engine)
    await _seed_at_tsm_015(engine)
    children = await _children(engine)
    assert children == [1, 1, 1]

    await _migrate(engine, runner, _AFTER)
    assert "not_before_at" in await _columns(engine)
    assert await _dates(engine) == [(None, _DEADLINE)]
    assert await _rows(engine, "SELECT title, type, plan FROM tasks") == [("T", "extended", "план")]
    assert await _children(engine) == children
    assert _INDEXES <= await _indexes(engine)
    # A rebuilt table that lost its CHECKs would take any status.
    with pytest.raises(IntegrityError):
        await _rows(engine, "UPDATE tasks SET status = 'nowhere'")
    await _rows(engine, f"UPDATE tasks SET not_before_at = '{_NOT_BEFORE}'")
    assert await _dates(engine) == [(_NOT_BEFORE, _DEADLINE)]

    await _migrate(engine, runner, _BEFORE, down=True)
    assert "not_before_at" not in await _columns(engine)
    assert [str(value)[:19] for (value,) in await _rows(engine, "SELECT deadline_at FROM tasks")] == [
        _DEADLINE
    ]
    assert await _children(engine) == children
    assert _INDEXES <= await _indexes(engine)

    await _migrate(engine, runner, _AFTER)
    assert await _dates(engine) == [(None, _DEADLINE)]
    assert await _children(engine) == children


@pytest.mark.db
async def test_sqlite_adds_not_before_and_keeps_the_task_and_its_children(tmp_path):
    config = Config(db_provider="sqlite", db_path=str(tmp_path / "app.sqlite3"))
    engine = create_async_engine(config.database_url, **config.engine_kwargs)
    configure_sqlite(engine, config)
    try:
        await _cycle(engine)
        columns = await _columns(engine)
        # SQLite rebuilds the table and can place a column: the window reads start, then end.
        assert columns[columns.index("not_before_at") + 1] == "deadline_at"
    finally:
        await engine.dispose()


@pytest.mark.heavy
async def test_postgres_adds_not_before_and_keeps_the_task_and_its_children(config: Config):
    engine = create_async_engine(config.database_url)
    try:
        await _cycle(engine)
    finally:
        await engine.dispose()
