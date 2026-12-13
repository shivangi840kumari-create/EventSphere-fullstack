# EventSphere — Full-Stack Event Ticket Booking System

EventSphere is a full-stack event ticket booking application built using React, TypeScript, Express, and MongoDB.

It allows users to browse and search events, book tickets, view booking history, and cancel eligible bookings. Administrators can manage events, manage ticket inventory, and monitor booking statistics.

The existing frontend design and component structure have been retained, with integration changes connecting the frontend to the backend API and MongoDB database.

> **Assessment-source note:** A separate original official Incubyte assessment/Kata document was not available in the supplied project files. This README documents the supplied project brief and its implementation. Cross-check the final submission against the official assessment document before submitting.

## Features

### User

- Register and log in with password hashing using bcrypt and JWT authentication.
- Maintain persistent user sessions.
- Browse upcoming events and search by name, venue, category, date range, and price range.
- View event details.
- Book tickets by selecting the required quantity.
- View personal booking history.
- Cancel eligible bookings before the event starts.

### Administrator

- Authenticate using role-based access.
- Create, edit, and delete eligible events.
- Increase available ticket inventory.
- View event and booking statistics.
- View confirmed and cancelled bookings.
- Monitor available ticket inventory.
- View revenue from confirmed bookings.
- Review recent bookings across users.

### Booking Integrity

- The backend calculates ticket prices and booking totals.
- Booking records maintain per-ticket and total-price snapshots.
- Conditional atomic updates help prevent ticket overselling.
- Cancellation uses a conditional status transition.
- Seats are restored when a booking is successfully cancelled.
- Duplicate cancellation is prevented.
- Multi-document transactions are enabled only when the MongoDB deployment supports them.
- Standalone MongoDB deployments use atomic updates and compensation as a fallback.

## Technology Stack

| Layer             | Technologies                             |
| ----------------- | ---------------------------------------- |
| Frontend          | React, TypeScript, Vite                  |
| Styling           | Tailwind CSS                             |
| Backend           | Node.js, Express, TypeScript             |
| Database          | MongoDB                                  |
| ODM               | Mongoose                                 |
| Authentication    | JWT, bcrypt                              |
| API Communication | Axios                                    |
| Testing           | Vitest, React Testing Library, Supertest |

## Architecture

```text
Browser
  React + TypeScript + Vite + Tailwind
             |
             | Axios / Bearer JWT
             v
  Express REST API (TypeScript)
             |
             | Mongoose
             v
          MongoDB
```

## Repository Layout

```text
EventSphere-fullstack/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   ├── tests/
│   ├── integration/
│   ├── docs/
│   ├── package.json
│   └── .env.example
│
├── eventsphere-frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   └── utils/
│   ├── package.json
│   └── .env.example
│
├── prompts/
├── docs/
├── screenshots/
│   ├── homepage.png
│   ├── event-booking.png
│   ├── my-bookings.png
│   └── admin-dashboard.png
│
└── README.md
```

> The screenshot filenames above are expected filenames. Include them only after the actual screenshots have been added. Verify the folder names against your final project before submission.

## Requirements

- Node.js 20 or later.
- npm.
- MongoDB 7 or later.
- Visual Studio Code (recommended).

For multi-document transaction support, use MongoDB Atlas or a replica-set deployment. A standalone MongoDB deployment uses the documented atomic-update and compensation approach.

## Installation and Setup

### 1. Clone or Download the Project

Download or clone the repository and open the project folder in Visual Studio Code.

### 2. Start MongoDB

Start your local MongoDB service or configure a MongoDB Atlas connection.

Default local database URI:

```text
mongodb://127.0.0.1:27017/eventsphere
```

### 3. Configure the Backend

Open a terminal in the project root:

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and configure the environment variables.

Example configuration:

```env
NODE_ENV=development
PORT=8080

MONGODB_URI=mongodb://127.0.0.1:27017/eventsphere
MONGODB_URI_TEST=mongodb://127.0.0.1:27017/eventsphere_test

JWT_SECRET=your-strong-random-secret
JWT_EXPIRES_IN=7d
BCRYPT_ROUNDS=10

EVENT_TIMEZONE=Asia/Kolkata

CORS_ORIGIN=http://localhost:5173
CORS_ORIGINS=http://localhost:5173

SEED_ADMIN_EMAIL=admin@eventsphere.test
SEED_ADMIN_PASSWORD=change-this-password
SEED_ADMIN_NAME=EventSphere Admin
```

