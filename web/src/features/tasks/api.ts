/**
 * API client of the tasks module (backend: /internal/workbench).
 *
 * The prefix is `/workbench`, not `/tasks`: the `/internal/tasks` root is taken by the scheduler
 * (`core_monitoring` is mounted without a prefix and holds `/tasks` and `/tasks/{module}/{code}`
 * there). While our module sat on `/tasks`, a task request — `/internal/tasks/tasks/{code}` — went
 * into its route and returned `{"error": "task not registered"}`: the detail page did not work at
 * all.
 *
 * Four surfaces: groups (topics inside a workspace), tasks, plan stages and the work journal. The
 * workspace itself lives in its own module (`features/workspace/api.ts`) — only its code goes into
 * requests from here. Group and task lists always ask about a SPECIFIC workspace: the module does
 * not read across workspaces, and `workspace` is mandatory for them.
 *
 * Codes arrive prefixed (TASK_GROUP@…, TASK@…, TASK_STAGE@…, TASK_JOURNAL@…, WORKSPACE@…) and go back the same way:
 * the backend strips the prefix itself, and in a URL segment the code is encoded with
 * `encodeURIComponent` — "@" is allowed in a path, but encoding is safer for any future forms.
 *
 * Dates are in SQL format (dto.py::DatetimeUTCStr), formatted by shared/utils/date.
 */

import { internalApi, internalUpload, internalUrl, type RequestOptions } from '@/api/client/internal'
import { uploadFile, type UploadOptions } from '@/api/upload'
import type { TransferChoice, TransferPlanBase, TransferRecoded, TransferUpload } from '@/components/transfer/types'

const BASE = '/workbench'

const seg = (code: string) => encodeURIComponent(code)

// ── Groups ────────────────────────────────────────────────────────────────────

/**
 * A group is a long-lived topic inside a workspace (billing, interface, infrastructure). The task
 * list draws section headings from them, and they are created and edited on their own page — the
 * same set of endpoints as for a workspace, with one exception: a group's workspace is set at
 * creation and cannot be changed by an edit, otherwise moving a group would drag all its tasks
 * along.
 */
export interface GroupRow {
  code: string
  workspace_code: string
  title: string
  description: string
  /** A name from the `shared/colors.ts` registry; empty — no color chosen. */
  color: string
  /** A name from the `shared/icons.ts` registry; empty — no icon chosen. */
  icon: string
  /** Higher `sort` — higher in the list. */
  sort: number
  created_at: string
  updated_at: string
  deleted_at: string | null
}

/** A group list row: the card plus how many live tasks are inside. */
export interface GroupListRow extends GroupRow {
  task_count: number
}

export interface GroupBody {
  title: string
  description: string
  color: string
  icon: string
  /** Position among siblings: higher `sort` — higher up. */
  sort: number
}

export interface ListGroupsParams {
  /** Workspace code — mandatory: a group does not exist outside a workspace. */
  workspace: string
  include_deleted?: boolean
}

export async function listGroups(
  params: ListGroupsParams,
  opts?: RequestOptions,
): Promise<GroupListRow[]> {
  return internalApi.get<GroupListRow[]>(`${BASE}/groups`, { ...opts, query: { ...params } })
}

export async function getGroup(code: string, opts?: RequestOptions): Promise<GroupRow> {
  return internalApi.get<GroupRow>(`${BASE}/groups/${seg(code)}`, opts)
}

/** The workspace goes as a query parameter, not in the body: an update does not accept it at all. */
export async function createGroup(
  workspace: string,
  body: GroupBody,
  opts?: RequestOptions,
): Promise<GroupRow> {
  return internalApi.post<GroupRow>(`${BASE}/groups`, body, { ...opts, query: { workspace } })
}

export async function updateGroup(
  code: string,
  body: GroupBody,
  opts?: RequestOptions,
): Promise<GroupRow> {
  return internalApi.put<GroupRow>(`${BASE}/groups/${seg(code)}`, body, opts)
}

/**
 * Dragging a group card: the neighbour it landed relative to.
 *
 * Exactly one of the two reference points — the backend accepts neither both at once nor none:
 * "move it somewhere" is not a position. There is no number here on purpose; the person does not
 * see `sort` on screen.
 */
export async function reorderGroup(
  code: string,
  body: { after_code?: string | null; before_code?: string | null },
  opts?: RequestOptions,
): Promise<GroupRow> {
  return internalApi.post<GroupRow>(`${BASE}/groups/${seg(code)}/reorder`, body, opts)
}

