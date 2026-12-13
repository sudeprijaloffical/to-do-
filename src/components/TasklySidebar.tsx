import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { Task } from '../shared/task.ts';
import { buildNepalCalendarCells } from '../utils/nepalTime.ts';
import { formatShortDate } from '../utils/taskHelpers.ts';
import { TaskCategoryIcon, ToDoYellowLogo } from './TasklyIcons.tsx';

export interface SelectedCalendarDate {
  year: number;
  monthIndex: number;
  day: number;
  weekdayName: string;
}

interface TasklySidebarProps {
  pinnedTasks: Task[];
  selectedDate: SelectedCalendarDate;
  nepalTodayDate: SelectedCalendarDate;
  showingAllPinned: boolean;
  onSelectDate: (next: SelectedCalendarDate) => void;
  onToggleViewAllPinned: () => void;
  onInspectTask: (task: Task) => void;
  onOpenNewPinModal: () => void;
}

export function TasklySidebar({
  pinnedTasks,
  selectedDate,
  nepalTodayDate,
  showingAllPinned,
  onSelectDate,
  onToggleViewAllPinned,
  onInspectTask,
  onOpenNewPinModal,
}: TasklySidebarProps) {
  const [twoWeeks, setTwoWeeks] = useState(true);
  const [weekOffset, setWeekOffset] = useState(0);

  const visiblePinned = showingAllPinned ? pinnedTasks : pinnedTasks.slice(0, 2);

  const { headerLabel, cells } = buildNepalCalendarCells({
    anchorYear: selectedDate.year,
    anchorMonthIndex: selectedDate.monthIndex,
    anchorDay: selectedDate.day,
    weekOffset,
    twoWeeks,
  });

  const formatPinnedTimestamp = (task: Task): string => {
    if (!task.dueDate) return 'No due date';
    const d = new Date(task.dueDate);
    if (Number.isNaN(d.getTime())) return formatShortDate(task.dueDate);
    const day = d.getUTCDate();
    const month = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
    const year = d.getUTCFullYear();
    if (task.timeLabel) {
      return `${day} ${month} ${year} - ${task.timeLabel}`;
    }
    return `${day} ${month} ${year}`;
  };

  return (
    <aside
      aria-label="Weekly Pinned and Calendar"
      className="flex w-full shrink-0 flex-col justify-between border-b border-[#EEF0F3] bg-[#F9FAFB] p-5 lg:h-full lg:w-[320px] lg:overflow-hidden lg:border-r lg:border-b-0"
    >
      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5 lg:overflow-visible">
        {/* Brand Lockup */}
        <motion.div
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="flex items-center gap-3"
        >
          <ToDoYellowLogo />
          <span className="font-display text-[19px] font-bold tracking-tight text-[#1F242D]">
            ToDo
          </span>
        </motion.div>

        {/* Weekly Pinned Header */}
        <div className="mt-5 flex items-center justify-between">
          <h2 className="font-display text-[19px] font-semibold tracking-tight text-[#1F242D]">
            Weekly Pinned
          </h2>
          <button
            type="button"
            onClick={onToggleViewAllPinned}
            className="text-xs font-medium text-[#D8A84E] transition-colors hover:text-[#B9892F] whitespace-nowrap"
          >
            {showingAllPinned ? 'Show less' : 'View all'}
          </button>
        </div>

        {/* Weekly Pinned Cards */}
        <div className="mt-3 space-y-2.5">
          <AnimatePresence initial={false}>
            {visiblePinned.map((task, idx) => {
              const isDetailed = idx === 0 || Boolean(task.description);
              return (
                <motion.button
                  key={task.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  whileHover={{ y: -2, boxShadow: '0 14px 30px rgba(15,23,42,0.06)' }}
                  whileTap={{ scale: 0.99 }}
                  transition={{ duration: 0.22 }}
                  type="button"
                  onClick={() => onInspectTask(task)}
                  className="w-full rounded-[16px] bg-white p-3.5 text-left shadow-[0_10px_28px_rgba(15,23,42,0.04)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B856]"
                >
                  <div className={`flex gap-3 ${isDetailed ? 'items-start' : 'items-center'}`}>
                    <TaskCategoryIcon iconType={task.iconType ?? 'doctor'} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p
                          className={`truncate font-semibold text-[#1F242D] ${
                            isDetailed ? 'text-[14px]' : 'text-[13px]'
                          }`}
                        >
                          {task.title}
                        </p>
                        {!isDetailed && task.dueDate && (
                          <span className="shrink-0 text-[10.5px] font-medium text-[#7C828D] tabular-nums">
                            {formatPinnedTimestamp(task)}
                          </span>
                        )}
                      </div>

                      {isDetailed && (
                        <>
                          <p className="mt-0.5 text-[11px] font-medium text-[#6C737F] tabular-nums">
                            {formatPinnedTimestamp(task)}
                          </p>
                          {task.listName && (
                            <span className="mt-1.5 inline-block rounded-full bg-[#E9B949] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                              {task.listName}
                            </span>
                          )}
                          {task.description && (
                            <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-[#7C828D]">
                              {task.description}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>

          {/* Add New Weekly Pin */}
          <motion.button
            type="button"
            whileHover={{ y: -1, backgroundColor: '#FFFDF6' }}
            whileTap={{ scale: 0.985 }}
            onClick={onOpenNewPinModal}
            className="flex w-full items-center gap-3 rounded-[16px] bg-white p-3 text-left shadow-[0_8px_24px_rgba(15,23,42,0.03)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B856]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#F7D166] text-white">
              <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
            </span>
            <span className="text-[13px] font-semibold text-[#1F242D]">
              Add new weekly pin
            </span>
          </motion.button>
        </div>
      </div>

      {/* Mini Calendar Widget (Auto Nepali Date) */}
      <div className="mt-4 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-[17px] font-semibold text-[#1F242D]">
              {headerLabel}
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setWeekOffset((w) => w - 1)}
                aria-label="Previous week"
                className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#8C939E] shadow-xs transition-colors hover:text-[#1F242D]"
              >
                <ChevronLeft className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setWeekOffset((w) => w + 1)}
                aria-label="Next week"
                className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#8C939E] shadow-xs transition-colors hover:text-[#1F242D]"
              >
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setTwoWeeks((v) => !v)}
            className="text-xs font-medium text-[#D8A84E] hover:text-[#B9892F] whitespace-nowrap"
          >
            {twoWeeks ? 'Two weeks' : 'One week'}
          </button>
        </div>

        <div className="mt-2.5 rounded-[16px] bg-white p-3.5 shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-[#D8A84E]">
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
            <span>Sun</span>
          </div>
          <div className="mt-2 grid grid-cols-7 gap-y-1.5 text-center">
            {cells.map((cell) => {
              const isSelected =
                cell.year === selectedDate.year &&
                cell.monthIndex === selectedDate.monthIndex &&
                cell.day === selectedDate.day;
              const isToday =
                cell.year === nepalTodayDate.year &&
                cell.monthIndex === nepalTodayDate.monthIndex &&
                cell.day === nepalTodayDate.day;

              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => {
                    setWeekOffset(0);
                    onSelectDate({
                      year: cell.year,
                      monthIndex: cell.monthIndex,
                      day: cell.day,
                      weekdayName: cell.weekdayName,
                    });
                  }}
                  aria-label={`${cell.weekdayName}, ${cell.day}`}
                  aria-pressed={isSelected}
                  className={`relative mx-auto flex h-7 w-7 items-center justify-center rounded-full text-xs tabular-nums transition-colors ${
                    isSelected
                      ? 'font-semibold text-white'
                      : !cell.isCurrentMonth
                        ? 'text-[#B5BBC4] hover:bg-[#F5F6F8]'
                        : isToday
                          ? 'font-semibold text-[#D8A84E] ring-1 ring-[#F7D166] hover:bg-[#FFFDF4]'
                          : 'font-medium text-[#2C323B] hover:bg-[#F5F6F8]'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="calendar-selected-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                      className="absolute inset-0 rounded-full bg-[#F7D166] shadow-[0_4px_10px_rgba(247,209,102,0.45)]"
                    />
                  )}
                  <span className="relative z-10">{cell.day}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
}
