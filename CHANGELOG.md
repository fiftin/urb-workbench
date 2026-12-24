# Changelog

English · [Русский](docs/changelog/ru.md)

## [1.2.0] — 2026-12-25

### Added

- A task can wait for a date: the new "Not before" field, next to the deadline in the new task form and on the task page, names the day the work may be taken up from. A task still waiting is marked in the list, and the agent sees the date in `tasks_list` and `task_get` and sets it with `task_create` and `task_update`.

## [1.1.1] — 2026-12-23

### Added

- The agent can split a research into several or merge two: the `move` tool of the research server carries areas, with their searches and sources, and notes into another research in one call.

### Fixed

- A list number in the editor stays on one line: `10.` and longer no longer break digit by digit.

## [1.0.4] — 2026-12-13

### Changed

- The browser tab shows the name of the open record: a task and its note, a handbook and its page, a research with its areas, searches, notes and sources, a research group — "Record name | Uroboros.Workbench". Other pages are named after the page, as before.

## [1.0.3] — 2026-12-01

### Added

#### Integrations

- A new "Integrations" page under "Settings" holds the connections to Tavily, Firecrawl, SimpleWebScraper, OpenRouter and xAI: keys, balance and an access check.
- A service can have several connections, say direct and through a VPN; the first one is the default.
- Keys are stored encrypted with the installation's master key (`SECRETS_KEY`) and never leave the server.

#### Web search

- A new "Web search" section. "Searches" runs a search with Tavily, Firecrawl or Grok (xAI) and fetches the pages found as markdown; "Pages" shows the text and the fetch attempts of every page.
- Pages are fetched by the primary engine, and blocked, unavailable and empty ones by the fallback. The engines and their domain zones are chosen in "Modules" among the connections of "Integrations".
- A failed attempt names its reason and the site's HTTP status. A page that failed for a temporary reason is fetched again on its own: after five minutes, then after a pause twice as long, up to an hour; how many times is "Fetch retries" in "Modules".
- "Fetch again" fetches a page anew, and "Fetch the missing again" on a search fetches all its pages without text.
- `WEB_SEARCH@` and `WEB_PAGE@` codes in a text become pills with a preview.

#### Research

- A new "Research" section: the researches as a table or tiles, with a search in their texts, areas, notes and source material, and "Research groups".
- The pages of a research, an area and a source show the text, the areas, the notes and the sources — with status, relevance, review note and fetched material.
- The agent runs a research through the MCP server `research`: it splits the topic into areas, searches each through "Web search", reviews the sources found and writes the text citing the ones it kept.
- Errors reach the agent with their reason: a failed search does not pass for an empty result, a research in the trash for an empty list, and a field over its limit is not cut short.
- Sources without material can be fetched again — one, or all of a research or an area.
- Deleting moves a research, an area, a search, a note or a group to the trash with everything under it; from "Deleted" they are restored or deleted for good.
- A research can be saved as PDF. Open pages update by themselves while the agent writes.
- `RESEARCH@`, `RESEARCH_AREA@`, `RESEARCH_QUERY@`, `RESEARCH_SOURCE@`, `RESEARCH_NOTE@` and `RESEARCH_GROUP@` codes in a text become pills with a preview.

#### Error repair

- A new "Error repair" page under "Settings" brings the codes in the texts of every section, the trash included, from the old words to the current ones: `NOTE@` becomes `TASK_NOTE@` or `TASK_JOURNAL@`, `CODEX@` becomes `HANDBOOK@`, `AREA@` becomes `RESEARCH_AREA@`, and so on. A 22-character urb-research code is shortened to its first ten. A code the installation does not hold stays as it is.
- The check starts by the button, takes a backup first and walks the texts piece by piece with counters; a repeated check changes nothing it has repaired. A text that would not fit its field after the repair is left as it is and listed on the page.
- "Agent instructions" copies a prompt by which the agent brings its own files — instructions, memory, skills — to the new codes, tool names and wording.

#### Migration

- A new "Migration" page under "Settings" imports a full Uroboros.Research export (`.urbk`): groups, researches, areas, notes, searches and sources, together with the web search pages.
- Before the first write the archive is checked whole and a backup of the installation is taken; a foreign or damaged archive writes nothing.
- Texts land as they are, row codes by their first ten characters; the old words and long codes in the texts are left to "Error repair". What the installation holds stays: a repeated import changes nothing.
- The import goes piece by piece with counters; leaving the page stops it, and starting it again finishes it.

#### Tasks

- A deleted task note can be brought back: "Deleted (N)" in the notes section shows it in its place, and "Restore" returns it with its code, text and files.

### Changed

