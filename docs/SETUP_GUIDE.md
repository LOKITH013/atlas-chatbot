# Local Setup

## PostgreSQL

Docker Compose is configured for PostgreSQL 16:

```bash
docker compose up -d postgres
```

Configure `DATABASE_URL` locally according to your PostgreSQL instance. Never commit this value.

## Install and migrate

```bash
npm install
npm run prisma:generate -w backend
npm run prisma:migrate -w backend
npm run seed -w backend
npm run dev
```

Frontend: `http://localhost:5173`

Backend: `http://localhost:4000/api`
