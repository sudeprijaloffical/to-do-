import { randomUUID } from 'node:crypto';
import type {
  CreateTaskPayload,
  Subtask,
  TaskBucket,
  UpdateTaskPayload,
} from '../shared/task.ts';

export class HttpError extends Error {
  public readonly statusCode: number;
  public readonly errorLabel: string;
  public readonly details?: string[];

  constructor(
    statusCode: number,
    errorLabel: string,
    message: string,
    details?: string[],
  ) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.errorLabel = errorLabel;
    this.details = details;
  }
}

export const TITLE_MAX_LENGTH = 100;
export const DESCRIPTION_MAX_LENGTH = 2000;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseDueDate(rawDueDate: unknown, errors: string[]): string | null | undefined {
  if (rawDueDate === undefined) {
    return undefined;
  }
  if (rawDueDate === null || rawDueDate === '') {
    return null;
  }
  if (typeof rawDueDate !== 'string') {
    errors.push('dueDate must be a valid ISO-8601 date string or null.');
    return undefined;
  }
  const trimmed = rawDueDate.trim();
  const parsedMs = Date.parse(trimmed);
  if (!Number.isFinite(parsedMs)) {
    errors.push('dueDate must be a valid ISO-8601 date or timestamp.');
    return undefined;
  }
  return new Date(parsedMs).toISOString();
}

function parseTags(rawTags: unknown, errors: string[]): string[] | undefined {
  if (rawTags === undefined) {
    return undefined;
  }
  if (!Array.isArray(rawTags)) {
    errors.push('tags must be an array of strings.');
    return undefined;
  }
  const result: string[] = [];
  for (const item of rawTags) {
    if (typeof item !== 'string') {
      errors.push('each tag must be a string.');
      return undefined;
    }
    const trimmed = item.trim();
    if (trimmed && !result.includes(trimmed)) {
      result.push(trimmed.slice(0, 32));
    }
  }
  return result;
}

function parseSubtasks(rawSubtasks: unknown, errors: string[]): Subtask[] | undefined {
  if (rawSubtasks === undefined) {
    return undefined;
  }
  if (!Array.isArray(rawSubtasks)) {
    errors.push('subtasks must be an array.');
    return undefined;
  }
  const result: Subtask[] = [];
  for (const item of rawSubtasks) {
    if (!isPlainObject(item) || typeof item.title !== 'string') {
      errors.push('each subtask must have a string title.');
      return undefined;
    }
    const trimmedTitle = item.title.trim();
    if (!trimmedTitle) {
      errors.push('subtask title cannot be empty.');
      return undefined;
    }
    result.push({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : randomUUID(),
      title: trimmedTitle.slice(0, 120),
      isCompleted: Boolean(item.isCompleted),
    });
  }
  return result;
}

function parseBucket(rawBucket: unknown, errors: string[]): TaskBucket | undefined {
  if (rawBucket === undefined) {
    return undefined;
  }
  if (rawBucket === 'today' || rawBucket === 'upcoming' || rawBucket === 'sticky') {
    return rawBucket;
  }
  errors.push('bucket must be "today", "upcoming", or "sticky".');
  return undefined;
}

function parseOptionalShortString(
  value: unknown,
  fieldName: string,
  maxLen: number,
  errors: string[],
): string | null | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value === null || value === '') {
    return null;
  }
  if (typeof value !== 'string') {
    errors.push(`${fieldName} must be a string or null.`);
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLen) : null;
}

