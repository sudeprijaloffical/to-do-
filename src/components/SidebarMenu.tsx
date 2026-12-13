import React, { useState } from 'react';
import {
  Calendar,
  ChevronsRight,
  ListTodo,
  LogOut,
  Menu,
  Plus,
  Search,
  SlidersHorizontal,
  StickyNote,
} from 'lucide-react';
import type { Task, TaskList } from '../shared/task.ts';

export type ActiveNavView =
  | { type: 'bucket'; value: 'upcoming' | 'today' }
  | { type: 'calendar' }
  | { type: 'sticky' }
  | { type: 'list'; value: string }
  | { type: 'tag'; value: string };

interface SidebarMenuProps {
  tasks: Task[];
  lists: TaskList[];
  allTags: string[];
  activeView: ActiveNavView;
  searchQuery: string;
  isCollapsedMobile: boolean;
  onToggleMobileMenu: () => void;
  onSearchChange: (q: string) => void;
  onSelectView: (view: ActiveNavView) => void;
  onCreateList: (name: string, color: string) => Promise<void>;
  onAddTag: (tagName: string) => void;
  onOpenSettings: () => void;
  onSignOutReset: () => void;
}

const LIST_COLORS = ['#FF6B6B', '#64D2FF', '#FFD43B', '#51CF66', '#9775FA'];

function getTagChipColor(index: number): string {
  if (index % 3 === 0) return 'bg-[#D1E8E8] text-[#284545]';
  if (index % 3 === 1) return 'bg-[#F5DADA] text-[#4E2D2D]';
  return 'bg-[#E5E7EB] text-[#333333]';
}

