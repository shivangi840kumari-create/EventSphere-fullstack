# EventSphere Backend — Event Ticket Booking API

Node.js + TypeScript + Express 5 + MongoDB (Mongoose) + JWT + bcryptjs.
Built to be a drop-in backend for the **unmodified** EventSphere React frontend (`../eventsphere-frontend`).

## Run it

```bash
npm install
cp .env.example .env        # set MONGO_URI + JWT_SECRET
npm run seed                # creates an ADMIN user + 4 sample events
npm run dev                 # or: npm run build && npm start      (http://localhost:8080)
```

Frontend: in `../eventsphere-frontend`, set `VITE_API_BASE_URL=http://localhost:8080` in `.env` and run `npm run dev` (CORS allows `http://localhost:5173`; change `CORS_ORIGIN` or `CORS_ORIGINS` if needed).

Default admin from the seed: `admin@eventsphere.test` / `Admin@12345` (override with `SEED_ADMIN_*`). **Change it for anything real.**
Public registration can only ever create `USER` accounts — the `role` field in a register request is ignored.

## Tests

```bash
mongod --dbpath <dir> --port 27017        # any real MongoDB; tests use database `eventsphere_test`
npm test                                  # standalone MongoDB  -> atomic updates + compensation path
TEST_MONGO_URI='mongodb://127.0.0.1:27018/eventsphere_test?replicaSet=rs0' npm test   # replica set -> transactions path
```
`TEST_MONGO_URI` overrides the DB. **The tests wipe the users/events/bookings collections of that database.**

## Design decisions

| Topic | Decision |
|---|---|
| Overbooking | Seats are reserved with one conditional atomic update (`availableSeats >= n` and `dateTime > now`, `$inc: -n`). MongoDB serialises writes to one document, so concurrent requests cannot oversell. |
| Exactly-once seat restore | Cancellation first flips `status: confirmed → cancelled` with a conditional atomic update; only the one request that wins that flip restores seats. |
| Transactions | Detected at start-up (`hello` → replica set / mongos). If supported, book/cancel run inside a real multi-document transaction. On a standalone server **no transaction is used or claimed**: the same atomic updates run, and if the second write fails the first is compensated (seats re-added / booking set back to `confirmed`). A hard process crash between the two writes on a standalone server cannot be undone automatically. The server logs which mode it is in at start-up. |
| Timezone | Events are entered as `date` (YYYY-MM-DD) + `time` (HH:mm) in `EVENT_TIMEZONE` (default `Asia/Kolkata`) and stored as a single UTC instant (`dateTime`). All "has it started" checks compare UTC instants with the server clock. API responses give back `date`/`time` in the same zone, plus the ISO `dateTime`. An ISO string with an explicit offset is also accepted as `dateTime`. |
| Event code | Unique index with a case-insensitive collation (`EV-1` ≡ `ev-1`), pre-check for a clean 409, and `E11000` mapped to 409 for races. |
| Price snapshot | A booking stores `pricePerTicket` and `totalPrice` at booking time; later price edits never change them. Totals are rounded to cents (no `0.1×3` float drift). |
| Roles | `USER`/`ADMIN` are re-read from the database on every request, not trusted from the JWT. |
| `GET /api/events`, `/search` | Return **upcoming** events only (soonest first), as the assessment says "list all upcoming events". |
| Deleting events | Refused with 409 if the event has any booking (keeps booking history valid). |
| `PUT /api/events/:id` | Partial updates allowed. `availableSeats` in a PUT is an absolute admin override (the frontend's edit form sends it); use `add-seats` for safe increments under load. |
| Ticket count | Must be a JSON **number** that is a whole number ≥ 1. `"2"`, `2.5`, `0`, `-1`, `null`, missing → 400. Accepted keys: `tickets` (assessment) and `ticketsCount` / `quantity` (what the frontend sends). |

## Admin reporting

- `GET /api/admin/events` (ADMIN only) returns past and upcoming events for the management table.
- `GET /api/admin/stats` (ADMIN only) aggregates total events, available seats, total/confirmed/cancelled bookings and confirmed-booking revenue across the database.
- `GET /api/admin/bookings?limit=50` (ADMIN only) returns the latest bookings across all users; `limit` is an integer from 1 to 100.

## Status codes used

200 ok · 201 created · 400 invalid input / event already started (book & cancel) · 401 missing/invalid token or bad login · 403 not admin / not the booking owner · 404 not found · 409 duplicate email, duplicate event code, not enough seats / sold out, booking already cancelled, event has bookings · 500 unexpected (details never leaked).

All errors: `{ "success": false, "message": "…" }`. Successful responses carry `success: true` and `data` (or `token`/`user`, `booking` + `availableSeats` for book/cancel — the shapes the frontend reads).

See `docs/API_EXAMPLES.md` (real captured requests/responses) and `docs/COMPLIANCE.md` (requirement checklist with test results).
