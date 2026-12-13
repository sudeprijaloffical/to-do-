import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { createApiApp, globalErrorHandler } from './src/server/app.ts';
import { createSqliteTaskRepository } from './src/server/db.ts';

async function startServer(): Promise<void> {
  const repo = createSqliteTaskRepository();
  const app = createApiApp(repo);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res, next) => {
      const indexPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexPath)) {
        next();
        return;
      }
      res.sendFile(indexPath);
    });
  }

  // Global error-handling middleware must be registered last
  app.use(globalErrorHandler);

  const port = Number(process.env.PORT) || 3000;
  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`Taskline server listening on http://0.0.0.0:${port}`);
  });

  const shutdown = () => {
    server.close(() => {
      repo.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
