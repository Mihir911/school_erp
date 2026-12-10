# School ERP (Demo) - Project Instructions
## What this is
A school management web app (demo for a client school). Modules: auth + roles,
academic years, classes/sections, staff, students + enrollment, attendance,
fee management (fee heads, structure, payments, receipts, dues), dashboard.
Out of scope for now: exams, report cards, online payment gateway, parent app.
## Stack
- Client: React + Vite + TypeScript, Tailwind CSS, shadcn/ui, React Router,
 TanStack Query, React Hook Form + Zod, Recharts
- Server: Node.js + Express + TypeScript, Prisma ORM, PostgreSQL
- Auth: JWT in httpOnly cookie, bcryptjs for password hashing
- Validation: Zod on every request body/query on the server
## Folder structure
school-erp/
 client/src/{pages,components,api,lib,hooks}
 server/prisma/{schema.prisma,seed.ts,migrations/}
 server/src/{routes,controllers,services,middleware,utils}
 AGENTS.md
## Architecture rules
1. Layers: routes -> controllers -> services -> Prisma. Business logic ONLY in
 services. Controllers only parse input, call a service, return JSON.
2. All API routes live under /api. Success: { data }. Failure:
 { error: { message, code } }. Use correct HTTP status codes.
3. Every protected route uses the auth middleware + requireRole(...).
4. Validate all input with Zod before touching the database.
5. The frontend never contains business logic (e.g. dues calculation). It only
 displays what the API returns. The client always calls relative /api/... URLs.
## Multi-school readiness
Every table has schoolId. All queries MUST filter by req.user.schoolId.
Never trust a schoolId sent by the client. The demo has exactly one School.
## Data rules (important)
- Money: Prisma Decimal. NEVER use JS float math for money. Send money to the
 client as strings.
- Attendance date: @db.Date (no time part). Unique (enrollmentId, date).
- Students are never hard-deleted. Use status: ACTIVE | LEFT | TRANSFERRED.
- A student belongs to a class only through Enrollment (per AcademicYear).
- Pending dues are COMPUTED (fee structure total minus payments). Never stored.
- Receipt numbers: unique per school, sequential, generated inside a database
 transaction. Format: RCPT-2026-0001.
- Indian formats: currency "Rs." with en-IN grouping, dates DD/MM/YYYY.
## Roles
ADMIN: everything. TEACHER: attendance for own sections, read students.
ACCOUNTANT: fees and payments, read students.
## Commands
- server: npm run dev | npm run build | npx prisma migrate dev | npx prisma db seed
- client: npm run dev | npm run build
- Production database uses ONLY: npx prisma migrate deploy
 (NEVER run migrate dev or migrate reset against production)
## Do NOT
- Do not change schema.prisma without telling me what changed and why.
- Do not edit or delete existing migration files.
- Do not install new libraries without asking me first.
- Do not commit .env or secrets. Keep .env.example updated.
- Do not store auth tokens in localStorage.
## Quality
- TypeScript strict mode. Avoid 'any'.
- Every page has loading, empty and error states, and works on mobile (360px).
- After each task: run build + typecheck, fix errors, then list the files you changed