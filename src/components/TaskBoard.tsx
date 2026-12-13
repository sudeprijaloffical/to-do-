import React from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Task } from '../shared/task.ts';
import {
  computeTaskCounts,
  filterTasksByQuery,
  formatDateTime,
  formatShortDate,
  isTaskOverdue,
  type TaskFilter,
} from '../utils/taskHelpers.ts';

interface TaskBoardProps {
  tasks: Task[];
  allTasksCountSource: Task[];
  filter: TaskFilter;
  searchQuery: string;
  isLoading: boolean;
  error: string | null;
  selectedTask: Task | null;
  isLoadingDetail: boolean;
  busyTaskIds: Set<string>;
  onFilterChange: (nextFilter: TaskFilter) => void;
  onSearchChange: (q: string) => void;
  onRefresh: () => void;
  onOpenCreate: () => void;
  onOpenEdit: (task: Task) => void;
  onToggleComplete: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onInspectTask: (task: Task) => void;
  onCloseInspect: () => void;
}

export function TaskBoard({
  tasks,
  allTasksCountSource,
  filter,
  searchQuery,
  isLoading,
  error,
  selectedTask,
  isLoadingDetail,
  busyTaskIds,
  onFilterChange,
  onSearchChange,
  onRefresh,
  onOpenCreate,
  onOpenEdit,
  onToggleComplete,
  onDeleteTask,
  onInspectTask,
  onCloseInspect,
}: TaskBoardProps) {
  const counts = computeTaskCounts(allTasksCountSource);
  const visibleTasks = filterTasksByQuery(tasks, searchQuery);

  return (
    <div className="space-y-6">
      {/* Summary Metric Strip — single-level surface with hairline dividers */}
      <section
        aria-label="Task summary"
        className="grid grid-cols-2 rounded-lg border border-slate-200 bg-white sm:grid-cols-4"
      >
        <div className="border-r border-b border-slate-200 px-5 py-4 sm:border-b-0">
          <p className="text-xs font-medium text-slate-500">Total Tasks</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {counts.total}
          </p>
        </div>
        <div className="border-b border-slate-200 px-5 py-4 sm:border-r sm:border-b-0">
          <p className="text-xs font-medium text-slate-500">Pending</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {counts.pending}
          </p>
        </div>
        <div className="border-r border-slate-200 px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Completed</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            {counts.completed}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Overdue</p>
          <p
            className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${
              counts.overdue > 0 ? 'text-red-600' : 'text-slate-900'
            }`}
          >
            {counts.overdue}
          </p>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Main Workspace Grid: Task Table + Optional Inspector */}
      <div
        className={`grid grid-cols-1 gap-6 ${
          selectedTask ? 'xl:grid-cols-12' : ''
        }`}
      >
        <div
          className={`rounded-lg border border-slate-200 bg-white ${
            selectedTask ? 'xl:col-span-8' : ''
          }`}
        >
          {/* Filter & Search Toolbar */}
          <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="tablist"
              aria-label="Filter tasks by completion status"
              className="inline-flex items-center gap-1 self-start rounded-lg bg-slate-100 p-1"
            >
              {(
                [
                  { id: 'all', label: 'All Tasks' },
                  { id: 'pending', label: 'Pending' },
                  { id: 'completed', label: 'Completed' },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onFilterChange(tab.id)}
                    className={`min-h-[34px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              <label htmlFor="task-search-input" className="sr-only">
                Search tasks
              </label>
              <input
                id="task-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search title, notes, or ID..."
                className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>

          {/* Populated / Loading / Empty Task List */}
          {isLoading ? (
            <div aria-busy="true" aria-label="Loading tasks" className="divide-y divide-slate-200">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div className="flex items-center gap-3.5">
                    <div className="h-5 w-5 rounded bg-slate-200" />
                    <div className="space-y-2">
                      <div className="h-4 w-56 rounded bg-slate-200" />
                      <div className="h-3 w-40 rounded bg-slate-100" />
                    </div>
                  </div>
                  <div className="h-4 w-20 rounded bg-slate-100" />
                </div>
              ))}
            </div>
          ) : visibleTasks.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-base font-medium text-slate-900">
                {searchQuery.trim()
                  ? 'No tasks match your search'
                  : filter === 'completed'
                    ? 'No completed tasks yet'
                    : filter === 'pending'
                      ? 'All tasks are completed'
                      : 'No tasks in this workspace'}
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
                {searchQuery.trim()
                  ? 'Try clearing your search term or switching the status filter.'
                  : 'Create a task to persist a new record via POST /api/tasks.'}
              </p>
              <div className="mt-5 flex items-center justify-center gap-3">
                {searchQuery.trim() ? (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    Clear Search
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenCreate}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    Create First Task
                  </button>
                )}
              </div>
            </div>
          ) : (
            <ul data-testid="task-list" className="divide-y divide-slate-200">
              {visibleTasks.map((task) => {
                const overdue = isTaskOverdue(task);
                const isBusy = busyTaskIds.has(task.id);
                const isSelected = selectedTask?.id === task.id;

                return (
                  <li
                    key={task.id}
                    data-testid="task-row"
                    className={`flex flex-col gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                      isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onToggleComplete(task)}
                        aria-label={
                          task.isCompleted
                            ? `Mark "${task.title}" as pending`
                            : `Mark "${task.title}" as completed`
                        }
                        className={`mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                          task.isCompleted
                            ? 'text-emerald-600 hover:bg-emerald-50'
                            : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                        }`}
                      >
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded border transition-colors ${
                            task.isCompleted
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {task.isCompleted && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                        </span>
                      </button>

                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => onInspectTask(task)}
                          className="block max-w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                        >
                          <span
                            className={`block truncate text-sm font-semibold ${
                              task.isCompleted
                                ? 'text-slate-500 line-through'
                                : 'text-slate-900'
                            }`}
                          >
                            {task.title}
                          </span>
                        </button>

                        {task.description && (
                          <p className="mt-0.5 line-clamp-1 text-sm text-slate-600">
                            {task.description}
                          </p>
                        )}

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                          <span
                            className={`inline-flex items-center gap-1 font-medium ${
                              task.isCompleted
                                ? 'text-emerald-700'
                                : overdue
                                  ? 'text-red-600'
                                  : 'text-slate-600'
                            }`}
                          >
                            {task.isCompleted ? (
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : overdue ? (
                              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            {task.isCompleted
                              ? 'Completed'
                              : overdue
                                ? 'Overdue'
                                : 'Pending'}
                          </span>
                          <span className="inline-flex items-center gap-2 whitespace-nowrap">
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {task.dueDate ? `Due ${formatShortDate(task.dueDate)}` : 'No due date'}
                            </span>
                          </span>
                          <span className="hidden items-center gap-2 whitespace-nowrap sm:inline-flex">
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                              {task.id.slice(0, 8)}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-end gap-1 pl-12 sm:pl-0">
                      <button
                        type="button"
                        onClick={() => onInspectTask(task)}
                        aria-label={`Inspect "${task.title}"`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onOpenEdit(task)}
                        aria-label={`Edit "${task.title}"`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onDeleteTask(task)}
                        aria-label={`Delete "${task.title}"`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Task Detail Inspector (Loaded via GET /api/tasks/:id) */}
        {selectedTask && (
          <aside
            aria-label="Task record details"
            className="rounded-lg border border-slate-200 bg-white xl:col-span-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Task Inspector</h2>
                <p className="mt-0.5 font-mono text-xs text-slate-500">
                  GET /api/tasks/:id
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseInspect}
                aria-label="Close task inspector"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isLoadingDetail ? (
              <div className="space-y-3 p-5">
                <div className="h-5 w-3/4 rounded bg-slate-200" />
                <div className="h-4 w-full rounded bg-slate-100" />
                <div className="h-4 w-2/3 rounded bg-slate-100" />
              </div>
            ) : (
              <div className="space-y-5 p-5">
                <div>
                  <p className="text-xs font-medium text-slate-500">Title</p>
                  <p className="mt-1 text-base font-semibold text-slate-900">
                    {selectedTask.title}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500">Description</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">
                    {selectedTask.description || 'No description provided.'}
                  </p>
                </div>

                <dl className="divide-y divide-slate-200 border-t border-b border-slate-200 text-xs">
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-slate-500">Status</dt>
                    <dd
                      className={`font-medium ${
                        selectedTask.isCompleted ? 'text-emerald-700' : 'text-slate-900'
                      }`}
                    >
                      {selectedTask.isCompleted ? 'Completed' : 'Pending'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="shrink-0 text-slate-500">Resource ID</dt>
                    <dd className="truncate font-mono text-slate-800">{selectedTask.id}</dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-slate-500">Due Date</dt>
                    <dd className="tabular-nums text-slate-800">
                      {formatShortDate(selectedTask.dueDate)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-slate-500">Created At</dt>
                    <dd className="tabular-nums text-slate-800">
                      {formatDateTime(selectedTask.createdAt)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-slate-500">Updated At</dt>
                    <dd className="tabular-nums text-slate-800">
                      {formatDateTime(selectedTask.updatedAt)}
                    </dd>
                  </div>
                </dl>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenEdit(selectedTask)}
                    className="min-h-[40px] flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    Edit Task
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTask(selectedTask)}
                    className="min-h-[40px] flex-1 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-100 whitespace-nowrap shrink-0"
                  >
                    Delete Task
                  </button>
                </div>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
