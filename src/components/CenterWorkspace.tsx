import React, { useState } from 'react';
import { CalendarX2, Check, ChevronRight, Plus } from 'lucide-react';
import type { Task, TaskList } from '../shared/task.ts';
import { formatCompactDate, formatShortDate } from '../utils/taskHelpers.ts';
import type { ActiveNavView } from './SidebarMenu.tsx';

interface CenterWorkspaceProps {
  headingTitle: string;
  tasks: Task[];
  lists: TaskList[];
  activeView: ActiveNavView;
  selectedTaskId: string | null;
  isLoading: boolean;
  error: string | null;
  onQuickAddTask: (title: string) => Promise<void>;
  onToggleComplete: (task: Task) => void;
  onSelectTask: (task: Task) => void;
  onRetryLoad: () => void;
}

const STICKY_COLORS = [
  'bg-[#FDF2B3]',
  'bg-[#D1EAED]',
  'bg-[#FFDADA]',
  'bg-[#FFE8C8]',
];

export function CenterWorkspace({
  headingTitle,
  tasks,
  lists,
  activeView,
  selectedTaskId,
  isLoading,
  error,
  onQuickAddTask,
  onToggleComplete,
  onSelectTask,
  onRetryLoad,
}: CenterWorkspaceProps) {
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const getListColor = (listName: string | null): string => {
    if (!listName) return '#D4D4D4';
    return lists.find((l) => l.name === listName)?.color ?? '#64D2FF';
  };

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) {
      setAddError('Enter a task title first.');
      return;
    }
    if (trimmed.length > 100) {
      setAddError('Title must be 100 characters or fewer.');
      return;
    }
    setIsCreating(true);
    setAddError(null);
    try {
      await onQuickAddTask(trimmed);
      setNewTaskTitle('');
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Unable to add task.');
    } finally {
      setIsCreating(false);
    }
  };

  const isCalendarView = activeView.type === 'calendar';
  const isStickyView = activeView.type === 'sticky';

  return (
    <main className="flex min-w-0 flex-1 flex-col bg-white px-2 py-2 sm:px-4">
      {/* Header Row matching "Today [5]" */}
      <div className="mb-6 flex items-center gap-4">
        <h1 className="font-display text-[36px] leading-none font-bold tracking-tight text-[#212121]">
          {headingTitle}
        </h1>
        <span
          aria-label={`${tasks.length} tasks`}
          className="inline-flex min-w-[36px] items-center justify-center rounded-lg border border-[#EAEAEA] px-2.5 py-1 font-display text-[22px] leading-none font-semibold text-[#212121] tabular-nums"
        >
          {tasks.length}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={onRetryLoad}
            className="rounded border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      )}

      {/* "+ Add New Task" bar matching reference */}
      <form onSubmit={handleQuickCreate} className="mb-3">
        <div className="flex h-11 items-center gap-3 rounded-lg border border-[#EAEAEA] bg-white px-4 transition-colors focus-within:border-[#BDBDBD]">
          <Plus className="h-4 w-4 shrink-0 text-[#777777]" aria-hidden="true" />
          <label htmlFor="quick-add-task" className="sr-only">
            Add New Task
          </label>
          <input
            id="quick-add-task"
            type="text"
            value={newTaskTitle}
            onChange={(e) => {
              setNewTaskTitle(e.target.value);
              if (addError) setAddError(null);
            }}
            disabled={isCreating}
            placeholder="Add New Task"
            maxLength={120}
            className="w-full bg-transparent text-sm text-[#212121] placeholder:text-[#777777] focus:outline-none"
          />
          {newTaskTitle.trim().length > 0 && (
            <button
              type="submit"
              disabled={isCreating}
              className="rounded-md bg-[#FFD43B] px-3 py-1 text-xs font-semibold text-[#212121] hover:bg-[#FCC419] whitespace-nowrap shrink-0"
            >
              {isCreating ? 'Adding...' : 'Add'}
            </button>
          )}
        </div>
        {addError && (
          <p role="alert" className="mt-1.5 px-1 text-xs text-red-600">
            {addError}
          </p>
        )}
      </form>

      {/* Loading Skeleton */}
      {isLoading ? (
        <div aria-busy="true" aria-label="Loading tasks" className="divide-y divide-[#EFEFEF]">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div key={idx} className="flex items-center justify-between py-3.5">
              <div className="flex items-center gap-3">
                <div className="h-4 w-4 rounded bg-[#EAEAEA]" />
                <div className="h-4 w-52 rounded bg-[#EFEFEF]" />
              </div>
              <div className="h-4 w-4 rounded bg-[#F4F4F4]" />
            </div>
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#E5E5E5] py-16 text-center">
          <p className="text-sm font-semibold text-[#333333]">No tasks in {headingTitle}</p>
          <p className="mt-1 text-xs text-[#777777]">
            Type a title in &ldquo;Add New Task&rdquo; above and press Enter to create one.
          </p>
        </div>
      ) : isStickyView ? (
        <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {tasks.map((task, idx) => (
            <button
              key={task.id}
              type="button"
              onClick={() => onSelectTask(task)}
              className={`flex min-h-[160px] flex-col justify-between rounded-xl p-5 text-left transition-shadow hover:shadow-md ${
                STICKY_COLORS[idx % STICKY_COLORS.length]
              } ${selectedTaskId === task.id ? 'ring-2 ring-[#212121]/30' : ''}`}
            >
              <div>
                <h2 className="text-base font-bold text-[#212121]">{task.title}</h2>
                {task.description && (
                  <p className="mt-2 text-xs leading-relaxed text-[#444444]">
                    {task.description}
                  </p>
                )}
              </div>
              {task.listName && (
                <span className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-[#333333]">
                  <span
                    className="h-3 w-3 rounded-[3px]"
                    style={{ backgroundColor: getListColor(task.listName) }}
                  />
                  {task.listName}
                </span>
              )}
            </button>
          ))}
        </div>
      ) : isCalendarView ? (
        <div className="mt-2 space-y-2.5">
          {tasks.map((task) => (
            <button
              key={task.id}
              type="button"
              onClick={() => onSelectTask(task)}
              className={`flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left transition-colors ${
                selectedTaskId === task.id
                  ? 'border-[#D0D0D0] bg-[#F7F7F7]'
                  : 'border-[#EFEFEF] bg-white hover:bg-[#FAFAFA]'
              }`}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#212121]">{task.title}</p>
                <p className="mt-0.5 text-xs text-[#666666]">
                  {task.dueDate ? formatShortDate(task.dueDate) : 'Unscheduled'}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#777777]" />
            </button>
          ))}
        </div>
      ) : (
        /* Standard Task List matching exact rows in reference image */
        <ul data-testid="task-list" className="divide-y divide-[#EFEFEF]">
          {tasks.map((task) => {
            const isSelected = selectedTaskId === task.id;
            const compactDate = formatCompactDate(task.dueDate);
            const hasSubtasks = task.subtasks.length > 0;
            const hasList = Boolean(task.listName);
            const showMetaRow = Boolean(compactDate || hasSubtasks || hasList);

            // In the pic, "Consult accountant" displays "List" (yellow square) then "Subtasks" (3)
            // and "Renew driver's license" displays "22-03-22" then "1 Subtasks" then "Personal"
            return (
              <li
                key={task.id}
                data-testid="task-row"
                className={`group transition-colors ${
                  isSelected ? 'bg-[#F8F8F8]' : 'hover:bg-[#FAFAFA]'
                }`}
              >
                <div className="flex items-start justify-between gap-3 px-2 py-3.5">
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <button
                      type="button"
                      onClick={() => onToggleComplete(task)}
                      aria-label={
                        task.isCompleted
                          ? `Mark "${task.title}" as pending`
                          : `Mark "${task.title}" as completed`
                      }
                      className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border border-[#D0D0D0] bg-white transition-colors hover:border-[#888888] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#212121]"
                    >
                      {task.isCompleted && (
                        <span className="flex h-full w-full items-center justify-center rounded-[3px] bg-[#212121] text-white">
                          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectTask(task)}
                      className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#212121]"
                    >
                      <span
                        className={`block truncate text-[15px] font-medium ${
                          task.isCompleted
                            ? 'text-[#888888] line-through'
                            : 'text-[#333333]'
                        }`}
                      >
                        {task.title}
                      </span>

                      {showMetaRow && (
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#555555]">
                          {compactDate && (
                            <span className="inline-flex items-center gap-1.5 tabular-nums">
                              <CalendarX2
                                className="h-3.5 w-3.5 text-[#777777]"
                                aria-hidden="true"
                              />
                              <span>{compactDate}</span>
                            </span>
                          )}

                          {compactDate && hasSubtasks && (
                            <span aria-hidden="true" className="h-3.5 w-px bg-[#E5E5E5]" />
                          )}

                          {hasSubtasks && (
                            <span className="inline-flex items-center gap-1.5">
                              <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-[4px] bg-[#EAEAEA] px-1 text-[11px] font-semibold text-[#333333] tabular-nums">
                                {task.subtasks.length}
                              </span>
                              <span>Subtasks</span>
                            </span>
                          )}

                          {(compactDate || hasSubtasks) && hasList && (
                            <span aria-hidden="true" className="h-3.5 w-px bg-[#E5E5E5]" />
                          )}

                          {hasList && (
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                aria-hidden="true"
                                className="h-3 w-3 rounded-[3px]"
                                style={{ backgroundColor: getListColor(task.listName) }}
                              />
                              <span>{task.listName}</span>
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectTask(task)}
                    aria-label={`Open details for "${task.title}"`}
                    className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#666666] transition-colors hover:bg-[#EAEAEA] hover:text-[#212121]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
