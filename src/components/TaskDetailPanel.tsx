import React, { useEffect, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import type { Subtask, Task, TaskList } from '../shared/task.ts';
import { dateInputValueToIso, toDateInputValue } from '../utils/taskHelpers.ts';

interface TaskDetailPanelProps {
  task: Task | null;
  lists: TaskList[];
  allTags: string[];
  isSaving: boolean;
  isDeleting: boolean;
  errorMessage: string | null;
  onSaveTask: (
    taskId: string,
    updates: {
      title: string;
      description: string | null;
      listName: string | null;
      dueDate: string | null;
      tags: string[];
      subtasks: Subtask[];
    },
  ) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
}

export function TaskDetailPanel({
  task,
  lists,
  allTags,
  isSaving,
  isDeleting,
  errorMessage,
  onSaveTask,
  onDeleteTask,
}: TaskDetailPanelProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [listName, setListName] = useState<string>('');
  const [dueDateInput, setDueDateInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);

  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [isAddingTag, setIsAddingTag] = useState(false);
  const [customTagInput, setCustomTagInput] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description ?? '');
      setListName(task.listName ?? '');
      setDueDateInput(toDateInputValue(task.dueDate));
      setTags(task.tags ?? []);
      setSubtasks(task.subtasks ?? []);
      setNewSubtaskTitle('');
      setIsAddingTag(false);
      setLocalError(null);
    }
  }, [task]);

  if (!task) {
    return (
      <aside
        aria-label="Task Details"
        className="flex w-full shrink-0 flex-col items-center justify-center rounded-[16px] bg-[#F4F4F4] p-6 text-center lg:w-[350px] xl:w-[370px]"
      >
        <p className="font-display text-base font-bold text-[#2B2B2B]">Task:</p>
        <p className="mt-2 max-w-[220px] text-xs leading-relaxed text-[#777777]">
          Select any task from the list to inspect or edit its details, due date, tags, and subtasks.
        </p>
      </aside>
    );
  }

  const handleAddSubtask = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newSubtaskTitle.trim();
    if (!trimmed) return;
    const next: Subtask = {
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: trimmed,
      isCompleted: false,
    };
    setSubtasks((prev) => [...prev, next]);
    setNewSubtaskTitle('');
  };

  const handleToggleSubtask = (subId: string) => {
    setSubtasks((prev) =>
      prev.map((s) => (s.id === subId ? { ...s, isCompleted: !s.isCompleted } : s)),
    );
  };

  const handleRemoveSubtask = (subId: string) => {
    setSubtasks((prev) => prev.filter((s) => s.id !== subId));
  };

  const handleToggleTag = (tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const handleAddCustomTag = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customTagInput.trim();
    if (!trimmed) return;
    if (!tags.includes(trimmed)) {
      setTags((prev) => [...prev, trimmed]);
    }
    setCustomTagInput('');
    setIsAddingTag(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setLocalError('Task title is required.');
      return;
    }
    if (trimmedTitle.length > 100) {
      setLocalError('Task title must be 100 characters or fewer.');
      return;
    }
    setLocalError(null);

    await onSaveTask(task.id, {
      title: trimmedTitle,
      description: description.trim() ? description.trim() : null,
      listName: listName || null,
      dueDate: dateInputValueToIso(dueDateInput),
      tags,
      subtasks,
    });
  };

  const displayError = localError ?? errorMessage;
  const availableExtraTags = allTags.filter((t) => !tags.includes(t));

  return (
    <aside
      aria-label="Task Details"
      className="flex w-full shrink-0 flex-col rounded-[16px] bg-[#F4F4F4] p-5 lg:w-[350px] xl:w-[370px]"
    >
      <form onSubmit={handleSubmit} className="flex flex-1 flex-col">
        <h2 className="font-display text-[20px] font-bold text-[#2B2B2B]">Task:</h2>

        {displayError && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            {displayError}
          </div>
        )}

        {/* Title Input */}
        <div className="mt-3.5">
          <label htmlFor="detail-task-title" className="sr-only">
            Task title
          </label>
          <input
            id="detail-task-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (localError) setLocalError(null);
            }}
            maxLength={120}
            className="w-full rounded-lg border border-[#E2E2E2] bg-transparent px-3.5 py-2.5 text-sm font-medium text-[#333333] focus:border-[#BBBBBB] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Description Textarea */}
        <div className="mt-3">
          <label htmlFor="detail-task-desc" className="sr-only">
            Task description
          </label>
          <textarea
            id="detail-task-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description"
            className="w-full resize-none rounded-lg border border-[#E2E2E2] bg-transparent px-3.5 py-2.5 text-sm text-[#333333] placeholder:text-[#888888] focus:border-[#BBBBBB] focus:bg-white focus:outline-none"
          />
        </div>

        {/* List, Due Date, Tags Metadata Grid */}
        <div className="mt-4 grid grid-cols-[84px_1fr] items-center gap-y-3 text-xs">
          <label htmlFor="detail-task-list" className="font-medium text-[#444444]">
            List
          </label>
          <div>
            <select
              id="detail-task-list"
              value={listName}
              onChange={(e) => setListName(e.target.value)}
              className="h-8 rounded-md border border-[#E2E2E2] bg-transparent px-2.5 text-xs font-medium text-[#333333] focus:border-[#BBBBBB] focus:bg-white focus:outline-none"
            >
              <option value="">None</option>
              {lists.map((l) => (
                <option key={l.id} value={l.name}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          <label htmlFor="detail-task-due" className="font-medium text-[#444444]">
            Due date
          </label>
          <div>
            <input
              id="detail-task-due"
              type="date"
              value={dueDateInput}
              onChange={(e) => setDueDateInput(e.target.value)}
              className="h-8 rounded-md border border-[#E2E2E2] bg-transparent px-2.5 text-xs font-medium text-[#333333] tabular-nums focus:border-[#BBBBBB] focus:bg-white focus:outline-none"
            />
          </div>

          <span className="self-start pt-1.5 font-medium text-[#444444]">Tags</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => handleToggleTag(tag)}
                title="Click to remove tag"
                className="rounded-md bg-[#D1E8E8] px-2.5 py-1 text-xs font-semibold text-[#284545] hover:opacity-80"
              >
                {tag}
              </button>
            ))}

            {isAddingTag ? (
              <div className="flex flex-wrap items-center gap-1">
                {availableExtraTags.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      handleToggleTag(t);
                      setIsAddingTag(false);
                    }}
                    className="rounded-md border border-[#DCDCDC] bg-white px-2 py-0.5 text-[11px] font-medium text-[#333333] hover:bg-[#EAEAEA]"
                  >
                    + {t}
                  </button>
                ))}
                <input
                  type="text"
                  value={customTagInput}
                  onChange={(e) => setCustomTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomTag(e);
                    }
                  }}
                  placeholder="New tag..."
                  className="w-20 rounded border border-[#D4D4D4] bg-white px-2 py-0.5 text-[11px] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddCustomTag}
                  className="rounded bg-[#FFD43B] px-2 py-0.5 text-[11px] font-semibold text-[#212121]"
                >
                  Add
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsAddingTag(true)}
                className="inline-flex items-center gap-1 rounded-md bg-[#EAEAEA] px-2.5 py-1 text-xs font-semibold text-[#333333] transition-colors hover:bg-[#E0E0E0]"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                Add Tag
              </button>
            )}
          </div>
        </div>

        {/* Subtasks Section */}
        <div className="mt-6">
          <h3 className="font-display text-[18px] font-bold text-[#2B2B2B]">Subtasks:</h3>

          <div className="mt-2 flex items-center gap-2.5 border-b border-[#E6E6E6] py-2">
            <Plus className="h-4 w-4 shrink-0 text-[#777777]" aria-hidden="true" />
            <label htmlFor="add-subtask-input" className="sr-only">
              Add New Subtask
            </label>
            <input
              id="add-subtask-input"
              type="text"
              value={newSubtaskTitle}
              onChange={(e) => setNewSubtaskTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSubtask();
                }
              }}
              placeholder="Add New Subtask"
              className="w-full bg-transparent text-xs font-medium text-[#333333] placeholder:text-[#777777] focus:outline-none"
            />
            {newSubtaskTitle.trim().length > 0 && (
              <button
                type="button"
                onClick={() => handleAddSubtask()}
                className="rounded bg-[#EAEAEA] px-2 py-0.5 text-[11px] font-semibold text-[#212121] hover:bg-[#DCDCDC]"
              >
                Add
              </button>
            )}
          </div>

          <ul className="mt-2 divide-y divide-[#EAEAEA]">
            {subtasks.map((sub) => (
              <li key={sub.id} className="group flex items-center justify-between gap-2 py-2">
                <button
                  type="button"
                  onClick={() => handleToggleSubtask(sub.id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
                      sub.isCompleted
                        ? 'border-[#212121] bg-[#212121] text-white'
                        : 'border-[#D4D4D4] bg-white'
                    }`}
                  >
                    {sub.isCompleted && <Check className="h-3 w-3 stroke-[2.5]" />}
                  </span>
                  <span
                    className={`truncate text-xs font-medium ${
                      sub.isCompleted ? 'text-[#888888] line-through' : 'text-[#444444]'
                    }`}
                  >
                    {sub.title}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveSubtask(sub.id)}
                  aria-label={`Remove subtask ${sub.title}`}
                  className="opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 text-[#888888] hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Bottom Action Buttons */}
        <div className="mt-auto grid grid-cols-2 gap-3 pt-6">
          <button
            type="button"
            disabled={isDeleting || isSaving}
            onClick={() => void onDeleteTask(task.id)}
            className="min-h-[42px] rounded-lg border border-[#DCDCDC] bg-transparent px-4 py-2 text-sm font-semibold text-[#2B2B2B] transition-colors hover:bg-[#EAEAEA] disabled:opacity-60 whitespace-nowrap"
          >
            {isDeleting ? 'Deleting...' : 'Delete Task'}
          </button>
          <button
            type="submit"
            disabled={isSaving || isDeleting}
            className="min-h-[42px] rounded-lg bg-[#FFD43B] px-4 py-2 text-sm font-semibold text-[#212121] transition-colors hover:bg-[#FCC419] disabled:opacity-60 whitespace-nowrap"
          >
            {isSaving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>
    </aside>
  );
}
