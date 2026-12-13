import React from 'react';
import { Check, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { Task } from '../shared/task.ts';
import { addDaysToCalendarDate } from '../utils/nepalTime.ts';
import type { TaskFilter } from '../utils/taskHelpers.ts';
import { AttendeeAvatars, TaskCategoryIcon } from './TasklyIcons.tsx';
import type { SelectedCalendarDate } from './TasklySidebar.tsx';

interface TasklyScheduleProps {
  tasks: Task[];
  selectedDate: SelectedCalendarDate;
  nepalTodayDate: SelectedCalendarDate;
  filter: TaskFilter;
  isLoading: boolean;
  error: string | null;
  onChangeDate: (nextDate: SelectedCalendarDate) => void;
  onFilterChange: (nextFilter: TaskFilter) => void;
  onToggleComplete: (task: Task) => void;
  onSelectTask: (task: Task) => void;
  onOpenNewTask: () => void;
  onRetry: () => void;
}

export function TasklySchedule({
  tasks,
  selectedDate,
  nepalTodayDate,
  filter,
  isLoading,
  error,
  onChangeDate,
  onFilterChange,
  onToggleComplete,
  onSelectTask,
  onOpenNewTask,
  onRetry,
}: TasklyScheduleProps) {
  const isViewingToday =
    selectedDate.year === nepalTodayDate.year &&
    selectedDate.monthIndex === nepalTodayDate.monthIndex &&
    selectedDate.day === nepalTodayDate.day;

  const stepDay = (delta: number) => {
    const next = addDaysToCalendarDate(
      selectedDate.year,
      selectedDate.monthIndex,
      selectedDate.day,
      delta,
    );
    onChangeDate(next);
  };

  return (
    <main className="flex min-w-0 flex-1 flex-col bg-white px-5 py-5 sm:px-8 lg:h-full lg:min-h-0 lg:overflow-hidden">
      {/* Header Row: "Today's schedule / Sunday 13 < >" + Animated Yellow "+" button */}
      <div className="flex shrink-0 items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] leading-tight font-semibold tracking-tight text-[#1F242D]">
            Today&apos;s schedule
          </h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-3">
            <motion.span
              key={`${selectedDate.year}-${selectedDate.monthIndex}-${selectedDate.day}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="font-display text-[24px] leading-tight font-normal text-[#E5B856]"
            >
              {selectedDate.weekdayName} {selectedDate.day}
            </motion.span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => stepDay(-1)}
                aria-label="Previous day"
                className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#F5F6F8] text-[#8C939E] transition-colors hover:bg-[#EAECEF] hover:text-[#1F242D]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => stepDay(1)}
                aria-label="Next day"
                className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#F5F6F8] text-[#8C939E] transition-colors hover:bg-[#EAECEF] hover:text-[#1F242D]"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              {!isViewingToday && (
                <button
                  type="button"
                  onClick={() => onChangeDate(nepalTodayDate)}
                  className="ml-1 rounded-full bg-[#FFF8E1] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#C9962B] transition-colors hover:bg-[#FDEFC4]"
                >
                  Today (NPT)
                </button>
              )}
            </div>
          </div>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.07, rotate: 90 }}
          whileTap={{ scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 360, damping: 20 }}
          onClick={onOpenNewTask}
          aria-label="Add new schedule task"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] bg-[#F7D166] text-white shadow-[0_12px_24px_rgba(247,209,102,0.4)] hover:bg-[#F3C84F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B856]"
        >
          <Plus className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
        </motion.button>
      </div>

      {/* Subtle REST Query Filter Strip (All / Pending / Completed -> GET /api/tasks?completed=...) */}
      <div className="mt-3 flex shrink-0 items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Filter schedule tasks"
          className="inline-flex items-center gap-1 rounded-full bg-[#F7F8FA] p-1"
        >
          {(
            [
              { id: 'all', label: 'All' },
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
                className={`relative rounded-full px-3 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  active ? 'text-[#1F242D]' : 'text-[#8C939E] hover:text-[#1F242D]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="schedule-filter-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white shadow-xs"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
        <span className="text-[11px] font-medium text-[#9CA3AF] tabular-nums">
          {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex shrink-0 items-center justify-between rounded-[14px] border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={onRetry}
            className="rounded-md bg-white px-2.5 py-1 font-semibold text-red-700 shadow-xs hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      )}

      {/* Timeline Task List */}
      <div className="mt-3.5 min-h-0 flex-1 lg:overflow-y-auto lg:pr-0.5">
        {isLoading ? (
          <div aria-busy="true" aria-label="Loading schedule" className="space-y-2.5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-[16px] bg-[#FAFBFB]" />
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center rounded-[18px] border border-dashed border-[#E5E8ED] py-14 text-center"
          >
            <p className="text-sm font-semibold text-[#1F242D]">No tasks scheduled</p>
            <p className="mt-1 text-xs text-[#8C939E]">
              Click the yellow + button to add a task via POST /api/tasks.
            </p>
          </motion.div>
        ) : (
          <ul data-testid="task-list" className="space-y-2.5">
            <AnimatePresence initial={false}>
              {tasks.map((task, idx) => {
                const isYellowCard = task.isCompleted;
                const isNextPending =
                  !task.isCompleted &&
                  tasks.findIndex((t) => !t.isCompleted) === idx;
                const lines = task.description
                  ? task.description.split('\n').filter(Boolean)
                  : [];
                const isBulletList = lines.length > 1;

                return (
                  <motion.li
                    key={task.id}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{
                      duration: 0.24,
                      delay: Math.min(idx * 0.04, 0.24),
                      ease: 'easeOut',
                    }}
                    data-testid="task-row"
                    className="flex items-stretch gap-3"
                  >
                    {/* Left Timeline Marker Column */}
                    <div className="flex w-5 shrink-0 flex-col items-center pt-3">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.85 }}
                        onClick={() => onToggleComplete(task)}
                        aria-label={
                          task.isCompleted
                            ? `Mark "${task.title}" as pending`
                            : `Mark "${task.title}" as completed`
                        }
                        className="flex h-6 w-6 items-center justify-center rounded-full transition-colors hover:bg-[#FAF6E8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B856]"
                      >
                        {task.isCompleted ? (
                          <motion.span
                            initial={{ scale: 0.5, rotate: -20 }}
                            animate={{ scale: 1, rotate: 0 }}
                            transition={{ type: 'spring', stiffness: 450, damping: 20 }}
                          >
                            <Check
                              className="h-3.5 w-3.5 stroke-[2.5] text-[#E5B856]"
                              aria-hidden="true"
                            />
                          </motion.span>
                        ) : (
                          <span
                            aria-hidden="true"
                            className={`h-[2px] w-2.5 rounded-full ${
                              isNextPending ? 'bg-[#E5B856]' : 'bg-[#D5DAE0]'
                            }`}
                          />
                        )}
                      </motion.button>
                      {idx < tasks.length - 1 && (
                        <div className="mt-1.5 flex flex-1 flex-col items-center justify-around py-0.5">
                          <span className="h-[1px] w-1.5 bg-[#E6E9EE]" />
                          <span className="h-[1px] w-1.5 bg-[#E6E9EE]" />
                        </div>
                      )}
                    </div>

                    {/* Task Card */}
                    <motion.button
                      type="button"
                      whileHover={{ x: 3 }}
                      whileTap={{ scale: 0.995 }}
                      transition={{ duration: 0.16 }}
                      onClick={() => onSelectTask(task)}
                      className={`flex-1 rounded-[16px] px-4 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B856] ${
                        isYellowCard
                          ? 'bg-[#F6CF69] text-[#1F242D] shadow-[0_8px_20px_rgba(246,207,105,0.28)] hover:bg-[#F3C857]'
                          : 'bg-[#FAFBFB] text-[#1F242D] hover:bg-[#F2F4F7]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3.5">
                          <TaskCategoryIcon
                            iconType={task.iconType}
                            isHighlighted={isYellowCard}
                          />

                          <div className="min-w-0 pt-0.5">
                            <p className="text-[14px] font-semibold text-[#1F242D]">
                              {task.title}
                            </p>

                            {lines.length > 0 && (
                              <div className="mt-1 space-y-0.5 text-[11px] leading-snug text-[#7C828D]">
                                {isBulletList ? (
                                  lines.map((line, i) => (
                                    <p key={i} className="flex items-center gap-1.5">
                                      <span aria-hidden="true">•</span>
                                      <span>{line}</span>
                                    </p>
                                  ))
                                ) : (
                                  <p>{lines[0]}</p>
                                )}
                              </div>
                            )}

                            {task.attendeesCount > 0 && (
                              <AttendeeAvatars count={task.attendeesCount} />
                            )}
                          </div>
                        </div>

                        {(task.timeLabel || task.endTimeLabel) && (
                          <div className="shrink-0 pt-1 text-right text-[11px] font-medium text-[#4A505B] tabular-nums">
                            {task.timeLabel && <p>{task.timeLabel}</p>}
                            {task.endTimeLabel && (
                              <p className="mt-0.5 text-[#7C828D]">{task.endTimeLabel}</p>
                            )}
                          </div>
                        )}
                      </div>
                    </motion.button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </main>
  );
}
