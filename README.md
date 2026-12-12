# StagePass — Event Ticket Booking System

A full-stack Event Ticket Booking System built with **React, TypeScript, Tailwind CSS, Express, PostgreSQL, and Prisma**, featuring transactional row-level seat locking, JWT authentication, role-based access control, and an Admin Operations Console.

---

## Features

### Attendee Experience
- **Landing Showcase (`/`)**: Editorial hero with instant search, live category chips, featured upcoming events, popular picks, and platform guarantees.
- **Events Dashboard (`/events`)**: Full-text search (`q`), category filters, venue filtering, date-range filtering (`from`/`to`), price-range filtering (`minPrice`/`maxPrice`), sorting (`date_asc`, `date_desc`, `price_asc`, `price_desc`, `seats_desc`), pagination, loading skeletons, and empty states.
- **Event Details & Booking (`/events/:id`)**: Event banner, venue & schedule details, live seat capacity progress bar, ticket quantity selector, real-time total calculation, atomic seat booking, and instant confirmation feedback.
- **My Bookings (`/bookings`)**: Summary statistics, status filters (`All`, `Confirmed`, `Cancelled`), booking cards, and self-service cancellation with confirmation modal and automatic seat restoration.
- **Authentication (`/login`, `/register`)**: Secure registration and sign-in with bcrypt password hashing, JWT session persistence, automatic expiration handling, and role-aware navigation.

### Admin Console (`/admin`)
- **Live Database Analytics**: Real-time PostgreSQL aggregations for total events, upcoming vs. past/sold-out counts, confirmed/cancelled bookings, total available seats, confirmed revenue, and category performance breakdown.
- **Event Inventory Management**: Create events (`/admin/events/new`), edit event details (`/admin/events/:id/edit`), release additional seats (`POST /api/events/:id/add-seats`), and delete events without existing bookings.
- **Recent Bookings View**: Inspect attendee reservations across all events.

---

## Technology Stack

- **Frontend**: React 18, TypeScript, Vite 6, Tailwind CSS 3, React Router 7, Axios, Lucide React, Vitest, React Testing Library, ESLint
- **Backend**: Node.js, TypeScript, Express 4, Zod, JWT (`jsonwebtoken`), `bcryptjs`, CORS, Vitest, Supertest
- **Database**: PostgreSQL 18 + Prisma ORM 7 (`@prisma/client`, `@prisma/adapter-pg`)

---

## Architecture

```text
event-ticket-booking-system/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   │   ├── 0001_init/migration.sql
│   │   │   └── 0002_add_event_details/migration.sql
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── prisma.config.ts
│   ├── src/
│   │   ├── app.ts        # Express app, CORS, security headers, health & 404 handlers
│   │   ├── auth.ts       # Register, login, GET /api/auth/me
│   │   ├── bookings.ts   # Atomic ticket booking, my bookings, admin bookings, cancel
│   │   ├── db.ts         # Prisma Client with PostgreSQL adapter
│   │   ├── events.ts     # Public search/filter/sort/paginate, categories, admin CRUD & stats
│   │   ├── http.ts       # Auth middleware, RBAC (adminOnly), centralized error handler
│   │   └── server.ts     # API server bootstrap
│   └── tests/
│       └── api.test.ts   # Supertest integration suite (concurrency, RBAC, validation)
└── frontend/
    ├── src/
    │   ├── api/          # Axios client, auth/events/bookings API modules
    │   ├── components/   # Navbar, Footer, EventCard, EventArtwork, EventForm, Modals, Guards
    │   ├── context/      # AuthContext (JWT hydration) & ToastContext
    │   ├── pages/        # Landing, Login, Register, Events, EventDetails, MyBookings, Admin, Add/Edit, 404
    │   ├── test/         # Vitest + React Testing Library suite
    │   └── utils/        # Currency/date formatters & category themes
    └── vite.config.ts    # Vite + /api proxy to http://localhost:4000
```

### Concurrency & Data Integrity Design
- **Zero-Oversell Booking**: `POST /api/events/:id/book` executes a conditional atomic update inside a PostgreSQL transaction (`availableSeats >= quantity` and `eventDate > now`), preventing overselling under simultaneous requests.
- **Idempotent Cancellation**: `POST /api/bookings/:id/cancel` atomically transitions `CONFIRMED` → `CANCELLED` (`updateMany` with `status: 'CONFIRMED'`) before incrementing `availableSeats`, preventing double-restoration.
- **History Preservation**: Foreign keys use `ON DELETE RESTRICT`; events with existing bookings return `409 Conflict` if deletion is attempted.
- **Edit Safety**: `PUT /api/events/:id` omits `availableSeats` so metadata edits never overwrite concurrent bookings; seat inventory is adjusted atomically via `POST /api/events/:id/add-seats`.

---

## Setup & Installation

### 1. Prerequisites
- Node.js 20+ (tested on v22.19.0)
- PostgreSQL 15+ (tested with PostgreSQL 18)

### 2. Database Setup
Create two PostgreSQL databases (one for development, one disposable database for automated tests):
```sql
CREATE DATABASE event_tickets;
CREATE DATABASE event_tickets_test;
```

### 3. Backend Installation & Environment Configuration
```bash
cd backend
npm ci
cp .env.example .env
```

