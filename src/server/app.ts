import express from 'express';
import type { ErrorRequestHandler, NextFunction, Request, Response } from 'express';
import type { TaskRepository } from './db.ts';
import {
  HttpError,
  parseCompletedQueryParam,
  validateCreateTaskPayload,
  validateTaskIdParam,
  validateUpdateTaskPayload,
} from './validation.ts';

function wrapHandler(
  fn: (req: Request, res: Response, next: NextFunction) => void | Promise<void>,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function createApiApp(repo: TaskRepository): express.Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
  });

  const router = express.Router();

  // CREATE (POST /api/tasks)
  router.post(
    '/',
    wrapHandler((req: Request, res: Response) => {
      const payload = validateCreateTaskPayload(req.body);
      const created = repo.createTask(payload);
      res.status(201).json(created);
    }),
  );

  // READ ALL (GET /api/tasks?completed=true|false)
  router.get(
    '/',
    wrapHandler((req: Request, res: Response) => {
      const completedFilter = parseCompletedQueryParam(req.query.completed);
      const tasks = repo.listTasks(completedFilter);
      res.status(200).json(tasks);
    }),
  );

  // READ INDIVIDUAL (GET /api/tasks/:id)
  router.get(
    '/:id',
    wrapHandler((req: Request, res: Response) => {
      const id = validateTaskIdParam(req.params.id);
      const task = repo.getTaskById(id);
      if (!task) {
        throw new HttpError(404, 'Not Found', `Task with id "${id}" was not found.`);
      }
      res.status(200).json(task);
    }),
  );

  // UPDATE FULL (PUT /api/tasks/:id)
  router.put(
    '/:id',
    wrapHandler((req: Request, res: Response) => {
      const id = validateTaskIdParam(req.params.id);
      const updates = validateUpdateTaskPayload(req.body, true);
      const updated = repo.updateTask(id, updates);
      if (!updated) {
        throw new HttpError(404, 'Not Found', `Task with id "${id}" was not found.`);
      }
      res.status(200).json(updated);
    }),
  );

  // UPDATE PARTIAL (PATCH /api/tasks/:id)
  router.patch(
    '/:id',
    wrapHandler((req: Request, res: Response) => {
      const id = validateTaskIdParam(req.params.id);
      const updates = validateUpdateTaskPayload(req.body, false);
      const updated = repo.updateTask(id, updates);
      if (!updated) {
        throw new HttpError(404, 'Not Found', `Task with id "${id}" was not found.`);
      }
      res.status(200).json(updated);
    }),
  );

  // DELETE (DELETE /api/tasks/:id)
  router.delete(
    '/:id',
    wrapHandler((req: Request, res: Response) => {
      const id = validateTaskIdParam(req.params.id);
      const deleted = repo.deleteTask(id);
      if (!deleted) {
        throw new HttpError(404, 'Not Found', `Task with id "${id}" was not found.`);
      }
      res.status(200).json({ deleted: true, id: deleted.id, task: deleted });
    }),
  );

  app.use('/api/tasks', router);

  // Task Lists endpoints (GET /api/lists, POST /api/lists)
  app.get(
    '/api/lists',
    wrapHandler((_req: Request, res: Response) => {
      res.status(200).json(repo.listTaskLists());
    }),
  );

  app.post(
    '/api/lists',
    wrapHandler((req: Request, res: Response) => {
      const body = req.body as { name?: unknown; color?: unknown } | undefined;
      if (!body || typeof body.name !== 'string' || body.name.trim().length === 0) {
        throw new HttpError(400, 'Bad Request', 'List name is required.');
      }
      const color =
        typeof body.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(body.color)
          ? body.color
          : '#64D2FF';
      const created = repo.createTaskList(body.name.trim(), color);
      res.status(201).json(created);
    }),
  );

  // 404 handler for unmatched API routes
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({
      error: 'Not Found',
      message: 'The requested API endpoint does not exist.',
    });
  });

  return app;
}

export const globalErrorHandler: ErrorRequestHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void => {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.statusCode).json({
      error: err.errorLabel,
      message: err.message,
      ...(err.details && err.details.length > 0 ? { details: err.details } : {}),
    });
    return;
  }

  const expressBodyErr = err as { type?: string; status?: number };
  if (err instanceof SyntaxError && expressBodyErr.type === 'entity.parse.failed') {
    res.status(400).json({
      error: 'Bad Request',
      message: 'Malformed JSON in request body.',
    });
    return;
  }

  if (expressBodyErr && expressBodyErr.type === 'entity.too.large') {
    res.status(413).json({
      error: 'Payload Too Large',
      message: 'Request body exceeds the 100kb limit.',
    });
    return;
  }

  console.error('[Unhandled Server Error]', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: 'An unexpected server error occurred. Please try again later.',
  });
};
