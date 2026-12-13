# Backend baseline compliance checklist (from the supplied archive)

**Historical test run documented by the supplied backend project (real MongoDB 8.3.7, `vitest run`):**
- Standalone `mongod` → **7 files, 145 tests passed**
- Single-node replica set (transactions path) → **7 files, 145 tests passed**
- `tests/transactions.test.ts` proves the transaction path is used only when the server really supports it.
- Extra: the frontend's own, unmodified `src/services/*` + `src/utils/businessRules.ts` run against the live server (`integration/frontend-contract.test.ts`) → 5/5 passed.

Test files: `auth` 26 · `events` 52 · `booking` 26 · `cancel` 8 · `concurrency` 6 · `units` 25 · `transactions` 2.

**Honesty notes**
- I wrote the implementation before the test suite, so this is *not* a literal RED→GREEN history. To still get RED evidence I ran mutation checks: I broke the code on purpose in 6 ways and confirmed the suite fails each time (listed at the bottom), then restored it.
- Event code, ticket-count and seat rules are enforced on both paths; the "transactions" claim only applies on a replica set (see README).

| # | Requirement | Endpoint / module | Auth rule | Database implementation | Test file(s) | Status |
|---|---|---|---|---|---|---|
| A | Node+TS, Express, MongoDB+Mongoose, JWT, bcryptjs, persistent DB | `src/` (TypeScript, Express 5, Mongoose 9) | – | Real `mongod`, no in-memory DB | all | ✅ |
| B1 | Register | `POST /api/auth/register` | public | bcrypt hash (`passwordHash`, `select:false`); unique `email` index; role forced to USER | `auth.test.ts` | ✅ |
| B2 | Login + JWT | `POST /api/auth/login` | public | HS256 JWT, sub=user id | `auth.test.ts` | ✅ |
| B3 | Duplicate email rejected (409); invalid credentials (401); hash never returned | `authService`, `User.toJSON` | – | unique index + E11000 mapping | `auth.test.ts` | ✅ |
| B4 | JWT middleware; USER/ADMIN roles | `middleware/auth.ts` (`authenticate`, `requireRole`) | 401 bad/expired/forged token; 403 wrong role | user re-read from DB | `auth.test.ts`, `events.test.ts` | ✅ |
| C1 | Add event | `POST /api/events` | ADMIN | `Event` model, validation | `events.test.ts` | ✅ |
| C2 | List upcoming | `GET /api/events` | authenticated | `dateTime > now`, sorted | `events.test.ts` | ✅ |
| C3 | Search (name, venue, category, date range, price range, combined) | `GET /api/events/search` | authenticated | regex-escaped filters, indexes on dateTime/category/price | `events.test.ts` | ✅ |
| C4 | Update / delete | `PUT`/`DELETE /api/events/:id` | ADMIN | `findByIdAndUpdate`; delete blocked (409) when bookings exist | `events.test.ts` | ✅ |
| C5 | Event fields (id, unique code, name, venue, category, date/time, price, seats) | `models/Event.ts` | – | + description/featured/imageUrl/totalSeats for the frontend | `events.test.ts` | ✅ |
| C6 | `GET /api/events/:id` (frontend extra) | `routes/events.ts` | authenticated | – | `events.test.ts` | ✅ |
| D | Book tickets (all 10 listed rules) | `POST /api/events/:id/book` | authenticated | atomic conditional `$inc`; booking saved; compensation/transaction | `booking.test.ts`, `concurrency.test.ts`, `transactions.test.ts` | ✅ |
| E | Add seats | `POST /api/events/:id/add-seats` | ADMIN | `$inc` availableSeats + totalSeats; validation before write | `events.test.ts` | ✅ |
| F | My bookings (own only, event details, qty, total, date, status) | `GET /api/bookings/me` | authenticated | `find({user})` + populate | `booking.test.ts` | ✅ |
| G | Cancel booking (owner only, before start, no double-cancel, restore seats once) | `POST /api/bookings/:id/cancel` | authenticated + owner (403 otherwise) | conditional status flip → single `$inc` | `cancel.test.ts`, `concurrency.test.ts` | ✅ |
| H1 | Unique event code | `Event` unique index (case-insensitive) + pre-check + E11000→409 | – | DB-level unique index | `events.test.ts` (incl. 8 concurrent creates → 1×201, 7×409) | ✅ |
| H2 | Ticket validation | `utils/validation.ts` | – | – | `booking.test.ts`, `units.test.ts` | ✅ |
| H3 | No past events; same rule for cancel; consistent timezone | UTC instants + `EVENT_TIMEZONE` | – | `dateTime` filter in the atomic update | `booking.test.ts`, `cancel.test.ts`, `units.test.ts` | ✅ |
| H4 | Booking record + price snapshot | `Booking` model | – | `pricePerTicket`, `totalPrice` stored | `booking.test.ts` | ✅ |
| H5 | Cancellation rules | `bookingService.cancelBooking` | owner only | see G | `cancel.test.ts` | ✅ |
| I | Models User / Event / Booking, indexes, refs, validation | `src/models/*` | – | unique email, unique eventCode, `{user,bookedAt}`, `{event,status}` etc. | `booking.test.ts` (model-level), `events.test.ts` | ✅ |
| I* | Transactions where supported; no false claims | `config/db.ts` detection, `inTransaction()` | – | real transactions on replica set; atomic+compensation on standalone | `transactions.test.ts`, run on both deployments | ✅ |
| J | Status codes + consistent JSON errors | `middleware/errorHandler.ts` | – | – | all | ✅ |
| K | Mandatory test list (all 21 items) | `tests/` | – | – | see mapping below | ✅ |
| – | Existing frontend preserved; backend compatible | original response shapes match frontend services; current integration changes are documented in root `docs/ASSESSMENT_AUDIT.md` | – | – | `integration/frontend-contract.test.ts` | Baseline verified in supplied project docs |

