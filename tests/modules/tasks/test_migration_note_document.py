"""Migrations ``tsm_012``–``tsm_015``: the documents of ``notes`` move into ``tasks_note``.

What can go quietly wrong is the data: a document left behind, a deleted note coming back alive, a
file losing the note it was attached at, a cascade lost with a rebuilt table. So the old schema is
seeded the way live bases look — documents of tasks and documents no task holds, live and deleted,
a text at full width, a file in a note — and every row is compared after the move, after the move
back and after the move again. A document no task holds does not move, and the move back does not
bring it back. Both providers: PostgreSQL enforces ``VARCHAR(n)``, SQLite rebuilds the tables.
"""

from __future__ import annotations

import pytest
from alembic import command
from sqlalchemy import inspect, text
from sqlalchemy.ext.asyncio import create_async_engine

from src.core.config import Config
from src.core.database.migrations import AlembicRunner
from src.core.database.sqlite import WRITE_EXECUTION_OPTIONS, configure_sqlite, foreign_keys_disabled

_OLD_SCHEMA = "tsm_011_file"
_LAST = "tsm_015_drop_notes"
_FULL_BODY = "ж" * 65536

_WORKSPACE = "AAAAAAAAAA"
_TASK = "BBBBBBBBBB"
_OTHER_TASK = "CCCCCCCCCC"
_STAGE = "EEEEEEEEEE"

# code, title, description, body, created_at, updated_at, deleted_at — as the documents stood.
_DOCUMENTS = [
    ("D000000001", "Схема", "когда читать", _FULL_BODY, "2026-10-09 10:00:00", "2026-11-01 12:00:00", None),
    ("D000000002", "Удалённая", "", "x", "2026-10-10 10:00:00", "2026-10-11 10:00:00", "2026-10-12 10:00:00"),
    ("D000000003", "Чужая задача", "", "текст", "2026-10-11 10:00:00", "2026-10-11 10:00:00", None),
    ("D000000004", "Без задачи", "", "висит", "2026-10-12 10:00:00", "2026-10-12 10:00:00", None),
    ("D000000005", "Без задачи, удалена", "", "", "2026-10-13 10:00:00", "2026-10-13 10:00:00", "2026-10-14 10:00:00"),
]
# note, task, sort, created_at of the link — the first one linked later than its document was written.
_LINKS = [
    ("D000000001", _TASK, 600, "2026-10-20 10:00:00"),
    ("D000000002", _TASK, 500, "2026-10-10 10:00:00"),
    ("D000000003", _OTHER_TASK, 500, "2026-10-11 10:00:00"),
]
# file, task, note, stage
_FILES = [
    ("F000000001", _TASK, "D000000001", None),
    ("F000000002", _TASK, None, _STAGE),
    ("F000000003", _OTHER_TASK, None, None),
]

_SQLITE_COLUMNS = ["code", "task_code", "title", "description", "body", "sort", "created_at", "updated_at", "deleted_at"]
# PostgreSQL alters in place, and new columns go to the end.
_POSTGRES_COLUMNS = ["code", "task_code", "sort", "created_at", "title", "description", "body", "updated_at", "deleted_at"]


async def _migrate(engine, runner: AlembicRunner, target: str, *, down: bool = False) -> None:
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


async def _inspect(engine, read):
    async with engine.connect() as connection:
        return await connection.run_sync(lambda sync_connection: read(inspect(sync_connection)))


def _moment(value: str | None) -> str:
    # A literal, not a parameter: asyncpg wants a datetime for a timestamp, SQLite keeps the text.
    return "NULL" if value is None else f"'{value}'"


def _foreign_keys(inspector, table: str) -> list[tuple]:
    return sorted(
        (fk["name"], tuple(fk["constrained_columns"]), fk["referred_table"], tuple(fk["referred_columns"]),
         (fk.get("options") or {}).get("ondelete"))
        for fk in inspector.get_foreign_keys(table)
    )


