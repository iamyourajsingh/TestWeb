# TestWeb Frontend

## Run locally

1. Install the frontend dependencies with `bun install` (or `npm install`).
2. Copy `.env.example` to `.env.local` and set `VITE_API_BASE_URL` to the FastAPI origin,
   normally `http://localhost:8000`.
3. Optionally set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for Supabase
   sign-in. These are public client values; never put a Supabase service-role key in a
   `VITE_*` variable. Without them, use the app's local Demo Preview sign-in.
4. Start the frontend with `bun run dev` (or `npm run dev`).

Start FastAPI from `backend/` with `uvicorn app.main:app --reload --port 8000`.
The backend reads `DATABASE_URL` and `FRONTEND_ORIGINS` from `backend/.env`; see
`backend/.env.example`. The database defaults to the local `backend/testweb.db`.
To protect API routes with Supabase sessions, set `SUPABASE_URL` and
`SUPABASE_PUBLISHABLE_KEY` in `backend/.env` (and the matching `VITE_SUPABASE_*`
values in the frontend). The API verifies bearer tokens with Supabase Auth; set
`SUPABASE_AUTH_REQUIRED=true` to fail startup if its server-side auth configuration
is missing. Never use a service-role key for frontend configuration.

The app starts in FastAPI Live mode. Demo Preview remains available from the top-bar
data-mode switch.
