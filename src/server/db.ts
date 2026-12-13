import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  CreateTaskPayload,
  Subtask,
  Task,
  TaskBucket,
  TaskList,
  UpdateTaskPayload,
} from '../shared/task.ts';

interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  is_completed: number;
  due_date: string | null;
  list_name: string | null;
  tags_json: string;
  subtasks_json: string;
  bucket: string;
  is_pinned: number;
  time_label: string | null;
  end_time_label: string | null;
  attendees_count: number;
  icon_type: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskRepository {
  listTasks(completedFilter: boolean | null): Task[];
  getTaskById(id: string): Task | null;
  createTask(input: CreateTaskPayload): Task;
  updateTask(id: string, input: UpdateTaskPayload): Task | null;
  deleteTask(id: string): Task | null;
  listTaskLists(): TaskList[];
  createTaskList(name: string, color: string): TaskList;
  close(): void;
}

function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapRowToTask(row: TaskRow): Task {
  const bucket: TaskBucket =
    row.bucket === 'upcoming' || row.bucket === 'sticky' ? row.bucket : 'today';
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    isCompleted: row.is_completed === 1,
    dueDate: row.due_date,
    listName: row.list_name ?? null,
    tags: safeParseJson<string[]>(row.tags_json, []),
    subtasks: safeParseJson<Subtask[]>(row.subtasks_json, []),
    bucket,
    isPinned: row.is_pinned === 1,
    timeLabel: row.time_label ?? null,
    endTimeLabel: row.end_time_label ?? null,
    attendeesCount: row.attendees_count ?? 0,
    iconType: row.icon_type ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const DEFAULT_LISTS: { name: string; color: string }[] = [
  { name: 'Personal', color: '#E9B949' },
  { name: 'Work', color: '#64D2FF' },
  { name: 'Health', color: '#FF6B6B' },
];

const DEFAULT_SEED_TASKS: CreateTaskPayload[] = [
  // Weekly Pinned (left column)
  {
    title: 'Call doctor for tests',
    description: 'Ask for blood tests and GYM certificate.',
    isCompleted: false,
    dueDate: '2020-03-15T09:00:00.000Z',
    listName: 'Personal',
    isPinned: true,
    timeLabel: '9:00 AM',
    iconType: 'doctor',
    bucket: 'upcoming',
  },
  {
    title: "Beatrice's bday",
    description: null,
    isCompleted: false,
    dueDate: '2020-03-22T09:00:00.000Z',
    listName: 'Personal',
    isPinned: true,
    iconType: 'party',
    bucket: 'upcoming',
  },
  // Today's Schedule (center timeline, inserted in order)
  {
    title: 'Wake up Buddy',
    description: null,
    isCompleted: true,
    dueDate: '2020-03-11T07:00:00.000Z',
    listName: 'Personal',
    timeLabel: '7:00 AM',
    iconType: 'alarm',
    bucket: 'today',
  },
  {
    title: 'Morning Yoga',
    description: null,
    isCompleted: true,
    dueDate: '2020-03-11T08:00:00.000Z',
    listName: 'Health',
    timeLabel: '8:00 AM',
    iconType: 'yoga',
    bucket: 'today',
  },
  {
    title: 'Daily workout',
    description: 'Squat 10x3\nPush up 10x3\nPush up 10x3',
    isCompleted: false,
    dueDate: '2020-03-11T09:00:00.000Z',
    listName: 'Health',
    timeLabel: '9:00 AM',
    iconType: 'workout',
    bucket: 'today',
  },
  {
    title: 'Shift project kick off pt.1',
    description: 'Zoom call, kick off with Elena and Jordan from Shift.',
    isCompleted: false,
    dueDate: '2020-03-11T10:00:00.000Z',
    listName: 'Work',
    timeLabel: '10:00 AM',
    endTimeLabel: '11:30 AM',
    attendeesCount: 3,
    iconType: 'meeting',
    bucket: 'today',
  },
  {
    title: 'Skype Sushi',
    description: 'Lunch with Ally, fight this quarantine with humor!',
    isCompleted: false,
    dueDate: '2020-03-11T12:30:00.000Z',
    listName: 'Personal',
    timeLabel: '12:30 AM',
    iconType: 'sushi',
    bucket: 'today',
  },
  {
    title: 'Dribbble Shot',
    description: 'Working on a new shot !!',
    isCompleted: false,
    dueDate: '2020-03-11T14:00:00.000Z',
    listName: 'Work',
    timeLabel: '2:00 PM',
    iconType: 'work',
    bucket: 'today',
  },
];

export function createSqliteTaskRepository(options?: {
  dbPath?: string;
  seedInitialData?: boolean;
}): TaskRepository {
  const dbPath =
    options?.dbPath ??
    process.env.DB_PATH ??
    path.resolve(process.cwd(), 'data', 'tasks.db');

  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new DatabaseSync(dbPath);

  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL CHECK(length(title) >= 1 AND length(title) <= 100),
      description TEXT,
      is_completed INTEGER NOT NULL DEFAULT 0 CHECK(is_completed IN (0, 1)),
      due_date TEXT,
      list_name TEXT,
      tags_json TEXT NOT NULL DEFAULT '[]',
      subtasks_json TEXT NOT NULL DEFAULT '[]',
      bucket TEXT NOT NULL DEFAULT 'today',
      is_pinned INTEGER NOT NULL DEFAULT 0,
      time_label TEXT,
      end_time_label TEXT,
      attendees_count INTEGER NOT NULL DEFAULT 0,
      icon_type TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS task_lists (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      color TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS db_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const cols = db.prepare('PRAGMA table_info(tasks)').all() as Array<{ name: string }>;
  const colNames = new Set(cols.map((c) => c.name));
  if (!colNames.has('list_name')) db.exec('ALTER TABLE tasks ADD COLUMN list_name TEXT;');
  if (!colNames.has('tags_json')) db.exec("ALTER TABLE tasks ADD COLUMN tags_json TEXT NOT NULL DEFAULT '[]';");
  if (!colNames.has('subtasks_json')) db.exec("ALTER TABLE tasks ADD COLUMN subtasks_json TEXT NOT NULL DEFAULT '[]';");
  if (!colNames.has('bucket')) db.exec("ALTER TABLE tasks ADD COLUMN bucket TEXT NOT NULL DEFAULT 'today';");
  if (!colNames.has('is_pinned')) db.exec('ALTER TABLE tasks ADD COLUMN is_pinned INTEGER NOT NULL DEFAULT 0;');
  if (!colNames.has('time_label')) db.exec('ALTER TABLE tasks ADD COLUMN time_label TEXT;');
  if (!colNames.has('end_time_label')) db.exec('ALTER TABLE tasks ADD COLUMN end_time_label TEXT;');
  if (!colNames.has('attendees_count')) db.exec('ALTER TABLE tasks ADD COLUMN attendees_count INTEGER NOT NULL DEFAULT 0;');
  if (!colNames.has('icon_type')) db.exec('ALTER TABLE tasks ADD COLUMN icon_type TEXT;');

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_tasks_completed_created
      ON tasks (is_completed, created_at DESC);
  `);

  const selectMetaStmt = db.prepare('SELECT value FROM db_meta WHERE key = ?');
  const insertMetaStmt = db.prepare(
    'INSERT OR REPLACE INTO db_meta (key, value) VALUES (?, ?)',
  );

  const selectAllStmt = db.prepare(`
    SELECT id, title, description, is_completed, due_date, list_name, tags_json, subtasks_json, bucket,
           is_pinned, time_label, end_time_label, attendees_count, icon_type, created_at, updated_at
    FROM tasks
    ORDER BY created_at DESC, rowid DESC
  `);

  const selectByCompletedStmt = db.prepare(`
    SELECT id, title, description, is_completed, due_date, list_name, tags_json, subtasks_json, bucket,
           is_pinned, time_label, end_time_label, attendees_count, icon_type, created_at, updated_at
    FROM tasks
    WHERE is_completed = ?
    ORDER BY created_at DESC, rowid DESC
  `);

  const selectByIdStmt = db.prepare(`
    SELECT id, title, description, is_completed, due_date, list_name, tags_json, subtasks_json, bucket,
           is_pinned, time_label, end_time_label, attendees_count, icon_type, created_at, updated_at
    FROM tasks
    WHERE id = ?
  `);

  const insertTaskStmt = db.prepare(`
    INSERT INTO tasks (
      id, title, description, is_completed, due_date, list_name, tags_json, subtasks_json,
      bucket, is_pinned, time_label, end_time_label, attendees_count, icon_type, created_at, updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const updateTaskStmt = db.prepare(`
    UPDATE tasks
    SET title = ?, description = ?, is_completed = ?, due_date = ?, list_name = ?, tags_json = ?,
        subtasks_json = ?, bucket = ?, is_pinned = ?, time_label = ?, end_time_label = ?,
        attendees_count = ?, icon_type = ?, updated_at = ?
    WHERE id = ?
  `);

  const deleteTaskStmt = db.prepare('DELETE FROM tasks WHERE id = ?');

  const selectListsStmt = db.prepare('SELECT id, name, color FROM task_lists ORDER BY rowid ASC');
  const insertListStmt = db.prepare('INSERT INTO task_lists (id, name, color) VALUES (?, ?, ?)');

  const createTask = (input: CreateTaskPayload): Task => {
    const now = new Date().toISOString();
    const id = randomUUID();
    const isCompletedInt = input.isCompleted ? 1 : 0;
    const description = input.description ?? null;
    const dueDate = input.dueDate ?? null;
    const listName = input.listName ?? null;
    const tags = input.tags ?? [];
    const subtasks = input.subtasks ?? [];
    const bucket: TaskBucket = input.bucket ?? 'today';
    const isPinned = Boolean(input.isPinned);
    const timeLabel = input.timeLabel ?? null;
    const endTimeLabel = input.endTimeLabel ?? null;
    const attendeesCount = input.attendeesCount ?? 0;
    const iconType = input.iconType ?? null;

    insertTaskStmt.run(
      id,
      input.title,
      description,
      isCompletedInt,
      dueDate,
      listName,
      JSON.stringify(tags),
      JSON.stringify(subtasks),
      bucket,
      isPinned ? 1 : 0,
      timeLabel,
      endTimeLabel,
      attendeesCount,
      iconType,
      now,
      now,
    );

    return {
      id,
      title: input.title,
      description,
      isCompleted: Boolean(input.isCompleted),
      dueDate,
      listName,
      tags,
      subtasks,
      bucket,
      isPinned,
      timeLabel,
      endTimeLabel,
      attendeesCount,
      iconType,
      createdAt: now,
      updatedAt: now,
    };
  };

  const existingLists = selectListsStmt.all() as unknown as TaskList[];
  if (existingLists.length === 0) {
    for (const lst of DEFAULT_LISTS) {
      insertListStmt.run(randomUUID(), lst.name, lst.color);
    }
  }

  const shouldSeed = options?.seedInitialData ?? true;
  if (shouldSeed) {
    const seededV3 = selectMetaStmt.get('seeded_v3') as { value: string } | undefined;
    if (!seededV3) {
      db.exec('DELETE FROM tasks;');
      for (const item of DEFAULT_SEED_TASKS) {
        createTask(item);
      }
      insertMetaStmt.run('seeded_v3', new Date().toISOString());
    }
  }

  return {
    listTasks(completedFilter: boolean | null): Task[] {
      const rows =
        completedFilter === null
          ? (selectAllStmt.all() as unknown as TaskRow[])
          : (selectByCompletedStmt.all(completedFilter ? 1 : 0) as unknown as TaskRow[]);
      return rows.map(mapRowToTask);
    },

    getTaskById(id: string): Task | null {
      const row = selectByIdStmt.get(id) as unknown as TaskRow | undefined;
      return row ? mapRowToTask(row) : null;
    },

    createTask,

    updateTask(id: string, input: UpdateTaskPayload): Task | null {
      const existingRow = selectByIdStmt.get(id) as unknown as TaskRow | undefined;
      if (!existingRow) {
        return null;
      }

      const existing = mapRowToTask(existingRow);
      const nextTitle = input.title !== undefined ? input.title : existing.title;
      const nextDescription =
        input.description !== undefined ? input.description : existing.description;
      const nextIsCompleted =
        input.isCompleted !== undefined ? input.isCompleted : existing.isCompleted;
      const nextDueDate =
        input.dueDate !== undefined ? input.dueDate : existing.dueDate;
      const nextListName =
        input.listName !== undefined ? input.listName : existing.listName;
      const nextTags = input.tags !== undefined ? input.tags : existing.tags;
      const nextSubtasks =
        input.subtasks !== undefined ? input.subtasks : existing.subtasks;
      const nextBucket = input.bucket !== undefined ? input.bucket : existing.bucket;
      const nextIsPinned =
        input.isPinned !== undefined ? input.isPinned : existing.isPinned;
      const nextTimeLabel =
        input.timeLabel !== undefined ? input.timeLabel : existing.timeLabel;
      const nextEndTimeLabel =
        input.endTimeLabel !== undefined ? input.endTimeLabel : existing.endTimeLabel;
      const nextAttendeesCount =
        input.attendeesCount !== undefined ? input.attendeesCount : existing.attendeesCount;
      const nextIconType =
        input.iconType !== undefined ? input.iconType : existing.iconType;
      const updatedAt = new Date().toISOString();

      updateTaskStmt.run(
        nextTitle,
        nextDescription,
        nextIsCompleted ? 1 : 0,
        nextDueDate,
        nextListName,
        JSON.stringify(nextTags),
        JSON.stringify(nextSubtasks),
        nextBucket,
        nextIsPinned ? 1 : 0,
        nextTimeLabel,
        nextEndTimeLabel,
        nextAttendeesCount,
        nextIconType,
        updatedAt,
        id,
      );

      return {
        id: existing.id,
        title: nextTitle,
        description: nextDescription,
        isCompleted: nextIsCompleted,
        dueDate: nextDueDate,
        listName: nextListName,
        tags: nextTags,
        subtasks: nextSubtasks,
        bucket: nextBucket,
        isPinned: nextIsPinned,
        timeLabel: nextTimeLabel,
        endTimeLabel: nextEndTimeLabel,
        attendeesCount: nextAttendeesCount,
        iconType: nextIconType,
        createdAt: existing.createdAt,
        updatedAt,
      };
    },

    deleteTask(id: string): Task | null {
      const existingRow = selectByIdStmt.get(id) as unknown as TaskRow | undefined;
      if (!existingRow) {
        return null;
      }
      deleteTaskStmt.run(id);
      return mapRowToTask(existingRow);
    },

    listTaskLists(): TaskList[] {
      return selectListsStmt.all() as unknown as TaskList[];
    },

    createTaskList(name: string, color: string): TaskList {
      const trimmed = name.trim().slice(0, 40);
      const id = randomUUID();
      insertListStmt.run(id, trimmed, color);
      return { id, name: trimmed, color };
    },

    close(): void {
      db.close();
    },
  };
}
