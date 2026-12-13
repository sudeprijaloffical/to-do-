import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { SettingsModal } from './components/SettingsModal.tsx';
import { TaskEditorModal } from './components/TaskEditorModal.tsx';
import { TasklySchedule } from './components/TasklySchedule.tsx';
import { type SelectedCalendarDate, TasklySidebar } from './components/TasklySidebar.tsx';
import { TasklyWidgets } from './components/TasklyWidgets.tsx';
import type { Task, TaskList } from './shared/task.ts';
import { getNepalNowParts } from './utils/nepalTime.ts';
import {
  ApiClientError,
  createTask,
  deleteTask,
  fetchTaskById,
  fetchTaskLists,
  fetchTasks,
  patchTask,
  subscribeHttpTraces,
  type HttpTraceEntry,
} from './utils/taskApi.ts';
import type { TaskFilter } from './utils/taskHelpers.ts';

function parseScheduleMinutes(timeLabel: string | null): number {
  if (!timeLabel) return Number.MAX_SAFE_INTEGER;
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(timeLabel.trim());
  if (!match) return Number.MAX_SAFE_INTEGER;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const meridiem = match[3].toUpperCase();
  if (meridiem === 'PM' && hour !== 12) hour += 12;
  if (meridiem === 'AM' && hour === 12) hour = 12;
  return hour * 60 + minute;
}