/** What becomes of a group's tasks when it is deleted — mirrors `constants.GROUP_TASK_DISPOSALS`. */
export type GroupTaskDisposal = 'ungroup' | 'move' | 'delete'

/**
 * Soft delete together with the fate of the group's tasks, in one transaction on the backend.
 * `tasks` is required while the group holds live tasks (409 `tasks.group.has_tasks` without it);
 * `target` is the group to move them to. `restoreGroup` later brings back the group alone.
 */
export async function deleteGroup(
  code: string,
  fate: { tasks?: GroupTaskDisposal; target?: string } = {},
  opts?: RequestOptions,
): Promise<void> {
  await internalApi.del<void>(`${BASE}/groups/${seg(code)}`, undefined, {
    ...opts,
    query: { ...opts?.query, ...fate },
  })
}

export async function restoreGroup(code: string, opts?: RequestOptions): Promise<GroupRow> {
  return internalApi.post<GroupRow>(`${BASE}/groups/${seg(code)}/restore`, undefined, opts)
}

/** Physical deletion of a group: its tasks survive and move to the "No group" section. */
export async function purgeGroup(code: string, opts?: RequestOptions): Promise<void> {
  await internalApi.del<void>(`${BASE}/groups/${seg(code)}/purge`, undefined, opts)
}

// ── Tasks ─────────────────────────────────────────────────────────────────────

/** The task's own fields — everything in its row except the brief and the plan. */
export interface TaskRow {
  code: string
  workspace_code: string
  /** Group (`TASK_GROUP@…`) or `null` — the task is outside groups, its place is the "No group" section. */
  group_code: string | null
  /** `simple` | `standard` | `extended` — depth of tracking, see `labels.ts`. */
  type: string
  status: string
  priority: string
  title: string
  /** Goal: what becomes true once the work is done. */
  description: string
  /** `human` | `agent` — who created the row. */
  created_by: string
  /** The task is not to be taken up before this moment; `null` — it can start any time. */
  not_before_at: string | null
  /** Deadline — when the work is due. */
  deadline_at: string | null
  started_at: string | null
  completed_at: string | null
  canceled_at: string | null
  created_at: string
  updated_at: string
  /** Not null — the task is in the trash: editing is unavailable, restore and purge are. */
  deleted_at: string | null
}

/** A list row: the task card plus its place in the tree. */
export interface TaskListRow extends TaskRow {
  /** Parent (`TASK@…`) or `null` — a workspace root. */
  parent_code: string | null
  /** Position among siblings: higher `sort` — higher up. */
  sort: number
  /** The task has tasks under it — the list draws a mark from this rather than expanding the branch. */
  has_children: boolean
}

/** A plan stage: a step of work with its own state and evidence of completion. */
export interface StageRow {
  code: string
  task_code: string
  /** The number grows downward: the first stage is one. */
  number: number
  status: string
  title: string
  description: string
  body: string
  /** A pointer to the evidence: a command and its result, a path, a diff. Without it the stage cannot close. */
  evidence: string
  started_at: string | null
  finished_at: string | null
  created_at: string
  updated_at: string
}

export interface StageBody {
  title: string
  description: string
  body: string
  evidence: string
  /** Omitted — the stage becomes the next in sequence. */
  number?: number | null
}

/**
 * A journal entry: the subject (`title` + `body`) and a resolution. Empty `resolution` — the
 * entry is open.
 *
 * `type`: `decision` (a choice made along the way), `remark` (the task author's remark), `finding`
 * (something found outside the task), `fact` (something to remember). A fact is closed when
 * written.
 */
export interface JournalRow {
  code: string
  task_code: string
  stage_code: string | null
  type: string
  title: string
  body: string
  resolution: string
  created_at: string
}

export interface JournalBody {
  type: string
  title: string
  body: string
  resolution?: string
  stage_code?: string | null
}

/**
 * The whole task. Group and parent arrive as rows, not bare codes: the page shows them by name,
 * and there is no point fetching the names with two extra requests on every open. Stages and the
 * journal come along too — the task detail is the work screen.
 */
