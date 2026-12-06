import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadBackendServiceKey() {
  if (process.env.BANK_SAHAYAK_SERVICE_KEY) {
    return process.env.BANK_SAHAYAK_SERVICE_KEY;
  }
  const envPath = path.resolve(__dirname, '..', 'bank_sahayak', '.env');
  if (!fs.existsSync(envPath)) return '';
  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    if (key !== 'BANK_SAHAYAK_SERVICE_KEY') continue;
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    return val;
  }
  return '';
}

const SERVICE_AUTH_ROUTES = [
  /^\/api\/accounts\/[^/]+\/withdraw\/$/,
  /^\/api\/accounts\/[^/]+\/transfer\/$/,
  /^\/api\/cards\/[^/]+\/block\/$/,
  /^\/api\/loans\/$/,
  /^\/api\/service-requests\/$/,
  /^\/api\/beneficiaries\/[^/]+\/resolve\/$/,
];

function requiresServiceKey(urlPath = '') {
  const pathname = urlPath.split('?')[0];
  return SERVICE_AUTH_ROUTES.some(pattern => pattern.test(pathname));
}

const backendOrigin = (process.env.BACKEND_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
const serviceKey = loadBackendServiceKey();

function proxyEntry() {
  return {
    target: backendOrigin,
    changeOrigin: true,
    configure(proxy) {
      proxy.on('proxyReq', (proxyReq, req) => {
        proxyReq.removeHeader('x-banksahayak-service-key');
        if (serviceKey && requiresServiceKey(req.url)) {
          proxyReq.setHeader('X-BankSahayak-Service-Key', serviceKey);
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 3000,
    proxy: {
      '/api': proxyEntry(),
      '/auth': proxyEntry(),
      '/health': proxyEntry(),
      '/ready': proxyEntry(),
    },
  },
});