Edit `backend/.env` with your PostgreSQL credentials and a strong random `JWT_SECRET`:
```env
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/event_tickets
JWT_SECRET=<at-least-32-random-characters>
CORS_ORIGIN=http://localhost:5173
PORT=4000
TEST_DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/event_tickets_test
SEED_ADMIN_PASSWORD=<unique-local-password-at-least-16-characters>
SEED_USER_PASSWORD=<different-unique-local-password-at-least-16-characters>
```
Keep `backend/.env` private and never commit real credentials. Use distinct seed passwords; the repository does not publish default account passwords.

Generate the Prisma client, run database migrations, and seed development data:
```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

To apply migrations to the test database before running backend tests:
```bash
# PowerShell:
$env:DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/event_tickets_test"; npx prisma migrate deploy
# bash/zsh:
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/event_tickets_test" npx prisma migrate deploy
```

### 4. Frontend Installation & Environment Configuration
```bash
cd frontend
npm ci
cp .env.example .env
```

`frontend/.env`:
```env
VITE_API_BASE_URL=http://localhost:4000/api
```
*(In local `vite` development mode, `/api` requests are also proxied to `http://localhost:4000`.)*

---

## Running the Application

### Start Backend API
```bash
cd backend
npm run dev
```
The API listens on `http://localhost:4000` (health check: `GET http://localhost:4000/api/health`).

### Start Frontend App
```bash
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser.

### Seeded Local Development Accounts
- **Admin**: `admin@example.com`
- **Attendee 1**: `asha@example.com`
- **Attendee 2**: `ravi@example.com`

Set `SEED_ADMIN_PASSWORD` and `SEED_USER_PASSWORD` in the ignored local `backend/.env` before running the seed command. They must be different, between 16 and 72 characters, and are intentionally not provided by the project.

---

## Testing & Verification Commands

### Backend
```bash
cd backend
npm run typecheck      # TypeScript check
npm run build          # Compile to dist/
npm test               # Vitest + Supertest API integration suite (uses TEST_DATABASE_URL)
npm run test:coverage  # Coverage report
```

### Frontend
```bash
cd frontend
npm run typecheck      # TypeScript check
npm run lint           # ESLint check
npm test               # Vitest + React Testing Library component suite
npm run build          # Production Vite bundle
```

---

## API Documentation

| Method | Path | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | API & PostgreSQL connectivity check |
| `POST` | `/api/auth/register` | Public | Register a new `USER` account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT + user profile |
| `GET` | `/api/auth/me` | Signed in | Hydrate current authenticated user from JWT |
| `GET` | `/api/events` | Public | List upcoming events (`sort`, `page`, `limit`, `X-Total-Count`) |
| `GET` | `/api/events/search` | Public | Filter upcoming events (`q`, `name`, `category`, `venue`, `from`, `to`, `minPrice`, `maxPrice`, `sort`, `page`, `limit`) |
| `GET` | `/api/events/categories` | Public | Distinct categories with upcoming events |
| `GET` | `/api/events/:id` | Public | Fetch single event details |
| `POST` | `/api/events` | Admin | Create a new event (`totalSeats` initialized to `availableSeats`) |
| `PUT` | `/api/events/:id` | Admin | Update event metadata (excludes `availableSeats`) |
| `DELETE` | `/api/events/:id` | Admin | Delete an event (blocked with `409` if bookings exist) |
| `POST` | `/api/events/:id/add-seats` | Admin | Atomically increment `availableSeats` and `totalSeats` |
| `GET` | `/api/events/admin/all` | Admin | List all events (upcoming & past) with tickets sold & revenue |
| `GET` | `/api/events/admin/stats` | Admin | Real DB dashboard totals & category revenue breakdown |
| `POST` | `/api/events/:id/book` | Signed in | Atomically reserve `quantity` tickets inside a DB transaction |
| `GET` | `/api/bookings/me` | Signed in | List current user's bookings with event details |
| `GET` | `/api/bookings/admin` | Admin | List recent bookings across all users |
| `POST` | `/api/bookings/:id/cancel` | Owner | Cancel confirmed booking before event start & restore seats |

---

## Screenshots
No screenshots are included yet. Add genuine captures of the running application to `screenshots/` if required for submission.

---

## My AI Usage
- **Initial Backend Scaffolding**: Claude AI was used for initial architecture, implementation, test generation, debugging, and documentation.
- **Full-Stack Audit, Refactoring & Frontend**: Antigravity AI coding assistant was used to audit the backend and database schema, resolve query/edge-case bugs, add admin analytics and session hydration endpoints, design and build the responsive React + TypeScript + Tailwind CSS frontend across all 10 pages, and author automated frontend/backend tests.
- **Final Audit & Verification**: Copilot SDK in VS Code was used to inspect and fix API error handling, Prisma 7 configuration, dependency vulnerabilities, and GitHub-readiness documentation, then run automated tests, builds, dependency audits, and live browser smoke checks.

_My experience and reflection:_

Add your own reflection on how AI was used and how its output was reviewed. A personal reflection has not been authored on your behalf.

Actual AI conversation exports are not included. Add only genuine exports to `prompts/` if the assessment requires them; do not reconstruct or fabricate transcripts.
