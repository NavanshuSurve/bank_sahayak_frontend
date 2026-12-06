# Bank-Sahayak React Frontend

React + Vite frontend wired to the `bank_sahayak` Django REST API.

## Development & Production Proxy
Both Vite dev mode (`vite.config.js`) and the Node production server (`server.mjs`) proxy `/api/*`, `/auth/*`, `/health/`, and `/ready/` to `http://127.0.0.1:8000` and inject `X-BankSahayak-Service-Key` **server-side** (from `../bank_sahayak/.env` or `BANK_SAHAYAK_SERVICE_KEY`) on the 6 protected integration routes.

## Scripts
```bash
cd frontend
npm run dev      # Start Vite dev server at http://127.0.0.1:3000
npm run build    # Build production bundle into dist/
npm start        # Serve dist/ + BFF proxy at http://127.0.0.1:3000
```
