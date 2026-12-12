# Event Ticket Booking System: TDD Kata

**Status:** backend implemented and tested. Frontend, screenshots and AI history export are still to do.

Stack: Node.js, TypeScript, Express, PostgreSQL, Prisma, Zod, JWT, bcrypt, Vitest, Supertest.

## Setup
Create two PostgreSQL databases (`event_tickets` and `event_tickets_test`), then:

    cd backend
    npm install
    cp .env.example .env        # fill in real values
    npx prisma generate
    npx prisma migrate deploy
    npx tsx prisma/seed.ts
    npm run dev

## Tests
`npm test` uses `TEST_DATABASE_URL` and deletes all its data. Apply migrations to that database first:

    DATABASE_URL=<test database url> npx prisma migrate deploy

## Local admin
`admin@example.com` / `Passw0rd!` (development only).

## API
| Method | Path | Access |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | Public |
| GET | /api/events, /api/events/:id | Public |
| GET | /api/events/search?name&category&venue&from&to&minPrice&maxPrice | Public |
| POST, PUT, DELETE | /api/events, /api/events/:id | Admin |
| POST | /api/events/:id/add-seats `{seats}` | Admin |
| POST | /api/events/:id/book `{quantity}` | Signed in |
| GET | /api/bookings/me | Signed in |
| POST | /api/bookings/:id/cancel | Owner |

## Design notes
- Booking uses a conditional atomic update inside a transaction, so seats cannot be oversold.
- Cancellation flips the status conditionally, so seats are restored only once.
- Events with any booking cannot be deleted, to preserve history.

# My AI Usage
Claude AI was used for architecture, implementation, test generation, debugging and documentation.

_My experience and reflection:_