- The menu is regrouped: "Tasks", "Handbook", "Research", "Web search", then "Application" — "MCP servers", "Settings" and "Version and update". The home page shows a card for every group with links to its pages.
- The codex module is now `handbook`, and its codes are `HANDBOOK@` instead of `CODEX@`. The update moves every handbook, page, mount and file binding into the new tables and drops the old ones. The interface calls the section "Handbook" instead of "Knowledge base".
- The agent's tools are `handbook_index`, `handbook_get`, `handbook_tree`, `handbook_search`, `handbook_add` and `handbook_update`; the `codex_*` tools are no longer accepted. The agent edits the root page of a handbook where its mount allows writing.
- The codes of a task's parts start with the word of the tasks: `TASK_GROUP@`, `TASK_STAGE@`, `TASK_JOURNAL@` and `TASK_NOTE@`; a task stays `TASK@`. The old words — `TASKGROUP@`, `GROUP@`, `STAGE@`, `JOURNAL@`, `NOTE@`, `CODEX@`, `SEARCH@` and `PAGE@` — are no longer read: in a text they are plain text, and the tools answer that no such entity exists.
- Archives of the old formats are not imported: a handbook travels as `.uhdb` instead of `.ucdx`, a task as `.utsk` of version 2. Export them again from an updated installation.
- The research server is reached through the bridge `--mcp-stdio=research`, and the "MCP servers" page suggests `urb-research` for it; the bridge without a code still opens `workbench`. Through the bridge the agent now receives the server's instructions and the application's version.
- Dependencies are updated to their latest versions: fastmcp 4 on the MCP Python SDK 2 (the `2026-07-28` protocol; clients of earlier versions keep working), FastAPI 0.165, SQLAlchemy 2.1, pydantic 2.14 and the rest.
- After the update reconnect the MCP clients: their bridges keep running the old code. Fix the agent instructions that name `codex_*` and the old codes — "Agent instructions" copies the prompt for that.

### Fixed

- `./run.sh stop` stops a `./run.sh dev` session whole — the backend, its `uv` wrapper and Vite.
- Numbers over a thousand in the totals under lists and in counters group their digits the way the interface language does: `1–100 of 58,348`, `2,614`.
- A task, its note and a handbook page open from the lists under the address a pill leads to — with `@` in the code, not `%40`.
- "Check" on the "Version and update" page reaches an origin recorded under a `~/.ssh/config` alias: the HTTPS retry asks the host behind the alias. It used to answer "Could not ask the remote".

## [0.10.16] — 2026-10-28

### Added

#### PDF

- A task note and a knowledge base record — a note or the knowledge base itself — can be saved as PDF: "Export to PDF" in the "⋯" menu at the top of the page opens the print dialog, choose "Save as PDF".
- The sheet reads as a document, not as a page of the app: the title, the description under it and a line with the code, the path and the date of the last change, then the text. Pictures, galleries, diagrams, tables and code come out as on screen, without buttons and hints; long code lines and wide tables wrap instead of being cut off. Pages are numbered at the foot; the browser's date and address do not appear in the margins.
- The sheet is white under the dark theme too, and diagrams take the app's own colours on it whatever palette is chosen. The chosen theme and palette stay as they are.
- What was typed a moment ago is saved before printing.

## [0.10.15] — 2026-10-26

### Added

#### Moving tasks and knowledge bases

- A task can be exported to `.utsk` from its row menu (right click or "⋯") and from the "⋯" menu of its page. The archive holds the task, its subtasks, stages, journal, notes and files. The group and deleted items stay behind.
- A knowledge base can be exported whole to `.ucdx`: rules, every record including the bin, files. "Export" is in the row menu of "Available" and in the materials tree.
- Import is in the new "⋯" menu at the top of each section: drop the file into the window or pick it with a click. A task goes into the group you choose; a knowledge base can be mounted into the workspace at once.
- Codes are kept. For each taken code you choose "Update" or "Replace". A replacement comes in as a copy with a new code, and references in texts follow it. Both sides' change dates are shown alongside.
- A task of another workspace, a note of another task, a record of another knowledge base and a file with other content can only be replaced. "Update" never deletes what exists only here.
- A file with the same content is not a conflict: the one here is used.
- A taken knowledge base path gets a suffix: `-2`, `-3`…
- A damaged archive is refused before anything is written.

#### Storage

- An imported file keeps its `FILE@` code.
- The new `core_transfer` module holds what both transfers share.

## [0.10.13] — 2026-10-26

### Added

#### Files

- Files can now be attached to a task, a stage, a task note and a knowledge base note: screenshots, exports, diagrams, documents.
- A task's page and a knowledge base note have a new "Files" section. It shows everything attached — by people and by the agent alike.
- Files are uploaded with the "Upload files" button — several at once — or dragged from a folder on your computer straight onto the section.
- Uploads go in a queue: files are sent one at a time, each with a card showing its progress. If the server refuses one, the reason stays on its card until you dismiss it.
- A folder, or a file over the storage limit, is never sent: the app says why at once.
- You set the order of the files: drag a card by its handle. A file the agent attaches goes to the end of the list.
- A card's menu has "Open in a new tab", "Download" and "Delete". Deleting takes the file out of this place only: if the same file is attached elsewhere, it stays there.
- A task also shows the files of its notes and stages — the "Notes (N)" and "Stages (N)" switches bring them in. The task's own files are always shown.
- A file can be pasted or dropped straight into a text field. It is attached to the field's owner, and its code goes into the text: `IMAGE@` for a picture, `FILE@` for anything else.
- The same without dragging: "Picture or file…" in the "/" menu.
- Where a file from a field goes: from the task's fields and a journal entry — to the task, from a stage's field — to the stage, from a note's field — to the note.

