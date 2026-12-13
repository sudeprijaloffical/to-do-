import React, { useEffect, useRef, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { Task, TaskList } from '../shared/task.ts';
import { getNepalNowParts } from '../utils/nepalTime.ts';
import { dateInputValueToIso, toDateInputValue } from '../utils/taskHelpers.ts';

interface TaskEditorModalProps {
  isOpen: boolean;
  editingTask: Task | null;
  defaultPinned: boolean;
  lists: TaskList[];
  isSubmitting: boolean;
  serverError: string | null;
  onClose: () => void;
  onSave: (values: {
    title: string;
    description: string | null;
    dueDate: string | null;
    isCompleted: boolean;
    listName: string | null;
    isPinned: boolean;
    timeLabel: string | null;
    iconType: string | null;
  }) => Promise<void>;
  onDelete?: (taskId: string) => Promise<void>;
}

const ICON_OPTIONS = [
  { value: 'work', label: 'Work' },
  { value: 'alarm', label: 'Morning' },
  { value: 'yoga', label: 'Mindfulness' },
  { value: 'workout', label: 'Workout' },
  { value: 'meeting', label: 'Meeting' },
  { value: 'sushi', label: 'Lunch / Social' },
  { value: 'doctor', label: 'Health' },
  { value: 'party', label: 'Event' },
];

export function TaskEditorModal({
  isOpen,
  editingTask,
  defaultPinned,
  lists,
  isSubmitting,
  serverError,
  onClose,
  onSave,
  onDelete,
}: TaskEditorModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [timeLabel, setTimeLabel] = useState('');
  const [listName, setListName] = useState('');
  const [iconType, setIconType] = useState('work');
  const [isCompleted, setIsCompleted] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      const nptToday = getNepalNowParts().dateInputValue;
      setTitle(editingTask ? editingTask.title : '');
      setDescription(editingTask?.description ?? '');
      setDueDate(editingTask ? toDateInputValue(editingTask.dueDate) : nptToday);
      setTimeLabel(editingTask?.timeLabel ?? '3:00 PM');
      setListName(editingTask?.listName ?? 'Personal');
      setIconType(editingTask?.iconType ?? (defaultPinned ? 'doctor' : 'work'));
      setIsCompleted(editingTask ? editingTask.isCompleted : false);
      setIsPinned(editingTask ? editingTask.isPinned : defaultPinned);
      setValidationError(null);
      requestAnimationFrame(() => titleRef.current?.focus());
    }
  }, [isOpen, editingTask, defaultPinned]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isSubmitting, onClose]);

  const trimmedLen = title.trim().length;
  const activeError = validationError ?? serverError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setValidationError('Task title is required and cannot be blank.');
      return;
    }
    if (trimmed.length > 100) {
      setValidationError('Task title must be 100 characters or fewer.');
      return;
    }
    setValidationError(null);

    await onSave({
      title: trimmed,
      description: description.trim() ? description.trim() : null,
      dueDate: dateInputValueToIso(dueDate),
      isCompleted,
      listName: listName || null,
      isPinned,
      timeLabel: timeLabel.trim() ? timeLabel.trim() : null,
      iconType,
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F242D]/35 p-4 backdrop-blur-[1px]"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSubmitting) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="task-editor-title"
            className="w-full max-w-lg rounded-[22px] bg-white p-6 shadow-2xl"
          >
        <div className="flex items-center justify-between border-b border-[#F0F2F5] pb-4">
          <div>
            <h2
              id="task-editor-title"
              className="font-display text-lg font-semibold text-[#1F242D]"
            >
              {editingTask ? 'Edit Task' : isPinned ? 'New Weekly Pin' : 'New Schedule Task'}
            </h2>
            <p className="mt-0.5 font-mono text-[11px] text-[#8C939E]">
              {editingTask
                ? `PATCH /api/tasks/${editingTask.id.slice(0, 8)}`
                : 'POST /api/tasks'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close task dialog"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F6F8] text-[#6C737F] hover:text-[#1F242D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {activeError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
            >
              {activeError}
            </div>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="task-title-field" className="text-xs font-semibold text-[#1F242D]">
                Title <span className="text-red-500">*</span>
              </label>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  trimmedLen > 100 ? 'font-semibold text-red-600' : 'text-[#8C939E]'
                }`}
              >
                {trimmedLen} / 100
              </span>
            </div>
            <input
              ref={titleRef}
              id="task-title-field"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="e.g., Design system sync"
              maxLength={140}
              className="w-full rounded-xl border border-[#E5E8ED] bg-[#FAFBFB] px-3.5 py-2.5 text-sm text-[#1F242D] focus:border-[#E5B856] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="task-desc-field" className="mb-1 block text-xs font-semibold text-[#1F242D]">
              Description <span className="font-normal text-[#8C939E]">(optional)</span>
            </label>
            <textarea
              id="task-desc-field"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Details or bullet notes (one per line)..."
              className="w-full rounded-xl border border-[#E5E8ED] bg-[#FAFBFB] px-3.5 py-2.5 text-sm text-[#1F242D] focus:border-[#E5B856] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="task-date-field" className="mb-1 block text-xs font-semibold text-[#1F242D]">
                Due Date
              </label>
              <input
                id="task-date-field"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl border border-[#E5E8ED] bg-[#FAFBFB] px-3 py-2 text-xs text-[#1F242D] focus:border-[#E5B856] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="task-time-field" className="mb-1 block text-xs font-semibold text-[#1F242D]">
                Time Label
              </label>
              <input
                id="task-time-field"
                type="text"
                value={timeLabel}
                onChange={(e) => setTimeLabel(e.target.value)}
                placeholder="e.g., 3:30 PM"
                className="w-full rounded-xl border border-[#E5E8ED] bg-[#FAFBFB] px-3 py-2 text-xs text-[#1F242D] focus:border-[#E5B856] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="task-list-field" className="mb-1 block text-xs font-semibold text-[#1F242D]">
                Category List
              </label>
              <select
                id="task-list-field"
                value={listName}
                onChange={(e) => setListName(e.target.value)}
                className="w-full rounded-xl border border-[#E5E8ED] bg-[#FAFBFB] px-3 py-2 text-xs text-[#1F242D] focus:border-[#E5B856] focus:bg-white focus:outline-none"
              >
                <option value="">None</option>
                {lists.map((l) => (
                  <option key={l.id} value={l.name}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-icon-field" className="mb-1 block text-xs font-semibold text-[#1F242D]">
                Icon
              </label>
              <select
                id="task-icon-field"
                value={iconType}
                onChange={(e) => setIconType(e.target.value)}
                className="w-full rounded-xl border border-[#E5E8ED] bg-[#FAFBFB] px-3 py-2 text-xs text-[#1F242D] focus:border-[#E5B856] focus:bg-white focus:outline-none"
              >
                {ICON_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#1F242D]">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="h-4 w-4 rounded border-[#D5DAE0] text-[#E5B856] focus:ring-[#E5B856]"
              />
              <span>Pin to Weekly Pinned</span>
            </label>

            {editingTask && (
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#1F242D]">
                <input
                  type="checkbox"
                  checked={isCompleted}
                  onChange={(e) => setIsCompleted(e.target.checked)}
                  className="h-4 w-4 rounded border-[#D5DAE0] text-[#E5B856] focus:ring-[#E5B856]"
                />
                <span>Completed</span>
              </label>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[#F0F2F5] pt-4">
            {editingTask && onDelete ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => void onDelete(editingTask.id)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Task
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="min-h-[40px] rounded-xl bg-[#F5F6F8] px-4 py-2 text-xs font-semibold text-[#4A505B] hover:bg-[#EAECEF]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="min-h-[40px] rounded-xl bg-[#F7D166] px-5 py-2 text-xs font-semibold text-[#1F242D] shadow-[0_6px_14px_rgba(247,209,102,0.35)] hover:bg-[#F3C84F] disabled:opacity-60"
              >
                {isSubmitting ? 'Saving...' : editingTask ? 'Save changes' : 'Create Task'}
              </button>
            </div>
          </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