async def _seed_old_schema(engine) -> None:
    await _rows(
        engine,
        "INSERT INTO workspaces (code, title, description, icon, color, sort, created_at, updated_at) "
        f"VALUES ('{_WORKSPACE}', 'W', '', '', '', 500, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
    )
    for task in (_TASK, _OTHER_TASK):
        await _rows(
            engine,
            "INSERT INTO tasks (code, workspace_code, title, type, created_at, updated_at) "
            f"VALUES ('{task}', '{_WORKSPACE}', 'T', 'extended', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
        )
    await _rows(
        engine,
        "INSERT INTO tasks_stage (code, task_code, number, title, created_at, updated_at) "
        f"VALUES ('{_STAGE}', '{_TASK}', 1, 'S', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
    )
    for code, title, description, body, created_at, updated_at, deleted_at in _DOCUMENTS:
        await _rows(
            engine,
            "INSERT INTO notes (code, title, description, body, created_at, updated_at, deleted_at) "
            f"VALUES (:code, :title, :description, :body, {_moment(created_at)}, {_moment(updated_at)}, "
            f"{_moment(deleted_at)})",
            code=code, title=title, description=description, body=body,
        )
    for note, task, sort, created_at in _LINKS:
        await _rows(
            engine,
            "INSERT INTO tasks_note (note_code, task_code, sort, created_at) "
            f"VALUES (:note, :task, :sort, {_moment(created_at)})",
            note=note, task=task, sort=sort,
        )
    for file_code, task, note, stage in _FILES:
        await _rows(
            engine,
            "INSERT INTO core_storage_file (code, store, sha256, type, size, mime, extension, created_at) "
            f"VALUES ('{file_code}', 'public', '{file_code * 6}{file_code[:4]}', 'text', 1, 'text/plain', "
            "'.txt', CURRENT_TIMESTAMP)",
        )
        await _rows(
            engine,
            "INSERT INTO tasks_file (task_code, file_code, note_code, stage_code, created_at, updated_at) "
            "VALUES (:task, :file, :note, :stage, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
            task=task, file=file_code, note=note, stage=stage,
        )


def _moved_notes() -> list[tuple]:
    """What ``tasks_note`` holds after the move: the link's task and position, the document's rest.
    The documents no task holds are not among them."""
    links = {note: (task, sort) for note, task, sort, _created_at in _LINKS}
    return [
        (code, *links[code], title, description, len(body), created_at, updated_at, deleted_at)
        for code, title, description, body, created_at, updated_at, deleted_at in _DOCUMENTS
        if code in links
    ]


async def _notes_after_the_move(engine) -> list[tuple]:
    return await _rows(
        engine,
        "SELECT code, task_code, sort, title, description, length(body), CAST(created_at AS TEXT), "
        "CAST(updated_at AS TEXT), CAST(deleted_at AS TEXT) FROM tasks_note ORDER BY code",
    )


async def _documents_of_the_old_schema(engine) -> list[tuple]:
    return await _rows(
        engine,
        "SELECT code, title, description, length(body), CAST(created_at AS TEXT), CAST(updated_at AS TEXT), "
        "CAST(deleted_at AS TEXT) FROM notes ORDER BY code",
    )


async def _files(engine) -> list[tuple]:
    return await _rows(engine, "SELECT file_code, task_code, note_code, stage_code FROM tasks_file ORDER BY file_code")


async def _heads(engine) -> set[str]:
    return {row[0] for row in await _rows(engine, "SELECT version_num FROM alembic_version")}


async def _assert_moved(engine) -> None:
    dialect = engine.dialect.name

    def read(inspector):
        return {
            "tables": set(inspector.get_table_names()),
            "columns": [column["name"] for column in inspector.get_columns("tasks_note")],
            "nullable": {column["name"]: column["nullable"] for column in inspector.get_columns("tasks_note")},
            "pk": inspector.get_pk_constraint("tasks_note")["constrained_columns"],
            "note_foreign_keys": _foreign_keys(inspector, "tasks_note"),
            "note_indexes": sorted(
                (index["name"], tuple(index["column_names"])) for index in inspector.get_indexes("tasks_note")
            ),
            "file_foreign_keys": _foreign_keys(inspector, "tasks_file"),
        }

    shape = await _inspect(engine, read)
    assert "notes" not in shape["tables"]
    assert shape["columns"] == (_SQLITE_COLUMNS if dialect == "sqlite" else _POSTGRES_COLUMNS)
    assert shape["pk"] == ["code"]
    assert {name for name, nullable in shape["nullable"].items() if nullable} == {"deleted_at"}
    assert shape["note_foreign_keys"] == [("fk_tasks_note_task_code", ("task_code",), "tasks", ("code",), "CASCADE")]
    assert shape["note_indexes"] == [("ix_tasks_note_task_sort", ("task_code", "sort"))]
    assert ("fk_tasks_file_note_code", ("note_code",), "tasks_note", ("code",), "CASCADE") in shape["file_foreign_keys"]
    assert await _heads(engine) >= {_LAST}
    assert not await _heads(engine) & {"ntm_002_notes_list_index", _OLD_SCHEMA}


