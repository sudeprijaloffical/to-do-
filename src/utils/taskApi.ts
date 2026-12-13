import type {
  ApiErrorResponse,
  CreateTaskPayload,
  Task,
  TaskList,
  UpdateTaskPayload,
} from '../shared/task.ts';
import type { TaskFilter } from './taskHelpers.ts';

export interface HttpTraceEntry {
  id: string;
  method: string;
  path: string;
  status: number;
  durationMs: number;
  timestamp: string;
  requestBody: string | null;
  responseBody: unknown;
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly errorLabel: string;

  constructor(status: number, errorLabel: string, message: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.errorLabel = errorLabel;
  }
}

type TraceListener = (entry: HttpTraceEntry) => void;
const listeners = new Set<TraceListener>();

export function subscribeHttpTraces(listener: TraceListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emitTrace(entry: HttpTraceEntry): void {
  for (const listener of listeners) {
    listener(entry);
  }
}

export async function executeRawApiRequest(params: {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  rawBody?: string;
}): Promise<HttpTraceEntry> {
  const start = performance.now();
  const hasBody =
    params.method === 'POST' || params.method === 'PUT' || params.method === 'PATCH';

  const res = await fetch(params.path, {
    method: params.method,
    headers: hasBody ? { 'Content-Type': 'application/json' } : undefined,
    body: hasBody ? (params.rawBody ?? '') : undefined,
  });

  const durationMs = Math.max(1, Math.round(performance.now() - start));
  const text = await res.text();
  let parsedBody: unknown = text;
  if (text) {
    try {
      parsedBody = JSON.parse(text);
    } catch {
      parsedBody = text;
    }
  } else {
    parsedBody = null;
  }

  const trace: HttpTraceEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    method: params.method,
    path: params.path,
    status: res.status,
    durationMs,
    timestamp: new Date().toISOString(),
    requestBody: hasBody ? (params.rawBody ?? null) : null,
    responseBody: parsedBody,
  };

  emitTrace(trace);
  return trace;
}

async function requestJson<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  payload?: unknown,
): Promise<T> {
  const rawBody = payload !== undefined ? JSON.stringify(payload, null, 2) : undefined;
  const trace = await executeRawApiRequest({ method, path, rawBody });

  if (trace.status < 200 || trace.status >= 300) {
    const errBody = trace.responseBody as Partial<ApiErrorResponse> | null;
    throw new ApiClientError(
      trace.status,
      errBody?.error ?? 'Request Failed',
      errBody?.message ?? `Request failed with status ${trace.status}.`,
    );
  }

  return trace.responseBody as T;
}

export function fetchTasks(filter: TaskFilter = 'all'): Promise<Task[]> {
  const query =
    filter === 'completed'
      ? '?completed=true'
      : filter === 'pending'
        ? '?completed=false'
        : '';
  return requestJson<Task[]>('GET', `/api/tasks${query}`);
}

export function fetchTaskById(id: string): Promise<Task> {
  return requestJson<Task>('GET', `/api/tasks/${encodeURIComponent(id)}`);
}

export function createTask(payload: CreateTaskPayload): Promise<Task> {
  return requestJson<Task>('POST', '/api/tasks', payload);
}

export function patchTask(id: string, payload: UpdateTaskPayload): Promise<Task> {
  return requestJson<Task>('PATCH', `/api/tasks/${encodeURIComponent(id)}`, payload);
}

export function putTask(id: string, payload: CreateTaskPayload): Promise<Task> {
  return requestJson<Task>('PUT', `/api/tasks/${encodeURIComponent(id)}`, payload);
}

export function deleteTask(id: string): Promise<{ deleted: boolean; id: string; task: Task }> {
  return requestJson<{ deleted: boolean; id: string; task: Task }>(
    'DELETE',
    `/api/tasks/${encodeURIComponent(id)}`,
  );
}

export function fetchTaskLists(): Promise<TaskList[]> {
  return requestJson<TaskList[]>('GET', '/api/lists');
}

export function createTaskList(name: string, color: string): Promise<TaskList> {
  return requestJson<TaskList>('POST', '/api/lists', { name, color });
}
