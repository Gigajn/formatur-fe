import 'zone.js/node'; // Angular SSR requires Zone.js
import { APP_BASE_HREF } from '@angular/common';
import { CommonEngine } from '@angular/ssr';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import bootstrap from './src/main.server';

// Middleware for handling Vite in development mode
async function setupVite(server: express.Express) {
  if (process.env['NODE_ENV'] === 'development') {
    const vite = await import('vite');
    const viteServer = await vite.createServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    server.use(viteServer.middlewares);
    console.log('Vite server is running in middleware mode.');
  }
}

// Exported app function for serverless environments
export function app(): express.Express {
  const server = express();
  const serverDistFolder = dirname(fileURLToPath(import.meta.url));
  const browserDistFolder = resolve(serverDistFolder, '../browser');
  const indexHtml = join(serverDistFolder, 'index.server.html');

  const commonEngine = new CommonEngine();

  server.set('view engine', 'html');
  server.set('views', browserDistFolder);

  // Middleware for logging incoming requests
  server.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
  });

  // Serve static files from /browser
  server.get(
    '*.*',
    express.static(browserDistFolder, {
      maxAge: '1y',
      index: 'index.html',
    })
  );

  // All regular routes use the Angular Universal engine
  server.get('**', (req, res, next) => {
    const { protocol, originalUrl, headers } = req;

    commonEngine
      .render({
        bootstrap,
        documentFilePath: indexHtml,
        url: `${protocol}://${headers.host}${originalUrl}`,
        publicPath: browserDistFolder,
        providers: [{ provide: APP_BASE_HREF, useValue: '/' }],
      })
      .then((html) => res.send(html))
      .catch((err) => {
        console.error('Error during SSR rendering:', err);
        next(err);
      });
  });

  // Middleware for handling errors
  server.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Express error middleware:', err);
    res.status(500).send('Internal Server Error');
  });

  return server;
}

// Run the server
async function run(): Promise<void> {
  const port = process.env['PORT'] || 4000;

  const server = app();

  // Setup Vite in development mode
  await setupVite(server);

  // Start listening
  server.listen(port, () => {
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

run().catch((err) => {
  console.error('Error starting server:', err);
});
