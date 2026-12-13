import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createApiApp, globalErrorHandler } from './app.ts';
import { createSqliteTaskRepository, type TaskRepository } from './db.ts';
import {
  HttpError,
  parseCompletedQueryParam,
  validateCreateTaskPayload,
  validateUpdateTaskPayload,
} from './validation.ts';
import type { Task } from '../shared/task.ts';

async function startTestServer(repo: TaskRepository): Promise<{
  baseUrl: string;
  close: () => Promise<void>;
}> {
  const app = createApiApp(repo);
  app.use(globalErrorHandler);

  return await new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address() as AddressInfo;
      resolve({
        baseUrl: `http://127.0.0.1:${addr.port}`,
        close: () =>
          new Promise<void>((resClose) => {
            server.close(() => resClose());
          }),
      });
    });
  });
}

test('validation: trims title, enforces 100 char limit, defaults isCompleted', () => {
  const valid = validateCreateTaskPayload({
    title: '   Ship REST API endpoints   ',
    description: '  With validation  ',
  });
  assert.equal(valid.title, 'Ship REST API endpoints');
  assert.equal(valid.description, 'With validation');
  assert.equal(valid.isCompleted, false);
  assert.equal(valid.dueDate, null);

  const exact100 = 'a'.repeat(100);
  assert.equal(validateCreateTaskPayload({ title: exact100 }).title.length, 100);

  assert.throws(
    () => validateCreateTaskPayload({ title: 'a'.repeat(101) }),
    (err: unknown) => err instanceof HttpError && err.statusCode === 400,
  );

  assert.throws(
    () => validateCreateTaskPayload({ title: '   ' }),
    (err: unknown) => err instanceof HttpError && err.statusCode === 400,
  );

  assert.throws(
    () => validateUpdateTaskPayload({}, false),
    (err: unknown) => err instanceof HttpError && err.statusCode === 400,
  );

  assert.throws(
    () => validateUpdateTaskPayload({ isCompleted: true }, true),
    (err: unknown) => err instanceof HttpError && err.statusCode === 400,
  );

  assert.equal(parseCompletedQueryParam(undefined), null);
  assert.equal(parseCompletedQueryParam('true'), true);
  assert.equal(parseCompletedQueryParam('false'), false);
  assert.throws(
    () => parseCompletedQueryParam('maybe'),
    (err: unknown) => err instanceof HttpError && err.statusCode === 400,
  );
});