export interface TaskDetail extends TaskListRow {
  /** Details and starting requirements; markdown. */
  context: string
  /** What is allowed and what is not; a markdown list. */
  constraints: string
  /** Requirements for the delivery format and for stages; a markdown list. */
  criteria: string
  /** The agent's plan, written before the code changes; markdown. */
  plan: string
  /** The agent's diary along the way, appended to; markdown. */
  progress: string
  /** What was done, written at hand-over; markdown. */
  result: string
  group: GroupRow | null
  parent: TaskListRow | null
  children: TaskListRow[]
  stages: StageRow[]
  journal: JournalRow[]
  /** The task's notes top to bottom, without their text — the cards under the plan. */
  notes: TaskNoteRow[]
  /** The task's notes in the bin, in the same order — shown on request, restored from there. */
  deleted_notes: TaskNoteRow[]
}

/** A task note in the task's list: what it is, never its text. */
export interface TaskNoteRow {
  code: string
  title: string
  description: string
  /** Its place among the task's notes, higher — higher up; a restore brings it back here. */
  sort: number
  created_at: string
  updated_at: string
  /** Not null — the note is in the bin. */
  deleted_at: string | null
}

/** A task note whole — its page. */
export interface TaskNoteDetail extends TaskNoteRow {
  task_code: string
  body: string
}

/** The fields the note page changed; a field left out keeps its value. */
export interface TaskNotePatch {
  title?: string
  description?: string
  body?: string
}

export interface TaskCreateBody {
  workspace: string
  title: string
  description?: string
  context?: string
  constraints?: string
  criteria?: string
  plan?: string
  progress?: string
  result?: string
  type?: string
  status?: string
  priority?: string
  group_code?: string | null
  parent_code?: string | null
  not_before_at?: string | null
  deadline_at?: string | null
}

/**
 * An update is a full replacement of the card: the backend erases any field not sent. So the form
 * always sends all fields, not only the changed ones, otherwise there would be no way to clear a
 * group or a date.
 *
 * Status is absent on purpose: it is changed by `setTaskStatus` — only that path stamps the start,
 * completion and cancel timestamps.
 */
export interface TaskUpdateBody {
  title: string
  description: string
  context: string
  constraints: string
  criteria: string
  plan: string
  progress: string
  result: string
  type: string
  priority: string
  group_code: string | null
  not_before_at: string | null
  deadline_at: string | null
}

export interface ListTasksParams {
  workspace: string
  include_deleted?: boolean
  status?: string
  /** Group code; empty string — only tasks outside groups (the "No group" section). */
  group?: string
}

export async function listTasks(
  params: ListTasksParams,
  opts?: RequestOptions,
): Promise<TaskListRow[]> {
  return internalApi.get<TaskListRow[]>(`${BASE}/tasks`, { ...opts, query: { ...params } })
}

/**
 * Deep search scopes: what, besides title and goal, goes into the haystack.
 *
 * None is on by default — neither here nor on the backend: a search that quietly digs into
 * eight-kilobyte bodies returns matches that do not tell whether it is the right task.
 */
export interface SearchTasksParams {
  workspace: string
  query: string
  /** The brief: context, constraints, criteria. */
  in_brief?: boolean
  /** The task plan and its stage bodies. */
  in_plan?: boolean
  /** Journal entries. */
  in_journal?: boolean
}

/**
 * Codes of tasks whose BODIES matched the query — the second half of the list search.
 *
 * Title and goal are in every row, and the list searches them itself — instantly and without a
 * network round trip. This endpoint is only for what the row lacks, hence the answer is just codes:
 * the caller already has the cards and intersects them with its list.
 */
export async function searchTasks(
  params: SearchTasksParams,
  opts?: RequestOptions,
): Promise<string[]> {
  return internalApi.get<string[]>(`${BASE}/tasks/search`, { ...opts, query: { ...params } })
}

export async function getTask(code: string, opts?: RequestOptions): Promise<TaskDetail> {
  return internalApi.get<TaskDetail>(`${BASE}/tasks/${seg(code)}`, opts)
}

export async function createTask(
  body: TaskCreateBody,
  opts?: RequestOptions,
): Promise<TaskDetail> {
  return internalApi.post<TaskDetail>(`${BASE}/tasks`, body, opts)
}

export async function updateTask(
  code: string,
  body: TaskUpdateBody,
  opts?: RequestOptions,
): Promise<TaskDetail> {
  return internalApi.put<TaskDetail>(`${BASE}/tasks/${seg(code)}`, body, opts)
}

