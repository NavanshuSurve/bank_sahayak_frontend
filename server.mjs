import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');

function loadBackendEnv() {
  const envPath = path.resolve(__dirname, '..', 'bank_sahayak', '.env');
  const vars = {};
  if (!fs.existsSync(envPath)) return vars;
  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    vars[key] = val;
  }
  return vars;
}

const fileEnv = loadBackendEnv();
const PORT = Number(process.env.FRONTEND_PORT || 3000);
const HOST = process.env.FRONTEND_HOST || '127.0.0.1';
const BACKEND_ORIGIN = (process.env.BACKEND_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
const SERVICE_KEY = process.env.BANK_SAHAYAK_SERVICE_KEY || fileEnv.BANK_SAHAYAK_SERVICE_KEY || '';

const STATIC_MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const PROXY_PREFIXES = ['/api/', '/auth/', '/health/', '/ready/'];

const SERVICE_AUTH_ROUTES = [
  /^\/api\/accounts\/[^/]+\/withdraw\/$/,
  /^\/api\/accounts\/[^/]+\/transfer\/$/,
  /^\/api\/cards\/[^/]+\/block\/$/,
  /^\/api\/loans\/$/,
  /^\/api\/service-requests\/$/,
  /^\/api\/beneficiaries\/[^/]+\/resolve\/$/,
];

function requiresServiceKey(pathname) {
  return SERVICE_AUTH_ROUTES.some(pattern => pattern.test(pathname));
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

async function proxyToBackend(req, res, url) {
  const targetUrl = `${BACKEND_ORIGIN}${url.pathname}${url.search}`;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const bodyBuffer = chunks.length ? Buffer.concat(chunks) : null;

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    const lower = key.toLowerCase();
    if (['host', 'connection', 'content-length', 'x-banksahayak-service-key'].includes(lower)) continue;
    if (Array.isArray(value)) headers.set(key, value.join(', '));
    else if (value !== undefined) headers.set(key, value);
  }

  if (requiresServiceKey(url.pathname) && SERVICE_KEY) {
    headers.set('X-BankSahayak-Service-Key', SERVICE_KEY);
  }

  try {
    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: ['GET', 'HEAD'].includes(req.method.toUpperCase()) ? undefined : bodyBuffer,
    });
    const responseHeaders = {};
    upstream.headers.forEach((value, key) => {
      if (['transfer-encoding', 'content-encoding', 'connection'].includes(key.toLowerCase())) return;
      responseHeaders[key] = value;
    });
    const arrayBuf = await upstream.arrayBuffer();
    res.writeHead(upstream.status, responseHeaders);
    res.end(Buffer.from(arrayBuf));
  } catch (error) {
    sendJson(res, 502, {
      code: 'BACKEND_UNREACHABLE',
      detail: `Unable to reach Bank Sahayak backend at ${BACKEND_ORIGIN}.`,
      errors: { reason: error.message },
    });
  }
}

function serveBuiltReact(req, res, url) {
  if (!fs.existsSync(DIST_DIR)) {
    sendJson(res, 500, { code: 'BUILD_MISSING', detail: 'Run `npm run build` in frontend/ first, or run `npm run dev`.' });
    return;
  }
  const reqPath = url.pathname === '/' ? '/index.html' : url.pathname;
  const resolved = path.resolve(DIST_DIR, `.${reqPath}`);
  if (!resolved.startsWith(DIST_DIR + path.sep) && resolved !== path.join(DIST_DIR, 'index.html')) {
    sendJson(res, 403, { code: 'FORBIDDEN', detail: 'Access denied.' });
    return;
  }
  const fileToServe = fs.existsSync(resolved) && !fs.statSync(resolved).isDirectory()
    ? resolved
    : path.join(DIST_DIR, 'index.html');
  const ext = path.extname(fileToServe).toLowerCase();
  res.writeHead(200, {
    'Content-Type': STATIC_MIME[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
  });
  fs.createReadStream(fileToServe).pipe(res);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || `${HOST}:${PORT}`}`);
  if (PROXY_PREFIXES.some(prefix => url.pathname.startsWith(prefix))) {
    proxyToBackend(req, res, url);
    return;
  }
  serveBuiltReact(req, res, url);
});

server.listen(PORT, HOST, () => {
  console.log(`Bank-Sahayak React server running at http://${HOST}:${PORT}`);
  console.log(`Proxying /api, /auth, /health, /ready -> ${BACKEND_ORIGIN}`);
  console.log(`Internal service key loaded: ${SERVICE_KEY ? 'yes (server-side)' : 'no'}`);
});