### K — mandatory test list → where it is covered
Registration/login, duplicate email, invalid credentials, JWT auth, admin authorization → `auth.test.ts`, `events.test.ts` (Admin authorization) ·
event creation/updates, duplicate codes, search by every field → `events.test.ts` ·
valid quantities; zero/negative/decimal; more than available; past events; seats decrease; seats unchanged on failure; price snapshot → `booking.test.ts` ·
history ownership → `booking.test.ts` (GET /api/bookings/me) ·
unauthorized cancel, double cancel, cancel after start, seat restoration → `cancel.test.ts` ·
concurrent bookings, concurrent cancellations → `concurrency.test.ts`.

### Mutation checks (RED evidence)
| Deliberate bug | Suite result |
|---|---|
| Remove `availableSeats >= n` guard (overbooking) | 7 tests failed (concurrent-booking tests) |
| Cancel flip not conditional on status (double restore) | 2 failed (concurrent-cancellation tests) |
| No past-event guard on booking | 1 failed |
| History not filtered by user | 1 failed |
| Integer check removed from ticket validation | 4 failed |
| Unique index removed from `eventCode` | 2 failed |

### Known limitations (stated, not hidden)
- Standalone MongoDB: a hard crash between the two writes of book/cancel can leave seats and bookings inconsistent (compensation covers errors, not a power cut). Use a replica set in production.
- `PUT /api/events/:id` with `availableSeats` is an absolute overwrite and can race with simultaneous bookings.
- No rate limiting / refresh tokens / password reset (not in the assessment).


## Current integrated archive additions (2026-12-13)

The integrated project adds ADMIN-only `GET /api/admin/stats` and `GET /api/admin/bookings`, corresponding database-backed dashboard UI, and `tests/admin.test.ts`. These new tests were authored before their service/route implementation. They have **not** been executed in the current workspace because no MongoDB server was available and npm dependencies could not be installed. The original 145-test count above is historical documentation from the supplied archive and does not include these new tests.