export function validateCreateTaskPayload(body: unknown): CreateTaskPayload {
  if (!isPlainObject(body)) {
    throw new HttpError(400, 'Bad Request', 'Request body must be a JSON object.');
  }

  const errors: string[] = [];

  let validatedTitle = '';
  if (typeof body.title !== 'string') {
    errors.push('title is required and must be a string.');
  } else {
    validatedTitle = body.title.trim();
    if (validatedTitle.length === 0) {
      errors.push('title is required and cannot be empty.');
    } else if (validatedTitle.length > TITLE_MAX_LENGTH) {
      errors.push(`title must be ${TITLE_MAX_LENGTH} characters or fewer.`);
    }
  }

  let validatedDescription: string | null = null;
  if (body.description !== undefined && body.description !== null) {
    if (typeof body.description !== 'string') {
      errors.push('description must be a string or null.');
    } else {
      const trimmedDesc = body.description.trim();
      if (trimmedDesc.length > DESCRIPTION_MAX_LENGTH) {
        errors.push(`description must be ${DESCRIPTION_MAX_LENGTH} characters or fewer.`);
      } else {
        validatedDescription = trimmedDesc.length > 0 ? trimmedDesc : null;
      }
    }
  }

  let validatedCompleted = false;
  if (body.isCompleted !== undefined) {
    if (typeof body.isCompleted !== 'boolean') {
      errors.push('isCompleted must be a boolean.');
    } else {
      validatedCompleted = body.isCompleted;
    }
  }

  let validatedPinned = false;
  if (body.isPinned !== undefined) {
    if (typeof body.isPinned !== 'boolean') {
      errors.push('isPinned must be a boolean.');
    } else {
      validatedPinned = body.isPinned;
    }
  }

  let validatedAttendees = 0;
  if (body.attendeesCount !== undefined) {
    if (typeof body.attendeesCount !== 'number' || body.attendeesCount < 0) {
      errors.push('attendeesCount must be a non-negative number.');
    } else {
      validatedAttendees = Math.floor(body.attendeesCount);
    }
  }

  const parsedDueDate = parseDueDate(body.dueDate, errors);
  const parsedListName = parseOptionalShortString(body.listName, 'listName', 40, errors);
  const parsedTimeLabel = parseOptionalShortString(body.timeLabel, 'timeLabel', 24, errors);
  const parsedEndTimeLabel = parseOptionalShortString(
    body.endTimeLabel,
    'endTimeLabel',
    24,
    errors,
  );
  const parsedIconType = parseOptionalShortString(body.iconType, 'iconType', 24, errors);
  const parsedTags = parseTags(body.tags, errors);
  const parsedSubtasks = parseSubtasks(body.subtasks, errors);
  const parsedBucket = parseBucket(body.bucket, errors);

  if (errors.length > 0) {
    throw new HttpError(400, 'Bad Request', errors[0], errors);
  }

  return {
    title: validatedTitle,
    description: validatedDescription,
    isCompleted: validatedCompleted,
    dueDate: parsedDueDate ?? null,
    listName: parsedListName ?? null,
    tags: parsedTags ?? [],
    subtasks: parsedSubtasks ?? [],
    bucket: parsedBucket ?? 'today',
    isPinned: validatedPinned,
    timeLabel: parsedTimeLabel ?? null,
    endTimeLabel: parsedEndTimeLabel ?? null,
    attendeesCount: validatedAttendees,
    iconType: parsedIconType ?? null,
  };
}