#### Editor

- An `IMAGE@` code in a text shows as the picture itself — both when reading and when editing.
- Auto galleries: pictures written one after another in a paragraph form a gallery. Rows line up to one height and fill the width, and every picture keeps its proportions. On a narrow screen the gallery steps down to two and then one picture per row.
- A gallery ends at a blank line: put a paragraph break between pictures and a new one begins.
- A picture can be dragged to another place in its gallery, into another gallery or into a line of text. Alt+←/→ moves the selected picture along its gallery.
- A right click on a picture opens its menu: copy the code, copy the picture itself, open, download, remove from the text or delete the file.
- The button in a picture's corner copies its code in one click.
- A `FILE@` code shows as a link pill: a click opens the file in a new tab.
- The card that pops up over a file's pill has "Open" and "Download".
- A picture opens full screen, and the gallery pages: with the arrows, with ←/→ and A/D, and with a swipe on a phone.
- Under the picture in the viewer are its title and description. On the page of the file's owner they can be edited right there.
- A diagram has a right-click menu: "Edit" and "Delete".

#### Agent (MCP)

- The `attach_file` tool attaches a file to a task, a stage, a task note or a knowledge base note and returns the code to put into a text.
- The agent names the file by a path on the server or by the code of a file already stored. When the server cannot see the file, the agent gets a one-time address and uploads the file with `curl`.
- The `file_get` tool tells what a file is and where to get it. The `workbench://file/{code}` resource shows the file to the model itself.
- `task_get` and `codex_get` return the owner's files.
- `delete` and `interface_open` take a `FILE@` code.

#### Storage

- Files are kept by three new modules: `core_storage`, `core_storage_upload` and `core_storage_view`.
- The same content is stored once, however many times it is attached.
- A file attached nowhere any more is removed from disk after 48 hours.
- A file can be uploaded only from the app's own page or to a one-time address.
- SVG and HTML open in a sandbox: a script inside such a file gets none of the app's rights.

### Interface

- "Settings → Modules" is back in the menu. The modules' names and descriptions there are translated.
- It holds the storage and upload settings: how many hours before a file is removed, the size limit (128 MB by default), how long a one-time upload address stays open, and whether files are read by a path on the server.
- The ENV page has a new "File storage folder" field.
- While you drag files over the window, the places that take them get a dashed outline. The place under the pointer lights up and shows the size limit.
- A new file lights up in the list for 700 ms — wherever it came from: the section, a text or the agent.
- File cards are coloured by format: spreadsheet and CSV — green, document — blue, PDF — red, slides — orange, archive — yellow, picture — sky blue, video — violet, audio — rose, calendar — teal. Text, code and unknown formats are grey.
- A picture's card shows its thumbnail, any other card the glyph of its type.
- A file's pill in a text is green, to stand apart from the pills of tasks and notes. Its glyph shows the type: PDF, document, spreadsheet, slides, archive, audio, video, code.
- The code card no longer repeats the code as a line: the pill under it shows it.
- The code card has a copy button that names the type: "Task code", "Stage code", "File code".
- The code card's "Open in new tab" button is shorter now — "New tab".
- Diagram: a softer background, a fainter hint under it in the editor, a new icon on the zoom reset button.
- There is no longer an empty line under the last block that could not be deleted.
- To keep writing after the last block, press Enter, the down arrow or Ctrl+Enter — or click below the text. The design system stand "Document edges: empty lines" shows how this works for each block.
- On a phone the picture viewer takes the whole screen, and the arrows move to the bottom corners, clear of the picture.

### Changed

- The app starts the background worker by default (`MCP_STDIO_START_WORKER=true`).
- When a task, a stage, a note or a workspace is deleted for good, its files are released. After a soft delete the files stay for the restore.
- A task opened by a link from another workspace reads its codes in its own workspace. Before, every pill in it showed as foreign.

### Fixed

- Tooltips, dialogs, menus and editor toolbars close with their page and no longer stay on top of the next one.
- The arrow keys in a table no longer put the caret between cells.
- Pasting after a code at the end of a paragraph: text that starts with a blank line goes into a new paragraph. Before, it stuck to the code — `TASK@1a2b3c4d5eText`.
- A code followed directly by a letter or a digit gets a space on save. Glued, it stopped reading as a code.
- Bold and italic around a code stay one run. Before, every save split `**bold CODE text**` into `**bold** CODE **text**`.
- A file dropped outside an upload place no longer makes the browser open it instead of the app.
- A `file:///…` path from a drag is no longer typed into the text.
