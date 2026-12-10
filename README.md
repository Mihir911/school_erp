# Demo Public School — School ERP

A school management demo built for a school client. It covers authentication and
roles, academic years, classes and sections, staff, students and enrollment,
attendance, fee setup, fee collection, receipts, pending dues, and a role-aware
dashboard.

Out of scope for this version: exams, report cards, online payments, and a parent
app.

## Tech stack

- Client: React, Vite, TypeScript, Tailwind CSS, shadcn/ui, React Router,
  TanStack Query, React Hook Form, Zod, Recharts
- Server: Node.js, Express, TypeScript, Prisma, PostgreSQL
- Auth: JWT in an httpOnly cookie with bcryptjs password hashing

## Prerequisites

- Node.js 20+
- PostgreSQL 15+
- npm

## Local setup

### 1. Create the database

Create a PostgreSQL database and user that match `server/.env.example`, or edit
`DATABASE_URL` after copying the environment file.

Example with `psql`:

```sql
CREATE USER schooladmin WITH PASSWORD 'devpass123';
CREATE DATABASE school_erp OWNER schooladmin;
```

### 2. Start the API

```bash
cd server
cp .env.example .env
npm install
npx prisma migrate deploy
npm run seed
npm run dev
```

The API runs at `http://localhost:4000`. Health check:
`http://localhost:4000/api/health`.

`npm run seed` refuses to run when users already exist. To wipe and reseed the
local demo data:

```bash
npm run seed -- --force
```

### 3. Start the client

In a second terminal:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to the API on port
`4000`.

## Demo credentials

Password for every demo account: `Demo@1234`

| Role       | Email                  |
| ---------- | ---------------------- |
| Admin      | `admin@demo.school`    |
| Accountant | `accounts@demo.school` |
| Teacher    | `teacher1@demo.school` |

Additional teacher accounts are available as `teacher2@demo.school` through
`teacher8@demo.school`.

## Role access

- `ADMIN`: full access to all modules.
- `TEACHER`: attendance for assigned sections and read access to students.
- `ACCOUNTANT`: fee setup, fee collection, payments, dues, and read access to
  students.

## Useful commands

### Root

```bash
npm run build   # install/build client and server, then generate Prisma client
npm start       # apply pending migrations, then start Express
```

### Server

```bash
npm run dev        # start the API with watch mode
npm run typecheck  # TypeScript checks
npm run build      # compile to server/dist
npm start          # run the compiled API
npm run seed       # seed demo data
npm run seed -- --force
```

Prisma:

```bash
npx prisma migrate deploy   # apply existing migrations
npx prisma migrate dev      # create/apply migrations while developing locally
npx prisma studio           # inspect data (optional)
```

Never run `migrate dev` or `migrate reset` against production. Production should
use `npx prisma migrate deploy` only.

### Client

```bash
npm run dev        # start Vite
npm run build      # TypeScript build and production bundle
npm run lint       # run oxlint
npm run preview    # preview the production build
```

## Project structure

```text
school-erp/
  client/src/
    api/          API clients and shared request handling
    components/   Layout, common states, admin dialogs, fees, dashboard
    hooks/        TanStack Query hooks and shared UI hooks
    lib/          Formatting, errors, auth and toast contexts
    pages/        Route pages
  server/
    prisma/       Schema, migrations and seed data
    src/
      routes/       Express routes and role guards
      controllers/  Request parsing and JSON responses
      services/     Business logic
      middleware/   Auth, validation and error handling
      utils/        Shared server helpers
  AGENTS.md
```

## Data and formatting notes

- Money is stored as Prisma `Decimal` and sent to the client as strings.
- Pending dues are computed from fee structures and payments, never stored.
- Receipt numbers are generated transactionally in the format
  `RCPT-2026-0001`.
- Dates are displayed as DD/MM/YYYY and currency as `Rs.` with `en-IN` grouping.
- Every record is scoped by `schoolId`; client-supplied school IDs are never
  trusted.

## Deploying to Railway (single service)

Express serves the built React app in production. Railway should use the root
`package.json` build and start commands.

- Build command: `npm run build`
- Start command: `npm start`
- Set `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, and `CLIENT_ORIGIN`.
  Railway provides `PORT`.
- `npm start` applies pending migrations with `prisma migrate deploy` and then
  starts the compiled server. It does not seed data.
- The server serves `client/dist`, and React Router refreshes fall back to
  `index.html` for non-`/api` GET requests.
- Auth cookies are `secure` in production, so the app must be served over HTTPS.

Never run `migrate dev` or `migrate reset` against production. Seed demo data
locally only when needed.