Use a strong, unique JWT secret and administrator password. Never commit `.env` files or private credentials to GitHub.

### 4. Seed the Database

Run:

```bash
npm run seed
```

The seed script creates the administrator account and sample events.

The example configuration uses the following development administrator email unless you override it:

```text
Email: admin@eventsphere.test
Password: Set your configured SEED_ADMIN_PASSWORD
```

Change the sample password before using the application outside local development. If you change the seed credentials, use the same configured credentials when logging in.

Public registration creates regular USER accounts; it does not assign ADMIN privileges.

### 5. Start the Backend

Run:

```bash
npm run dev
```

The backend API runs at:

```text
http://localhost:8080
```

Health endpoint:

```text
http://localhost:8080/api/health
```

### 6. Configure the Frontend

Open a second terminal:

```bash
cd eventsphere-frontend
npm install
```

Copy `.env.example` to `.env` and configure:

```env
VITE_API_BASE_URL=http://localhost:8080
```

### 7. Start the Frontend

Run:

```bash
npm run dev
```

Open the Vite URL shown in the terminal, normally:

```text
http://localhost:5173
```

Both the backend and frontend terminals must remain running while using the local application.

## API Documentation

All event and booking routes require authentication unless otherwise specified. Administrator routes require the `ADMIN` role.

| Method | Endpoint                       | Access        | Description               |
| ------ | ------------------------------ | ------------- | ------------------------- |
| GET    | `/api/health`                  | Public        | API health check          |
| POST   | `/api/auth/register`           | Public        | Register a user           |
| POST   | `/api/auth/login`              | Public        | User login                |
| GET    | `/api/events`                  | Authenticated | List upcoming events      |
| GET    | `/api/events/search`           | Authenticated | Search and filter events  |
| GET    | `/api/events/:id`              | Authenticated | View event details        |
| POST   | `/api/events`                  | ADMIN         | Create an event           |
| PUT    | `/api/events/:id`              | ADMIN         | Update an event           |
| DELETE | `/api/events/:id`              | ADMIN         | Delete an eligible event  |
| POST   | `/api/events/:id/add-seats`    | ADMIN         | Increase ticket inventory |
| POST   | `/api/events/:id/book`         | Authenticated | Book event tickets        |
| GET    | `/api/bookings/me`             | Authenticated | View personal bookings    |
| POST   | `/api/bookings/:id/cancel`     | Booking owner | Cancel a booking          |
| GET    | `/api/admin/events`            | ADMIN         | View all events           |
| GET    | `/api/admin/stats`             | ADMIN         | View dashboard statistics |
| GET    | `/api/admin/bookings?limit=50` | ADMIN         | View recent bookings      |

Successful API responses use JSON with `success: true`.

Error responses use the following structure:

```json
{
  "success": false,
  "message": "Error description"
}
```

For detailed request and response examples, refer to:

```text
backend/docs/API_EXAMPLES.md
```

## Database Models

### User

Stores user information:

- Full name.
- Normalized email address.
- Hashed password.
- User role.
- Timestamps.

### Event

Stores event information:

- Unique event code.
- Event name.
- Venue.
- Category.
- Event date and time.
- Ticket price.
- Total seats.
- Available seats.
- Optional description and image information.
- Featured-event information.
- Timestamps.

### Booking

Stores booking information:

- User reference.
- Event reference.
- Number of tickets.
- Per-ticket price snapshot.
- Total-price snapshot.
- Booking date.
- Booking status.
- Optional cancellation timestamp.

## Testing

The project uses Vitest for automated testing. The backend test suite also uses Supertest, while the frontend uses React Testing Library and jsdom.

### Backend Tests

Run:

```bash
cd backend
npm test
```

**Actual local test results:**

| Test Suite     | Passed Tests |
| -------------- | -----------: |
| Events         |           52 |
| Booking        |           26 |
| Authentication |           26 |
| Concurrency    |            6 |
| Cancellation   |            8 |
| Units          |           25 |
| Admin          |            4 |
| Transactions   |            2 |
| **Total**      |      **149** |