test('REST API CRUD lifecycle, filtering, validation, and 404 signaling', async () => {
  const repo = createSqliteTaskRepository({ dbPath: ':memory:', seedInitialData: false });
  const { baseUrl, close } = await startTestServer(repo);

  try {
    // 1. Empty initial list
    const emptyRes = await fetch(`${baseUrl}/api/tasks`);
    assert.equal(emptyRes.status, 200);
    assert.deepEqual(await emptyRes.json(), []);

    // 2. POST validation failure -> 400 Bad Request
    const badPostRes = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '   ' }),
    });
    assert.equal(badPostRes.status, 400);
    const badPostJson = (await badPostRes.json()) as { error: string; message: string };
    assert.equal(badPostJson.error, 'Bad Request');

    // 3. POST malformed JSON -> 400 Bad Request
    const malformedRes = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"title": "broken json',
    });
    assert.equal(malformedRes.status, 400);
    const malformedJson = (await malformedRes.json()) as { error: string };
    assert.equal(malformedJson.error, 'Bad Request');

    // 4. POST valid task -> 201 Created
    const createRes = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: '  Write integration tests  ',
        description: 'Cover all REST endpoints',
        dueDate: '2026-12-20T12:00:00.000Z',
      }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as Task;
    assert.ok(created.id.length >= 32);
    assert.equal(created.title, 'Write integration tests');
    assert.equal(created.description, 'Cover all REST endpoints');
    assert.equal(created.isCompleted, false);
    assert.equal(created.dueDate, '2026-12-20T12:00:00.000Z');
    assert.ok(created.createdAt);
    assert.ok(created.updatedAt);

    // Create a second completed task
    const createRes2 = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Already completed task',
        isCompleted: true,
      }),
    });
    assert.equal(createRes2.status, 201);

    // 5. GET /api/tasks?completed=true & ?completed=false
    const completedRes = await fetch(`${baseUrl}/api/tasks?completed=true`);
    assert.equal(completedRes.status, 200);
    const completedList = (await completedRes.json()) as Task[];
    assert.equal(completedList.length, 1);
    assert.equal(completedList[0].title, 'Already completed task');

    const pendingRes = await fetch(`${baseUrl}/api/tasks?completed=false`);
    assert.equal(pendingRes.status, 200);
    const pendingList = (await pendingRes.json()) as Task[];
    assert.equal(pendingList.length, 1);
    assert.equal(pendingList[0].id, created.id);

    // 6. GET /api/tasks/:id & 404
    const getOneRes = await fetch(`${baseUrl}/api/tasks/${created.id}`);
    assert.equal(getOneRes.status, 200);
    const fetchedOne = (await getOneRes.json()) as Task;
    assert.equal(fetchedOne.id, created.id);

    const missingRes = await fetch(`${baseUrl}/api/tasks/nonexistent-uuid-999`);
    assert.equal(missingRes.status, 404);

    // 7. PATCH /api/tasks/:id
    const patchRes = await fetch(`${baseUrl}/api/tasks/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isCompleted: true }),
    });
    assert.equal(patchRes.status, 200);
    const patched = (await patchRes.json()) as Task;
    assert.equal(patched.isCompleted, true);
    assert.equal(patched.title, 'Write integration tests');

    // 8. PUT /api/tasks/:id
    const putRes = await fetch(`${baseUrl}/api/tasks/${created.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Updated via PUT',
        isCompleted: false,
      }),
    });
    assert.equal(putRes.status, 200);
    const putTask = (await putRes.json()) as Task;
    assert.equal(putTask.title, 'Updated via PUT');
    assert.equal(putTask.description, null);
    assert.equal(putTask.isCompleted, false);

    // 9. DELETE /api/tasks/:id
    const deleteRes = await fetch(`${baseUrl}/api/tasks/${created.id}`, {
      method: 'DELETE',
    });
    assert.equal(deleteRes.status, 200);

    const afterDeleteRes = await fetch(`${baseUrl}/api/tasks/${created.id}`);
    assert.equal(afterDeleteRes.status, 404);
  } finally {
    await close();
    repo.close();
  }
});

test('SQLite repository persists tasks to disk across reopen', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'taskline-db-'));
  const dbPath = path.join(tempDir, 'tasks.db');

  try {
    const repo1 = createSqliteTaskRepository({ dbPath, seedInitialData: false });
    const created = repo1.createTask({
      title: 'Persisted across restart',
      description: 'Stored on disk',
      isCompleted: false,
      dueDate: null,
    });
    repo1.close();

    const repo2 = createSqliteTaskRepository({ dbPath, seedInitialData: false });
    const loaded = repo2.getTaskById(created.id);
    assert.ok(loaded);
    assert.equal(loaded.title, 'Persisted across restart');
    repo2.close();
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('global error middleware catches database drops cleanly with 500 and hides stack trace', async () => {
  const brokenRepo: TaskRepository = {
    listTasks() {
      throw new Error('SQLITE_IOERR: disk I/O error at /var/private/secret.db');
    },
    getTaskById() {
      throw new Error('Unexpected DB disconnect');
    },
    createTask() {
      throw new Error('Unexpected DB disconnect');
    },
    updateTask() {
      throw new Error('Unexpected DB disconnect');
    },
    deleteTask() {
      throw new Error('Unexpected DB disconnect');
    },
    listTaskLists() {
      throw new Error('Unexpected DB disconnect');
    },
    createTaskList() {
      throw new Error('Unexpected DB disconnect');
    },
    close() {},
  };

  const { baseUrl, close } = await startTestServer(brokenRepo);
  try {
    const origConsoleError = console.error;
    console.error = () => {};
    try {
      const res = await fetch(`${baseUrl}/api/tasks`);
      assert.equal(res.status, 500);
      const bodyText = await res.text();
      const json = JSON.parse(bodyText) as { error: string; message: string };
      assert.equal(json.error, 'Internal Server Error');
      assert.ok(!bodyText.includes('SQLITE_IOERR'));
      assert.ok(!bodyText.includes('/var/private/secret.db'));
      assert.ok(!bodyText.includes('at listTasks'));
    } finally {
      console.error = origConsoleError;
    }
  } finally {
    await close();
  }
});