async def _assert_old_schema(engine) -> None:
    def read(inspector):
        return {
            "tables": set(inspector.get_table_names()),
            "note_foreign_keys": _foreign_keys(inspector, "tasks_note"),
            "file_foreign_keys": _foreign_keys(inspector, "tasks_file"),
            "notes_indexes": [index["name"] for index in inspector.get_indexes("notes")],
        }

    shape = await _inspect(engine, read)
    assert "notes" in shape["tables"]
    assert shape["notes_indexes"] == ["ix_notes_deleted_updated"]
    assert shape["note_foreign_keys"] == [
        ("fk_tasks_note_note_code", ("note_code",), "notes", ("code",), "CASCADE"),
        ("fk_tasks_note_task_code", ("task_code",), "tasks", ("code",), "CASCADE"),
    ]
    assert ("fk_tasks_file_note_code", ("note_code",), "notes", ("code",), "CASCADE") in shape["file_foreign_keys"]
    assert await _heads(engine) >= {_OLD_SCHEMA, "ntm_002_notes_list_index"}


async def _cycle(engine) -> None:
    from src.apps.app.modules import build_modules

    runner = AlembicRunner(modules=build_modules())
    # Every other branch at head, the tasks branch at the last revision under test — not at its
    # own head: later revisions move that on.
    await _migrate(engine, runner, "heads")
    await _migrate(engine, runner, _LAST, down=True)
    await _assert_moved(engine)

    await _migrate(engine, runner, _OLD_SCHEMA, down=True)
    await _assert_old_schema(engine)
    await _seed_old_schema(engine)
    files = await _files(engine)

    await _migrate(engine, runner, _LAST)
    await _assert_moved(engine)
    assert await _notes_after_the_move(engine) == _moved_notes()
    assert await _rows(engine, "SELECT body FROM tasks_note WHERE code = 'D000000001'") == [(_FULL_BODY,)]
    assert await _files(engine) == files

    # Back: the document of every task note is in notes again with its own fields, the links return;
    # the documents no task held went with notes and stay gone.
    await _migrate(engine, runner, _OLD_SCHEMA, down=True)
    await _assert_old_schema(engine)
    assert await _documents_of_the_old_schema(engine) == [
        (code, title, description, length, created_at, updated_at, deleted_at)
        for code, _task, _sort, title, description, length, created_at, updated_at, deleted_at in _moved_notes()
    ]
    assert await _rows(engine, "SELECT note_code, task_code, sort FROM tasks_note ORDER BY note_code") == [
        (note, task, sort) for note, task, sort, _created_at in _LINKS
    ]
    assert await _files(engine) == files

    # And over again: nothing doubled, nothing lost.
    await _migrate(engine, runner, _LAST)
    assert await _notes_after_the_move(engine) == _moved_notes()
    assert await _files(engine) == files

    # The cascades of the rebuilt tables: a note takes the files attached at it, a task its notes.
    await _rows(engine, "DELETE FROM tasks_note WHERE code = 'D000000001'")
    assert [row[0] for row in await _files(engine)] == ["F000000002", "F000000003"]
    await _rows(engine, f"DELETE FROM tasks WHERE code = '{_OTHER_TASK}'")
    assert await _rows(engine, "SELECT code FROM tasks_note ORDER BY code") == [("D000000002",)]
    assert [row[0] for row in await _files(engine)] == ["F000000002"]


@pytest.mark.db
async def test_sqlite_moves_the_documents_into_tasks_note_and_back(tmp_path):
    config = Config(db_provider="sqlite", db_path=str(tmp_path / "app.sqlite3"))
    engine = create_async_engine(config.database_url, **config.engine_kwargs)
    configure_sqlite(engine, config)
    try:
        await _cycle(engine)
    finally:
        await engine.dispose()


@pytest.mark.heavy
async def test_postgres_moves_the_documents_into_tasks_note_and_back(config: Config):
    engine = create_async_engine(config.database_url)
    try:
        await _cycle(engine)
    finally:
        await engine.dispose()
