import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { createApp } from './server/app.ts';
import { env } from './server/config/env.ts';
import { createDatabase } from './server/db/database.ts';
import { seedDatabase } from './server/db/seed.ts';
import { BcryptPasswordHasher } from './server/shared/security.ts';

async function startServer() {
  const db = createDatabase(env.SQLITE_DB_PATH);
  const hasher = new BcryptPasswordHasher(12);
  await seedDatabase(db, hasher);

  const app = createApp({ db, hasher });

  if (env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`House Lights server listening on http://0.0.0.0:${env.PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