export function validateUpdateTaskPayload(
  body: unknown,
  requireFullRepresentation: boolean,
): UpdateTaskPayload {
  if (!isPlainObject(body)) {
    throw new HttpError(400, 'Bad Request', 'Request body must be a JSON object.');
  }

  const errors: string[] = [];
  const update: UpdateTaskPayload = {};

  const hasTitle = Object.prototype.hasOwnProperty.call(body, 'title');
  const hasDescription = Object.prototype.hasOwnProperty.call(body, 'description');
  const hasIsCompleted = Object.prototype.hasOwnProperty.call(body, 'isCompleted');
  const hasDueDate = Object.prototype.hasOwnProperty.call(body, 'dueDate');
  const hasListName = Object.prototype.hasOwnProperty.call(body, 'listName');
  const hasTags = Object.prototype.hasOwnProperty.call(body, 'tags');
  const hasSubtasks = Object.prototype.hasOwnProperty.call(body, 'subtasks');
  const hasBucket = Object.prototype.hasOwnProperty.call(body, 'bucket');
  const hasIsPinned = Object.prototype.hasOwnProperty.call(body, 'isPinned');
  const hasTimeLabel = Object.prototype.hasOwnProperty.call(body, 'timeLabel');
  const hasEndTimeLabel = Object.prototype.hasOwnProperty.call(body, 'endTimeLabel');
  const hasAttendees = Object.prototype.hasOwnProperty.call(body, 'attendeesCount');
  const hasIconType = Object.prototype.hasOwnProperty.call(body, 'iconType');

  if (requireFullRepresentation && !hasTitle) {
    errors.push('title is required for PUT requests.');
  }

  if (
    !hasTitle &&
    !hasDescription &&
    !hasIsCompleted &&
    !hasDueDate &&
    !hasListName &&
    !hasTags &&
    !hasSubtasks &&
    !hasBucket &&
    !hasIsPinned &&
    !hasTimeLabel &&
    !hasEndTimeLabel &&
    !hasAttendees &&
    !hasIconType
  ) {
    errors.push('Request body must include at least one updatable field.');
  }

  if (hasTitle) {
    if (typeof body.title !== 'string') {
      errors.push('title must be a string.');
    } else {
      const trimmed = body.title.trim();
      if (trimmed.length === 0) {
        errors.push('title cannot be empty.');
      } else if (trimmed.length > TITLE_MAX_LENGTH) {
        errors.push(`title must be ${TITLE_MAX_LENGTH} characters or fewer.`);
      } else {
        update.title = trimmed;
      }
    }
  }

  if (hasDescription) {
    if (body.description === null) {
      update.description = null;
    } else if (typeof body.description !== 'string') {
      errors.push('description must be a string or null.');
    } else {
      const trimmed = body.description.trim();
      if (trimmed.length > DESCRIPTION_MAX_LENGTH) {
        errors.push(`description must be ${DESCRIPTION_MAX_LENGTH} characters or fewer.`);
      } else {
        update.description = trimmed.length > 0 ? trimmed : null;
      }
    }
  } else if (requireFullRepresentation) {
    update.description = null;
  }

  if (hasIsCompleted) {
    if (typeof body.isCompleted !== 'boolean') {
      errors.push('isCompleted must be a boolean.');
    } else {
      update.isCompleted = body.isCompleted;
    }
  } else if (requireFullRepresentation) {
    update.isCompleted = false;
  }

  if (hasDueDate) {
    const parsedDueDate = parseDueDate(body.dueDate, errors);
    if (parsedDueDate !== undefined) {
      update.dueDate = parsedDueDate;
    }
  } else if (requireFullRepresentation) {
    update.dueDate = null;
  }

  if (hasListName) {
    const val = parseOptionalShortString(body.listName, 'listName', 40, errors);
    if (val !== undefined) update.listName = val;
  }

  if (hasTags) {
    const val = parseTags(body.tags, errors);
    if (val !== undefined) update.tags = val;
  }

  if (hasSubtasks) {
    const val = parseSubtasks(body.subtasks, errors);
    if (val !== undefined) update.subtasks = val;
  }

  if (hasBucket) {
    const val = parseBucket(body.bucket, errors);
    if (val !== undefined) update.bucket = val;
  }

  if (hasIsPinned) {
    if (typeof body.isPinned !== 'boolean') {
      errors.push('isPinned must be a boolean.');
    } else {
      update.isPinned = body.isPinned;
    }
  }

  if (hasTimeLabel) {
    const val = parseOptionalShortString(body.timeLabel, 'timeLabel', 24, errors);
    if (val !== undefined) update.timeLabel = val;
  }

  if (hasEndTimeLabel) {
    const val = parseOptionalShortString(body.endTimeLabel, 'endTimeLabel', 24, errors);
    if (val !== undefined) update.endTimeLabel = val;
  }

  if (hasAttendees) {
    if (typeof body.attendeesCount !== 'number' || body.attendeesCount < 0) {
      errors.push('attendeesCount must be a non-negative number.');
    } else {
      update.attendeesCount = Math.floor(body.attendeesCount);
    }
  }

  if (hasIconType) {
    const val = parseOptionalShortString(body.iconType, 'iconType', 24, errors);
    if (val !== undefined) update.iconType = val;
  }

  if (errors.length > 0) {
    throw new HttpError(400, 'Bad Request', errors[0], errors);
  }

  return update;
}

export function parseCompletedQueryParam(value: unknown): boolean | null {
  if (value === undefined || value === '') {
    return null;
  }
  if (value === 'true') {
    return true;
  }
  if (value === 'false') {
    return false;
  }
  throw new HttpError(
    400,
    'Bad Request',
    'Query parameter "completed" must be either "true" or "false".',
  );
}

export function validateTaskIdParam(id: unknown): string {
  if (typeof id !== 'string') {
    throw new HttpError(404, 'Not Found', 'Task not found.');
  }
  const trimmed = id.trim();
  if (trimmed.length === 0 || trimmed.length > 128) {
    throw new HttpError(404, 'Not Found', 'Task not found.');
  }
  return trimmed;
}