/**
 * Partial update: only the named fields are sent, the rest stay untouched on the backend. This way
 * the task page, saving one field, does not roll back what the agent wrote meanwhile. `null` for
 * the group and the two dates clears them.
 */
export async function patchTask(
  code: string,
  body: Partial<TaskUpdateBody>,
  opts?: RequestOptions,
): Promise<TaskDetail> {
  return internalApi.patch<TaskDetail>(`${BASE}/tasks/${seg(code)}`, body, opts)
}

/** Status change has its own endpoint: together with the status the backend stamps the phase. */
export async function setTaskStatus(
  code: string,
  status: string,
  opts?: RequestOptions,
): Promise<TaskDetail> {
  return internalApi.post<TaskDetail>(`${BASE}/tasks/${seg(code)}/status`, { status }, opts)
}

/** Moving a branch: the new parent (`null` — root) and the position among siblings. */
export async function moveTask(
  code: string,
  body: { parent_code: string | null; sort?: number | null },
  opts?: RequestOptions,
): Promise<TaskDetail> {
  return internalApi.post<TaskDetail>(`${BASE}/tasks/${seg(code)}/move`, body, opts)
}

/**
 * Dragging a list row: which task it landed after and, if it was dragged into another card, which
 * group it is in now.
 *
 * The position is named by a NEIGHBOUR, not a number: the on-screen list has its own filters and
 * pages, and a row's number there does not match its number among siblings in the database.
 * `after_code: null` — to the start of the row.
 *
 * `group_code` key absent — the group is untouched, `null` — it is cleared: reordering within its
 * own card must know nothing about groups, while a move into "No group" must be able to clear it.
 *
 * `parent_code` works the same way: key absent — the parent is untouched, `null` — detach. This
 * expresses the list's second gesture: a subtask was pulled out of a branch and became a regular
 * task.
 */
export async function reorderTask(
  code: string,
  body: {
    after_code: string | null
    group_code?: string | null
    parent_code?: string | null
  },
  opts?: RequestOptions,
): Promise<TaskDetail> {
  return internalApi.post<TaskDetail>(`${BASE}/tasks/${seg(code)}/reorder`, body, opts)
}

/** Soft delete — together with the whole branch under the task; `restoreTask` brings it back. */
export async function deleteTask(code: string, opts?: RequestOptions): Promise<void> {
  await internalApi.del<void>(`${BASE}/tasks/${seg(code)}`, undefined, opts)
}

export async function restoreTask(code: string, opts?: RequestOptions): Promise<TaskDetail> {
  return internalApi.post<TaskDetail>(`${BASE}/tasks/${seg(code)}/restore`, undefined, opts)
}

/** Physical deletion of a task with its branch: there will be nothing to restore. */
export async function purgeTask(code: string, opts?: RequestOptions): Promise<void> {
  await internalApi.del<void>(`${BASE}/tasks/${seg(code)}/purge`, undefined, opts)
}

// ── Plan stages ───────────────────────────────────────────────────────────────

export async function listStages(
  taskCode: string,
  opts?: RequestOptions,
): Promise<StageRow[]> {
  return internalApi.get<StageRow[]>(`${BASE}/tasks/${seg(taskCode)}/stages`, opts)
}

export async function createStage(
  taskCode: string,
  body: Omit<StageBody, 'evidence'> & { evidence?: string },
  opts?: RequestOptions,
): Promise<StageRow> {
  return internalApi.post<StageRow>(`${BASE}/tasks/${seg(taskCode)}/stages`, body, opts)
}

export async function updateStage(
  code: string,
  body: StageBody,
  opts?: RequestOptions,
): Promise<StageRow> {
  return internalApi.put<StageRow>(`${BASE}/stages/${seg(code)}`, body, opts)
}

/** Closing a stage: the backend rejects `done` with empty `evidence` — that is the gate. */
export async function setStageStatus(
  code: string,
  status: string,
  opts?: RequestOptions,
): Promise<StageRow> {
  return internalApi.post<StageRow>(`${BASE}/stages/${seg(code)}/status`, { status }, opts)
}

export async function deleteStage(code: string, opts?: RequestOptions): Promise<void> {
  await internalApi.del<void>(`${BASE}/stages/${seg(code)}`, undefined, opts)
}

// ── Journal ───────────────────────────────────────────────────────────────────

export interface ListJournalParams {
  type?: string
  open_only?: boolean
}

