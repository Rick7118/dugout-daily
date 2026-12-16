import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readGlobalSnapshot, recordGlobalVote } from './api/_store.ts';

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function attachApiMiddleware(middlewares: {
  use: (fn: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void;
}) {
  middlewares.use(async (req, res, next) => {
    const urlPath = (req.url ?? '').split('?')[0];
    if (urlPath === '/api/elo' && req.method === 'GET') {
      const { snapshot, persistence } = await readGlobalSnapshot();
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify({ ...snapshot, persistence }));
      return;
    }

    if (urlPath === '/api/vote' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const result = await recordGlobalVote({
          winnerId: String(body.winnerId ?? ''),
          loserId: String(body.loserId ?? ''),
          clientId: body.clientId ? String(body.clientId) : undefined,
        });
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');
        if (!result.ok) {
          res.statusCode = result.status;
          res.end(JSON.stringify({ error: result.error }));
          return;
        }
        res.statusCode = 200;
        res.end(
          JSON.stringify({
            ratings: result.snapshot.ratings,
            pairVotes: result.snapshot.pairVotes,
            totalVotes: result.snapshot.totalVotes,
            outcome: result.outcome,
            persistence: result.persistence,
          })
        );
        return;
      } catch {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Invalid JSON body' }));
        return;
      }
    }

    next();
  });
}

function matchdayApiPlugin(): Plugin {
  return {
    name: 'matchday-hub-api',
    configureServer(server) {
      attachApiMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachApiMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), matchdayApiPlugin()],
  build: {
    target: 'esnext',
  },
});
