export interface Subtask {
  id: string;
  title: string;
  isCompleted: boolean;
}

export type TaskBucket = 'today' | 'upcoming' | 'sticky';

export interface TaskList {
  id: string;
  name: string;
  color: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  isCompleted: boolean;
  dueDate: string | null;
  listName: string | null;
  tags: string[];
  subtasks: Subtask[];
  bucket: TaskBucket;
  isPinned: boolean;
  timeLabel: string | null;
  endTimeLabel: string | null;
  attendeesCount: number;
  iconType: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskPayload {
  title: string;
  description?: string | null;
  isCompleted?: boolean;
  dueDate?: string | null;
  listName?: string | null;
  tags?: string[];
  subtasks?: Subtask[];
  bucket?: TaskBucket;
  isPinned?: boolean;
  timeLabel?: string | null;
  endTimeLabel?: string | null;
  attendeesCount?: number;
  iconType?: string | null;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string | null;
  isCompleted?: boolean;
  dueDate?: string | null;
  listName?: string | null;
  tags?: string[];
  subtasks?: Subtask[];
  bucket?: TaskBucket;
  isPinned?: boolean;
  timeLabel?: string | null;
  endTimeLabel?: string | null;
  attendeesCount?: number;
  iconType?: string | null;
}

export interface ApiErrorResponse {
  error: string;
  message: string;
  details?: string[];
}