export async function listJournal(
  taskCode: string,
  params?: ListJournalParams,
  opts?: RequestOptions,
): Promise<JournalRow[]> {
  return internalApi.get<JournalRow[]>(`${BASE}/tasks/${seg(taskCode)}/journal`, {
    ...opts,
    query: { ...params },
  })
}

export async function createJournalEntry(
  taskCode: string,
  body: JournalBody,
  opts?: RequestOptions,
): Promise<JournalRow> {
  return internalApi.post<JournalRow>(`${BASE}/tasks/${seg(taskCode)}/journal`, body, opts)
}

/** Close an entry. The backend rejects a repeated close: a resolution is written once. */
export async function resolveJournalEntry(
  code: string,
  resolution: string,
  opts?: RequestOptions,
): Promise<JournalRow> {
  return internalApi.post<JournalRow>(`${BASE}/journal/${seg(code)}/resolve`, { resolution }, opts)
}

export async function deleteJournalEntry(code: string, opts?: RequestOptions): Promise<void> {
  await internalApi.del<void>(`${BASE}/journal/${seg(code)}`, undefined, opts)
}

// ── Task notes ────────────────────────────────────────────────────────────────
// Through the task, not through `/internal/notes`: the task knows whose note it is and that a
// deleted task's notes are read but not changed.

export async function createTaskNote(
  task: string,
  title: string,
  opts?: RequestOptions,
): Promise<TaskNoteDetail> {
  return internalApi.post<TaskNoteDetail>(`${BASE}/tasks/${seg(task)}/notes`, { title }, opts)
}

export async function getTaskNote(
  task: string,
  note: string,
  opts?: RequestOptions,
): Promise<TaskNoteDetail> {
  return internalApi.get<TaskNoteDetail>(`${BASE}/tasks/${seg(task)}/notes/${seg(note)}`, opts)
}

export async function patchTaskNote(
  task: string,
  note: string,
  body: TaskNotePatch,
  opts?: RequestOptions,
): Promise<TaskNoteDetail> {
  return internalApi.patch<TaskNoteDetail>(`${BASE}/tasks/${seg(task)}/notes/${seg(note)}`, body, opts)
}

/** Soft delete — the note goes to the task's bin; `restoreTaskNote` brings it back. */
export async function deleteTaskNote(task: string, note: string, opts?: RequestOptions): Promise<void> {
  await internalApi.del<void>(`${BASE}/tasks/${seg(task)}/notes/${seg(note)}`, undefined, opts)
}

/** Out of the bin, back at its place with its text and files; a deleted task's note waits for it (409). */
export async function restoreTaskNote(task: string, note: string, opts?: RequestOptions): Promise<TaskNoteDetail> {
  return internalApi.post<TaskNoteDetail>(`${BASE}/tasks/${seg(task)}/notes/${seg(note)}/restore`, undefined, opts)
}

/** The whole order, top to bottom: a card in a grid has no single neighbour to name. */
export async function reorderTaskNotes(
  task: string,
  codes: string[],
  opts?: RequestOptions,
): Promise<TaskNoteRow[]> {
  return internalApi.put<TaskNoteRow[]>(`${BASE}/tasks/${seg(task)}/notes/order`, { codes }, opts)
}

// ── Task files ────────────────────────────────────────────────────────────────
// The list holds the files of the task's notes and stages too: a file is in the task once, and
// `note_code` / `stage_code` say where in it the file was attached.

export interface TaskFileRow {
  /** `FILE@…` */
  code: string
  task_code: string
  note_code: string | null
  stage_code: string | null
  /** Empty — the file goes by `original_filename + original_extension`. */
  title: string
  description: string
  original_filename: string
  original_extension: string
  mime: string
  /** `core_storage`'s kind of file: `image`, `document`, … */
  type: string
  size: number
  sort: number
  created_at: string
  updated_at: string
}

export async function listTaskFiles(task: string, opts?: RequestOptions): Promise<TaskFileRow[]> {
  return internalApi.get<TaskFileRow[]>(`${BASE}/tasks/${seg(task)}/files`, opts)
}

/** Where in the task an uploaded file is attached; neither — the task as a whole. */
export interface TaskFilePlace {
  note_code?: string
  stage_code?: string
}

/** A code with its type word, whichever form the caller holds it in. */
const tagged = (word: string, code: string) => (code.includes('@') ? code : `${word}@${code}`)