function getInitialNepalDate(): SelectedCalendarDate {
  const parts = getNepalNowParts();
  return {
    year: parts.year,
    monthIndex: parts.monthIndex,
    day: parts.day,
    weekdayName: parts.weekdayName,
  };
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [lists, setLists] = useState<TaskList[]>([]);
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [nepalTodayDate, setNepalTodayDate] = useState<SelectedCalendarDate>(() =>
    getInitialNepalDate(),
  );
  const [selectedDate, setSelectedDate] = useState<SelectedCalendarDate>(() =>
    getInitialNepalDate(),
  );
  const [showingAllPinned, setShowingAllPinned] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultPinnedModal, setDefaultPinnedModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [traces, setTraces] = useState<HttpTraceEntry[]>([]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const latest = getInitialNepalDate();
      setNepalTodayDate((prev) =>
        prev.day === latest.day &&
        prev.monthIndex === latest.monthIndex &&
        prev.year === latest.year
          ? prev
          : latest,
      );
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    return subscribeHttpTraces((entry) => {
      setTraces((prev) => [entry, ...prev].slice(0, 40));
    });
  }, []);

  const loadData = useCallback(async (currentFilter: TaskFilter) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [fetchedTasks, fetchedLists] = await Promise.all([
        fetchTasks(currentFilter),
        fetchTaskLists(),
      ]);
      setTasks(fetchedTasks);
      setLists(fetchedLists);
    } catch (err) {
      setLoadError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to load schedule from REST API.',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(filter);
  }, [filter, loadData]);

  const pinnedTasks = useMemo(() => {
    return tasks
      .filter((t) => t.isPinned)
      .sort((a, b) => {
        const dueA = a.dueDate ? Date.parse(a.dueDate) : Number.MAX_SAFE_INTEGER;
        const dueB = b.dueDate ? Date.parse(b.dueDate) : Number.MAX_SAFE_INTEGER;
        if (dueA !== dueB) return dueA - dueB;
        return Date.parse(a.createdAt) - Date.parse(b.createdAt);
      });
  }, [tasks]);

  const scheduleTasks = useMemo(() => {
    const nonPinned = tasks.filter((t) => !t.isPinned);
    return [...nonPinned].sort((a, b) => {
      const minA = parseScheduleMinutes(a.timeLabel);
      const minB = parseScheduleMinutes(b.timeLabel);
      if (minA !== minB) return minA - minB;
      return Date.parse(a.createdAt) - Date.parse(b.createdAt);
    });
  }, [tasks]);

  const handleOpenNewScheduleTask = () => {
    setEditingTask(null);
    setDefaultPinnedModal(false);
    setEditorError(null);
    setIsEditorOpen(true);
  };

  const handleOpenNewPinModal = () => {
    setEditingTask(null);
    setDefaultPinnedModal(true);
    setEditorError(null);
    setIsEditorOpen(true);
  };

  const handleInspectOrEditTask = async (task: Task) => {
    setEditingTask(task);
    setDefaultPinnedModal(task.isPinned);
    setEditorError(null);
    setIsEditorOpen(true);
    try {
      const fresh = await fetchTaskById(task.id);
      setEditingTask(fresh);
    } catch {
      // Keep local task if transient fetch fails
    }
  };

  const handleToggleComplete = async (task: Task) => {
    try {
      const updated = await patchTask(task.id, { isCompleted: !task.isCompleted });
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      if (filter !== 'all') {
        void loadData(filter);
      }
    } catch (err) {
      setLoadError(
        err instanceof ApiClientError ? err.message : 'Unable to update task status.',
      );
    }
  };

  const handleSaveTask = async (values: {
    title: string;
    description: string | null;
    dueDate: string | null;
    isCompleted: boolean;
    listName: string | null;
    isPinned: boolean;
    timeLabel: string | null;
    iconType: string | null;
  }) => {
    setIsSubmitting(true);
    setEditorError(null);
    try {
      if (editingTask) {
        await patchTask(editingTask.id, values);
      } else {
        await createTask({
          ...values,
          bucket: values.isPinned ? 'upcoming' : 'today',
        });
      }
      setIsEditorOpen(false);
      await loadData(filter);
    } catch (err) {
      setEditorError(
        err instanceof ApiClientError ? err.message : 'Unable to save task.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    setIsSubmitting(true);
    setEditorError(null);
    try {
      await deleteTask(taskId);
      setIsEditorOpen(false);
      await loadData(filter);
    } catch (err) {
      setEditorError(
        err instanceof ApiClientError ? err.message : 'Unable to delete task.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen w-full bg-white lg:h-screen lg:overflow-hidden">
        <div className="flex min-h-screen w-full flex-col bg-white lg:h-full lg:flex-row lg:overflow-hidden">
          <TasklySidebar
            pinnedTasks={pinnedTasks}
            selectedDate={selectedDate}
            nepalTodayDate={nepalTodayDate}
            showingAllPinned={showingAllPinned}
            onSelectDate={setSelectedDate}
            onToggleViewAllPinned={() => setShowingAllPinned((v) => !v)}
            onInspectTask={(t) => void handleInspectOrEditTask(t)}
            onOpenNewPinModal={handleOpenNewPinModal}
          />

          <TasklySchedule
            tasks={scheduleTasks}
            selectedDate={selectedDate}
            nepalTodayDate={nepalTodayDate}
            filter={filter}
            isLoading={isLoading}
            error={loadError}
            onChangeDate={setSelectedDate}
            onFilterChange={setFilter}
            onToggleComplete={(t) => void handleToggleComplete(t)}
            onSelectTask={(t) => void handleInspectOrEditTask(t)}
            onOpenNewTask={handleOpenNewScheduleTask}
            onRetry={() => void loadData(filter)}
          />

          <TasklyWidgets onOpenSettings={() => setIsSettingsOpen(true)} />
        </div>

        <TaskEditorModal
          isOpen={isEditorOpen}
          editingTask={editingTask}
          defaultPinned={defaultPinnedModal}
          lists={lists}
          isSubmitting={isSubmitting}
          serverError={editorError}
          onClose={() => setIsEditorOpen(false)}
          onSave={handleSaveTask}
          onDelete={handleDeleteTask}
        />

        <SettingsModal
          isOpen={isSettingsOpen}
          sampleTaskId={tasks[0]?.id ?? null}
          traces={traces}
          onClose={() => setIsSettingsOpen(false)}
          onDataMutated={() => void loadData(filter)}
        />
      </div>
    </MotionConfig>
  );
}
