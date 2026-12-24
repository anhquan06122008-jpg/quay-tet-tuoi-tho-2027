// Full-stack local server: Static files + SQLite Event Management API + SSE Realtime Sync.
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { createDatabase } = require('./server/db.cjs');
const { loadOrCreateSecret } = require('./server/auth.cjs');
const { createApiHandler } = require('./server/api.cjs');

const root = __dirname;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.task': 'application/octet-stream',
  '.bin': 'application/octet-stream',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.pdf': 'application/pdf'
};

function createAppServer(opts = {}) {
  const dataDir = opts.dataDir || path.join(root, 'data');
  const store = createDatabase({
    dbPath: opts.dbPath || path.join(dataDir, 'event.db'),
    adminEmail: opts.adminEmail,
    adminPassword: opts.adminPassword
  });
  const secret = opts.secret || loadOrCreateSecret(dataDir);
  const api = createApiHandler(store, secret);

  const server = http.createServer((req, res) => {
    let urlObj;
    let pathname;
    try {
      urlObj = new URL(req.url, 'http://localhost');
      pathname = decodeURIComponent(urlObj.pathname);
    } catch {
      res.writeHead(400);
      return res.end('Bad Request');
    }

    if (pathname.startsWith('/api/')) {
      return api.handle(req, res, pathname, urlObj).catch(() => {
        if (!res.headersSent) {
          res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'Lỗi máy chủ nội bộ.' }));
        }
      });
    }

    // Block direct access to server/ and data/ directories
    if (/^\/(server|data|\.git|\.env)/i.test(pathname)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }

    const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root + path.sep)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }
    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(404);
        return res.end('Not found');
      }
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
  });

  return { server, store, api };
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 8765;
  const { server, store } = createAppServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`http://localhost:${port}`);
    if (store.bootstrapInfo && store.bootstrapInfo.generatedPassword) {
      console.log('=== INITIAL ADMIN ACCOUNT CREATED ===');
      console.log('Admin Email:', store.bootstrapInfo.email);
      console.log('Initial Password:', store.bootstrapInfo.generatedPassword);
      console.log('Set ADMIN_EMAIL / ADMIN_PASSWORD env vars or change password in Admin Dashboard.');
    }
  });
}

module.exports = { createAppServer };