/**
 * Send one file into the task, at the end of its files — through the file upload module, the
 * holder named by the place: the note's or the stage's code puts it there, the task's the task as
 * a whole. The body is the file itself; a refusal is an `ApiError` the caller shows —
 * `tasks.file.already_attached` carries the file the task holds (`params.file`, `params.name`,
 * `params.type`), `core_storage_upload.file.too_large` the ceiling.
 */
export async function uploadTaskFile(
  task: string,
  file: File,
  opts: Omit<UploadOptions, 'query'> & { place?: TaskFilePlace } = {},
): Promise<TaskFileRow> {
  const { place, ...rest } = opts
  const holder = place?.note_code
    ? tagged('TASK_NOTE', place.note_code)
    : place?.stage_code
      ? tagged('TASK_STAGE', place.stage_code)
      : tagged('TASK', task)
  return uploadFile<TaskFileRow>(holder, file, rest)
}

/** The whole order, top to bottom, as the person left it. */
export async function reorderTaskFiles(
  task: string,
  codes: string[],
  opts?: RequestOptions,
): Promise<TaskFileRow[]> {
  return internalApi.put<TaskFileRow[]>(`${BASE}/tasks/${seg(task)}/files/order`, { codes }, opts)
}

/** What the task calls the file and says is in it; a field left out stays as it is. */
export function updateTaskFile(
  task: string,
  file: string,
  body: { title?: string; description?: string },
  opts?: RequestOptions,
): Promise<TaskFileRow> {
  return internalApi.patch<TaskFileRow>(`${BASE}/tasks/${seg(task)}/files/${seg(file)}`, body, opts)
}

/** Take the file out of the task; the file itself goes once nothing else holds it. */
export async function detachTaskFile(task: string, file: string, opts?: RequestOptions): Promise<void> {
  await internalApi.del<void>(`${BASE}/tasks/${seg(task)}/files/${seg(file)}`, undefined, opts)
}

// ── Transfer between installations (.utsk) ────────────────────────────────────
// The export is fetched by the browser itself, not by the client: the answer is a file, and only
// the server knows its name (a title in Cyrillic, `filename*=UTF-8''…`).

/** Where the browser downloads a task's archive from. */
export function taskExportUrl(code: string): string {
  return internalUrl(`${BASE}/tasks/${seg(code)}/export`)
}

// Reading and applying go through the whole archive: a task with many files does not fit the
// zone's general timeout, and a request cut by it would look like the backend's refusal.
const TRANSFER_TIMEOUT_MS = 10 * 60 * 1000

export interface TaskImportPlan extends TransferPlanBase {
  archive: TransferPlanBase['archive'] & { source_workspace: string }
  root: { code: string; title: string; subtasks: number }
  counts: { tasks: number; stages: number; journal: number; notes: number; files: number }
}

export interface TaskImportReport {
  task: { code: string; title: string }
  counts: { created: Record<string, number>; updated: Record<string, number> }
  recoded: TransferRecoded[]
  renumbered: { code: string; title: string; from: number; to: number }[]
  truncated: { entity: string; code: string; field: string }[]
  refs_rewritten: number
  dangling_refs: string[]
}

export function uploadTaskArchive(
  file: File,
  onProgress: (loaded: number, total: number) => void,
  signal?: AbortSignal,
): Promise<TransferUpload> {
  return internalUpload<TransferUpload>(`${BASE}/transfer/upload`, file, {
    query: { filename: file.name },
    onProgress,
    signal,
  })
}

export function analyzeTaskImport(uploadId: string, workspace: string): Promise<TaskImportPlan> {
  return internalApi.post<TaskImportPlan>(`${BASE}/transfer/${seg(uploadId)}/analyze`, { workspace }, {
    report: false,
    timeoutMs: TRANSFER_TIMEOUT_MS,
  })
}

export function applyTaskImport(
  uploadId: string,
  body: { workspace: string; group_code: string | null; decisions: Record<string, TransferChoice>; plan_token: string },
): Promise<TaskImportReport> {
  return internalApi.post<TaskImportReport>(`${BASE}/transfer/${seg(uploadId)}/apply`, body, {
    report: false,
    timeoutMs: TRANSFER_TIMEOUT_MS,
  })
}

/** Give the uploaded archive back without importing it. */
export async function cancelTaskImport(uploadId: string): Promise<void> {
  await internalApi.del<void>(`${BASE}/transfer/${seg(uploadId)}`, undefined, { report: false })
}
