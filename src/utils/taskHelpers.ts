import type { Task } from '../shared/task.ts';

export type TaskFilter = 'all' | 'pending' | 'completed';

export function filterTasksByQuery(tasks: Task[], searchQuery: string): Task[] {
  const normalized = searchQuery.trim().toLowerCase();
  if (!normalized) {
    return tasks;
  }
  return tasks.filter((task) => {
    const inTitle = task.title.toLowerCase().includes(normalized);
    const inDesc = task.description ? task.description.toLowerCase().includes(normalized) : false;
    const inId = task.id.toLowerCase().includes(normalized);
    const inList = task.listName ? task.listName.toLowerCase().includes(normalized) : false;
    return inTitle || inDesc || inId || inList;
  });
}

export function isTaskOverdue(task: Task, nowMs: number = Date.now()): boolean {
  if (task.isCompleted || !task.dueDate) {
    return false;
  }
  const dueMs = Date.parse(task.dueDate);
  if (!Number.isFinite(dueMs)) {
    return false;
  }
  return dueMs < nowMs;
}

/**
 * Formats an ISO timestamp into DD-MM-YY (matching the reference design e.g. 22-03-22).
 */
export function formatCompactDate(isoString: string | null): string {
  if (!isoString) {
    return '';
  }
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = String(parsed.getUTCFullYear()).slice(-2);
  return `${day}-${month}-${year}`;
}

export function formatShortDate(isoString: string | null): string {
  if (!isoString) {
    return 'No due date';
  }
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return 'Invalid date';
  }
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(isoString: string | null): string {
  if (!isoString) {
    return '—';
  }
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return '—';
  }
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function toDateInputValue(isoString: string | null): string {
  if (!isoString) {
    return '';
  }
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  const year = parsed.getUTCFullYear();
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function dateInputValueToIso(dateInput: string): string | null {
  const trimmed = dateInput.trim();
  if (!trimmed) {
    return null;
  }
  const parsed = new Date(`${trimmed}T12:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return parsed.toISOString();
}

export function computeTaskCounts(tasks: Task[]): {
  total: number;
  pending: number;
  completed: number;
  overdue: number;
} {
  let completed = 0;
  let overdue = 0;
  const now = Date.now();
  for (const task of tasks) {
    if (task.isCompleted) {
      completed += 1;
    } else if (isTaskOverdue(task, now)) {
      overdue += 1;
    }
  }
  return {
    total: tasks.length,
    pending: tasks.length - completed,
    completed,
    overdue,
  };
}