Result:

```text
Test Files  8 passed (8)
Tests       149 passed (149)
```

The concurrency tests verified that 30 simultaneous one-ticket booking requests for an event with five available seats resulted in exactly five successful bookings and 25 rejected requests. The final available seat count was zero.

### Frontend Tests

Run:

```bash
cd eventsphere-frontend
npm test
```

**Actual local test results:**

| Test File               | Passed Tests |
| ----------------------- | -----------: |
| ProtectedRoute.test.tsx |            4 |
| AuthPages.test.tsx      |            2 |
| eventService.test.ts    |            1 |
| businessRules.test.ts   |            9 |
| **Total**               |       **16** |

Result:

```text
Test Files  4 passed (4)
Tests       16 passed (16)
```

### Automated Test Summary

| Component | Tests Passed |
| --------- | -----------: |
| Backend   |          149 |
| Frontend  |           16 |
| **Total** |      **165** |

All 165 automated tests passed during local verification on 13 December 2026.

## Production Builds

### Frontend Build

Command:

```bash
cd eventsphere-frontend
npm run build
```

Result:

```text
tsc && vite build

1667 modules transformed.
✓ built successfully
```

The frontend production files were generated in the `dist/` directory.

### Backend Build

Command:

```bash
cd backend
npm run build
```

Result:

```text
> eventsphere-backend@1.0.0 build
> tsc -p tsconfig.build.json
```

The backend TypeScript production build completed successfully without compilation errors.

## Manual Application Verification

The following application workflows were manually checked during local testing:

- User registration and login.
- Event listing and browsing.
- Event search and filtering.
- Ticket booking.
- Viewing personal booking history.
- Booking cancellation.
- Ticket inventory restoration after cancellation.
- Administrator login.
- Event management through the admin dashboard.
- Viewing booking statistics.

These checks represent local manual testing and are separate from the automated test results.

## TDD and Git History

The project includes automated unit and integration tests covering authentication, event management, booking rules, cancellation, concurrency, and administrator functionality.

The test suite provides verification of the implemented business rules.

**TDD evidence:** The available project history does not independently establish a complete historical RED-GREEN-REFACTOR cycle for every feature. Any additional TDD evidence should be included only when supported by actual development records.

Git commits should accurately represent the development work performed. Do not create artificial historical commits or claim a workflow that was not followed.

## My AI Usage

AI assistance was used during development for:

- Understanding and debugging TypeScript and React errors.
- Reviewing backend API integration.
- Improving test coverage.
- Troubleshooting frontend and backend issues.
- Reviewing documentation and README structure.
- Understanding booking integrity and concurrency handling.

AI-generated suggestions were reviewed, tested, and adapted as part of the development process.

Original AI prompts and conversation records should be included in the `prompts/` directory when available. Do not represent reconstructed prompts as original conversation exports.

## Verification Status and Known Limitations

- Backend automated tests: 149 passed.
- Frontend automated tests: 16 passed.
- Total automated tests: 165 passed.
- Frontend production build: successful.
- Backend production build: successful.
- MongoDB standalone deployments do not support multi-document transactions. The application uses atomic updates and compensation as a fallback.
- Multi-document transaction support requires a MongoDB replica-set deployment.
- Manual application checks were performed locally.
- Screenshots should be included in the `screenshots/` directory as actual application evidence.
- Original assessment requirements should be cross-checked against the official assessment document before submission.

## Final Submission Checklist

- [ ] Complete source code included.
- [ ] Frontend and backend setup instructions included.
- [ ] Environment example files included.
- [ ] Automated test results documented.
- [ ] Frontend and backend production builds verified.
- [ ] Screenshots added to the `screenshots/` directory.
- [ ] Original AI prompts and conversation evidence included where required.
- [ ] Git history reviewed.
- [ ] No `.env` files, passwords, JWT secrets, or other private credentials committed.
- [ ] Final project checked against the official assessment guidelines.

---

**Project:** EventSphere – Full-Stack Event Ticket Booking System

**Frontend:** React, TypeScript, Vite

**Backend:** Node.js, Express, TypeScript

**Database:** MongoDB

**Testing:** Vitest, Supertest, React Testing Library
