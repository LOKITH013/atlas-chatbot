# ATLAS - Conversational Timesheet Management System

ATLAS is a full-stack timesheet application with PostgreSQL persistence, JWT authentication, role-based access, employee timesheet entry, manager approvals, project and employee administration, reports, notifications, and a rule-based chatbot.

## Run locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start PostgreSQL through Docker:
   ```bash
   docker compose up -d postgres
   ```
   If Docker is unavailable, create a PostgreSQL database named `atlas` with user `atlas` and password `atlas`, or change `backend/.env`.
3. Generate Prisma and migrate:
   ```bash
   npm run prisma:generate -w backend
   npm run prisma:migrate -w backend
   npm run seed -w backend
   ```
4. Start both applications:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:5173`.

## Development accounts

Do not commit development credentials. Set `DEMO_SEED_PASSWORD` in `backend/.env` before seeding, and distribute a unique temporary password through a secure local channel. The seed creates the local admin, manager, and employee records without logging passwords.

## Environment variables

Copy `.env.example` to `backend/.env`. Required values:

- `DATABASE_URL`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `PORT`
- `CORS_ORIGIN`
- `MAX_DAILY_HOURS`
- `GOOGLE_CLIENT_ID`
- `DEMO_SEED_PASSWORD`

## Google Sign-In

1. Create a Google OAuth web application in Google Cloud Console.
2. Add `http://localhost:5173` to authorized JavaScript origins.
3. Set `VITE_GOOGLE_CLIENT_ID` in `frontend/.env`.
4. Set `GOOGLE_CLIENT_ID` in `backend/.env`.
5. Restart both servers.

Google sign-in is enabled only for users already registered in ATLAS. An account must match its Google email or be linked after successful verified sign-in.

## Temporary passwords

Administrators create employee accounts with a temporary password. The first login redirects the employee to a permanent-password page. The backend requires uppercase, lowercase, numbers, and at least eight characters before clearing `forcePasswordChange`.

## Core workflow

1. Employee saves a draft in Daily Timesheet.
2. Employee submits the draft.
3. The employee's configured manager receives a notification.
4. Manager reviews and approves or rejects with comments.
5. Rejected entries return to DRAFT-like editing flow and can be resubmitted.

## Scripts

- `npm run dev` — run frontend and backend
- `npm run check` — TypeScript checks
- `npm run build` — production build
- `npm run prisma:migrate -w backend` — apply migration in development
- `npm run seed -w backend` — seed demo data