export function SidebarMenu({
  tasks,
  lists,
  allTags,
  activeView,
  searchQuery,
  isCollapsedMobile,
  onToggleMobileMenu,
  onSearchChange,
  onSelectView,
  onCreateList,
  onAddTag,
  onOpenSettings,
  onSignOutReset,
}: SidebarMenuProps) {
  const [isAddingList, setIsAddingList] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newListColor, setNewListColor] = useState(LIST_COLORS[0]);

  const [isAddingTag, setIsAddingTag] = useState(false);
  const [newTagName, setNewTagName] = useState('');

  const todayCount = tasks.filter((t) => t.bucket === 'today').length;
  const upcomingCount = tasks.filter(
    (t) => t.bucket === 'today' || t.bucket === 'upcoming',
  ).length;

  const handleCreateListSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newListName.trim();
    if (!trimmed) return;
    await onCreateList(trimmed, newListColor);
    setNewListName('');
    setIsAddingList(false);
  };

  const handleCreateTagSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTagName.trim();
    if (!trimmed) return;
    onAddTag(trimmed);
    setNewTagName('');
    setIsAddingTag(false);
  };

  return (
    <aside
      aria-label="Sidebar Menu"
      className="flex w-full shrink-0 flex-col rounded-[16px] bg-[#F4F4F4] p-4 lg:w-[260px]"
    >
      {/* Top Menu Header */}
      <div className="flex items-center justify-between">
        <span className="font-display text-[20px] font-bold tracking-tight text-[#2B2B2B]">
          Menu
        </span>
        <button
          type="button"
          onClick={onToggleMobileMenu}
          aria-label="Toggle navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#555555] transition-colors hover:bg-[#EAEAEA] hover:text-[#212121] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#212121]"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Collapsible body on narrow screens when toggled */}
      <div className={`${isCollapsedMobile ? 'hidden lg:flex' : 'flex'} mt-3.5 flex-1 flex-col`}>
        {/* Search Input */}
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777777]"
          />
          <label htmlFor="sidebar-search" className="sr-only">
            Search tasks
          </label>
          <input
            id="sidebar-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search"
            className="h-9 w-full rounded-lg border border-[#E5E5E5] bg-transparent pl-9 pr-3 text-sm text-[#333333] placeholder:text-[#888888] focus:border-[#BBBBBB] focus:bg-white focus:outline-none"
          />
        </div>

        {/* TASKS Section */}
        <div className="mt-5">
          <p className="px-2 text-[11px] font-bold tracking-wider text-[#555555] uppercase">
            Tasks
          </p>
          <nav aria-label="Task views" className="mt-2 space-y-0.5">
            <button
              type="button"
              onClick={() => onSelectView({ type: 'bucket', value: 'upcoming' })}
              className={`flex h-9 w-full items-center justify-between rounded-lg px-2.5 text-sm transition-colors ${
                activeView.type === 'bucket' && activeView.value === 'upcoming'
                  ? 'bg-[#EAEAEA] font-semibold text-[#212121]'
                  : 'font-medium text-[#444444] hover:bg-[#EBEBEB]'
              }`}
            >
              <span className="flex items-center gap-3">
                <ChevronsRight className="h-4 w-4 text-[#666666]" aria-hidden="true" />
                <span>Upcoming</span>
              </span>
              <span
                className={`rounded px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                  activeView.type === 'bucket' && activeView.value === 'upcoming'
                    ? 'bg-white text-[#212121]'
                    : 'bg-[#EAEAEA] text-[#444444]'
                }`}
              >
                {upcomingCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectView({ type: 'bucket', value: 'today' })}
              className={`flex h-9 w-full items-center justify-between rounded-lg px-2.5 text-sm transition-colors ${
                activeView.type === 'bucket' && activeView.value === 'today'
                  ? 'bg-[#EAEAEA] font-semibold text-[#212121]'
                  : 'font-medium text-[#444444] hover:bg-[#EBEBEB]'
              }`}
            >
              <span className="flex items-center gap-3">
                <ListTodo className="h-4 w-4 text-[#555555]" aria-hidden="true" />
                <span>Today</span>
              </span>
              <span
                className={`rounded px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                  activeView.type === 'bucket' && activeView.value === 'today'
                    ? 'bg-white text-[#212121]'
                    : 'bg-[#EAEAEA] text-[#444444]'
                }`}
              >
                {todayCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectView({ type: 'calendar' })}
              className={`flex h-9 w-full items-center gap-3 rounded-lg px-2.5 text-sm transition-colors ${
                activeView.type === 'calendar'
                  ? 'bg-[#EAEAEA] font-semibold text-[#212121]'
                  : 'font-medium text-[#444444] hover:bg-[#EBEBEB]'
              }`}
            >
              <Calendar className="h-4 w-4 text-[#666666]" aria-hidden="true" />
              <span>Calendar</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectView({ type: 'sticky' })}
              className={`flex h-9 w-full items-center gap-3 rounded-lg px-2.5 text-sm transition-colors ${
                activeView.type === 'sticky'
                  ? 'bg-[#EAEAEA] font-semibold text-[#212121]'
                  : 'font-medium text-[#444444] hover:bg-[#EBEBEB]'
              }`}
            >
              <StickyNote className="h-4 w-4 text-[#666666]" aria-hidden="true" />
              <span>Sticky Wall</span>
            </button>
          </nav>
        </div>

        <hr className="my-4 border-t border-[#E6E6E6]" />

        {/* LISTS Section */}
        <div>
          <p className="px-2 text-[11px] font-bold tracking-wider text-[#555555] uppercase">
            Lists
          </p>
          <nav aria-label="Task lists" className="mt-2 space-y-0.5">
            {lists.map((list) => {
              const count = tasks.filter((t) => t.listName === list.name).length;
              const isActive =
                activeView.type === 'list' && activeView.value === list.name;
              return (
                <button
                  key={list.id}
                  type="button"
                  onClick={() => onSelectView({ type: 'list', value: list.name })}
                  className={`flex h-9 w-full items-center justify-between rounded-lg px-2.5 text-sm transition-colors ${
                    isActive
                      ? 'bg-[#EAEAEA] font-semibold text-[#212121]'
                      : 'font-medium text-[#444444] hover:bg-[#EBEBEB]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0 rounded-[4px]"
                      style={{ backgroundColor: list.color }}
                    />
                    <span className="truncate">{list.name}</span>
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                      isActive
                        ? 'bg-white text-[#212121]'
                        : 'bg-[#EAEAEA] text-[#444444]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}

            {isAddingList ? (
              <form onSubmit={handleCreateListSubmit} className="mt-2 space-y-2 rounded-lg border border-[#E0E0E0] bg-white p-2.5">
                <input
                  type="text"
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  placeholder="List name..."
                  maxLength={30}
                  autoFocus
                  className="w-full rounded border border-[#E5E5E5] px-2.5 py-1.5 text-xs text-[#212121] focus:border-[#999999] focus:outline-none"
                />
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    {LIST_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setNewListColor(color)}
                        aria-label={`Select color ${color}`}
                        className={`h-4 w-4 rounded-[3px] ${
                          newListColor === color ? 'ring-2 ring-[#212121] ring-offset-1' : ''
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsAddingList(false)}
                      className="rounded px-2 py-1 text-[11px] font-medium text-[#666666] hover:bg-[#F4F4F4]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded bg-[#FFD43B] px-2.5 py-1 text-[11px] font-semibold text-[#212121] hover:bg-[#FCC419]"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setIsAddingList(true)}
                className="flex h-9 w-full items-center gap-3 rounded-lg px-2.5 text-sm font-medium text-[#555555] transition-colors hover:bg-[#EBEBEB] hover:text-[#212121]"
              >
                <Plus className="h-4 w-4 text-[#666666]" aria-hidden="true" />
                <span>Add New List</span>
              </button>
            )}
          </nav>
        </div>

        <hr className="my-4 border-t border-[#E6E6E6]" />

        {/* TAGS Section */}
        <div>
          <p className="px-2 text-[11px] font-bold tracking-wider text-[#555555] uppercase">
            Tags
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5 px-1">
            {allTags.map((tag, idx) => {
              const isActive = activeView.type === 'tag' && activeView.value === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onSelectView({ type: 'tag', value: tag })}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-all whitespace-nowrap ${getTagChipColor(
                    idx,
                  )} ${isActive ? 'ring-2 ring-[#212121]/40' : 'hover:opacity-85'}`}
                >
                  {tag}
                </button>
              );
            })}

            {isAddingTag ? (
              <form onSubmit={handleCreateTagSubmit} className="flex items-center gap-1">
                <input
                  type="text"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  placeholder="Tag..."
                  maxLength={20}
                  autoFocus
                  className="w-24 rounded border border-[#D4D4D4] bg-white px-2 py-1 text-xs text-[#212121] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded bg-[#FFD43B] px-2 py-1 text-xs font-semibold text-[#212121]"
                >
                  Add
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setIsAddingTag(true)}
                className="inline-flex items-center gap-1 rounded-md bg-[#EAEAEA] px-2.5 py-1 text-xs font-semibold text-[#333333] transition-colors hover:bg-[#E0E0E0] whitespace-nowrap"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                Add Tag
              </button>
            )}
          </div>
        </div>

        {/* Bottom Utility Links */}
        <div className="mt-auto space-y-0.5 pt-6">
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex h-9 w-full items-center gap-3 rounded-lg px-2.5 text-sm font-medium text-[#444444] transition-colors hover:bg-[#EBEBEB] hover:text-[#212121]"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#666666]" aria-hidden="true" />
            <span>Settings</span>
          </button>
          <button
            type="button"
            onClick={onSignOutReset}
            className="flex h-9 w-full items-center gap-3 rounded-lg px-2.5 text-sm font-medium text-[#444444] transition-colors hover:bg-[#EBEBEB] hover:text-[#212121]"
          >
            <LogOut className="h-4 w-4 text-[#666666]" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
