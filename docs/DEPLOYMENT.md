# Deployment Guide

This repo now uses a React/Vite client and a .NET 8 API backend.

## 1. Render API

Use the included `render.yaml` blueprint, or create a Render Web Service manually:

| Setting | Value |
| --- | --- |
| Root directory | `server` |
| Runtime | `Docker` |
| Dockerfile path | `./Dockerfile` |
| Health check path | `/api/health` |

Required variable:

```text
PORT=5000
```

Optional variable:

```text
CLIENT_URL=https://your-vercel-domain.vercel.app
```

The API serves seeded in-memory demo data from `server/Data/seed-data.json`.

## 2. Vercel Client

1. Create a Vercel project from this repository.
2. Root directory: `client`
3. Build command: `npm run build`
4. Output directory: `dist`
5. Add `VITE_API_URL=https://your-render-service.onrender.com/api`.
6. The included `client/vercel.json` handles SPA route refreshes.

## 3. Local Preview

```bash
npm install
npm run dev
```

Frontend: `http://localhost:5173`  
Backend API: `http://localhost:5001/api`

Demo accounts:

- Admin: `admin@modernstore.dev` / `Admin1234!`
- Customer: `user@modernstore.dev` / `User1234!`

## Notes

The backend is intentionally self-contained for demos and portfolio use. Data changes persist while the API process is running and reset when it restarts.
