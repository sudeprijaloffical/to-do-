import assert from 'node:assert/strict';
import test from 'node:test';
import type { Task } from '../shared/task.ts';
import {
  computeTaskCounts,
  dateInputValueToIso,
  filterTasksByQuery,
  formatCompactDate,
  isTaskOverdue,
  toDateInputValue,
} from './taskHelpers.ts';

const sampleTasks: Task[] = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    title: 'Design database schema',
    description: 'Define UUID and timestamps',
    isCompleted: true,
    dueDate: '2026-12-01T12:00:00.000Z',
    listName: 'Work',
    tags: ['Tag 1'],
    subtasks: [],
    bucket: 'today',
    isPinned: false,
    timeLabel: '7:00 AM',
    endTimeLabel: null,
    attendeesCount: 0,
    iconType: 'alarm',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T12:00:00.000Z',
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    title: 'Implement PATCH endpoint',
    description: null,
    isCompleted: false,
    dueDate: '2026-12-10T12:00:00.000Z',
    listName: 'Personal',
    tags: [],
    subtasks: [],
    bucket: 'today',
    isPinned: true,
    timeLabel: '9:00 AM',
    endTimeLabel: null,
    attendeesCount: 0,
    iconType: 'doctor',
    createdAt: '2026-12-02T10:00:00.000Z',
    updatedAt: '2026-12-02T10:00:00.000Z',
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    title: 'Write UI tests',
    description: 'Verify desktop and mobile',
    isCompleted: false,
    dueDate: '2026-12-20T12:00:00.000Z',
    listName: null,
    tags: [],
    subtasks: [],
    bucket: 'upcoming',
    isPinned: false,
    timeLabel: '2:00 PM',
    endTimeLabel: null,
    attendeesCount: 2,
    iconType: 'work',
    createdAt: '2026-12-03T10:00:00.000Z',
    updatedAt: '2026-12-03T10:00:00.000Z',
  },
];

test('filterTasksByQuery matches title, description, and id', () => {
  assert.equal(filterTasksByQuery(sampleTasks, '').length, 3);
  assert.equal(filterTasksByQuery(sampleTasks, 'PATCH').length, 1);
  assert.equal(filterTasksByQuery(sampleTasks, 'timestamps').length, 1);
  assert.equal(filterTasksByQuery(sampleTasks, '33333333').length, 1);
});

test('isTaskOverdue and computeTaskCounts evaluate status accurately', () => {
  const refTime = Date.parse('2026-12-12T00:00:00.000Z');
  assert.equal(isTaskOverdue(sampleTasks[0], refTime), false); // completed
  assert.equal(isTaskOverdue(sampleTasks[1], refTime), true); // past due & pending
  assert.equal(isTaskOverdue(sampleTasks[2], refTime), false); // future due

  const counts = computeTaskCounts(sampleTasks);
  assert.equal(counts.total, 3);
  assert.equal(counts.completed, 1);
  assert.equal(counts.pending, 2);
});

test('date input conversion and compact formatting round-trip cleanly', () => {
  const iso = dateInputValueToIso('2026-12-25');
  assert.equal(iso, '2026-12-25T12:00:00.000Z');
  assert.equal(toDateInputValue(iso), '2026-12-25');
  assert.equal(formatCompactDate('2022-03-22T12:00:00.000Z'), '22-03-22');
  assert.equal(dateInputValueToIso(''), null);
});
