import express, { Request, Response, NextFunction } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { apiRouter } from './routes.js';
import { getDb } from './db.js';

export function createApp() {
  const app = express();

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '2mb' }));

  // Ensure DB is initialized and seeded on boot
  getDb();

  app.use('/api', apiRouter);

  // Serve built frontend in production
  const distDir = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[ForgeFuel API Error]', err.message);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

const argvNorm = (process.argv[1] ?? '').replace(/\\/g, '/');
const isMain = argvNorm.endsWith('/server/index.ts') || argvNorm.endsWith('/dist-server/index.js');
if (isMain) {
  const port = Number(process.env.PORT) || 3001;
  const host = process.env.HOST || '127.0.0.1';
  const app = createApp();
  app.listen(port, host, () => {
    console.log(`ForgeFuel server listening on http://${host}:${port}`);
  });
}
