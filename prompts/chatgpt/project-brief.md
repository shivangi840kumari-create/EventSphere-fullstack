# MASTER PROJECT PROMPT: Build and Complete the Entire EventSphere Full-Stack Application According to Incubyte Assessment Guidelines

Act as a senior full-stack software engineer, solution architect, UI/UX preservation specialist, backend developer, database architect, QA engineer, and technical mentor.

I have provided:

1. My existing EventSphere frontend project (React, TypeScript, Vite and Tailwind CSS).
2. The complete Incubyte TDD Kata: Event Ticket Booking System assessment requirements.
3. My existing project files, if provided.

Your responsibility is to develop, integrate, test, and complete the **ENTIRE EventSphere application — frontend + backend + database + authentication + APIs + testing + documentation + Git workflow**.

This is a complete full-stack project assignment, NOT a backend-only task and NOT a frontend-only task.

The final deliverable must be one fully functional, integrated, professional Event Ticket Booking System that satisfies all company requirements.

# 1. MOST IMPORTANT: USE MY EXISTING FRONTEND AS THE FOUNDATION

I have already provided an existing frontend folder.

You MUST inspect and use this frontend as the starting point.

### Preserve the existing design

- Do not redesign my existing frontend.
- Do not replace the existing React application.
- Do not change its color palette, typography, layouts, spacing, animations, or visual identity.
- Do not remove existing pages, components, images, icons, or assets.
- Do not replace the existing Tailwind CSS setup.
- Do not create an unrelated frontend.
- Do not discard existing functionality.

Keep the existing visual design intact.

### What you must do with the frontend

- Understand every existing page and component.
- Identify existing frontend functionality.
- Connect existing pages and forms to the backend.
- Replace mock data with real database-backed data where appropriate.
- Connect buttons, forms, search, booking, cancellation, and admin operations.
- Add necessary loading, validation, success, and error states using existing design patterns.
- Fix broken functionality without unnecessarily changing the appearance.
- Make all existing frontend pages work with the real backend.

If a visual or structural change is genuinely necessary, explain why and make the smallest possible change.

# 2. FIRST: AUDIT THE ENTIRE PROJECT

Before writing or modifying code, inspect the entire uploaded project.

### Frontend inspection

Inspect:

- Folder structure.
- package.json and dependencies.
- React components.
- Pages and routing.
- Existing UI components.
- Authentication context.
- Login and registration forms.
- Event listing.
- Event details.
- Search and filtering.
- Ticket quantity selection.
- Booking functionality.
- My Bookings page.
- Cancellation functionality.
- Admin dashboard.
- API service files.
- TypeScript interfaces.
- Mock data.
- Environment variables.
- Existing images and assets.

### Backend inspection

If an existing backend is provided, inspect:

- Existing server setup.
- API routes.
- Controllers.
- Services.
- Models.
- Middleware.
- Database connection.
- Authentication.
- Validation.
- Error handling.
- Existing tests.
- Environment configuration.

Do not create a duplicate backend if a suitable implementation already exists. Extend and correct the existing one.

### Deliver an initial audit

Before making major changes, provide:

1. Existing frontend architecture.
2. Existing backend architecture, if present.
3. Existing working features.
4. Missing features.
5. Frontend-backend integration gaps.
6. Company assessment compliance gaps.
7. Proposed implementation plan.
8. Files that need modification.

Create a feature mapping:

| Feature | Existing frontend | Required backend | Integration status |
|---|---|---|---|
| Registration | Existing registration page | Register API | Verify |
| Login | Existing login page | Login API + JWT | Verify |
| Event listing | Existing event pages | Events API | Verify |
| Search | Existing filters | Search API | Verify |
| Event details | Existing details page | Event details API | Verify |
| Ticket booking | Existing booking UI | Booking API | Verify |
| My Bookings | Existing page | User booking API | Verify |
| Cancellation | Existing action | Cancellation API | Verify |
| Admin dashboard | Existing dashboard | Admin APIs | Verify |

Adjust the mapping to match the actual source code.

# 3. COMPLETE APPLICATION TECHNOLOGY STACK

Use the following stack unless the existing project requires a compatible adjustment:

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Axios or the existing HTTP client
- Existing UI libraries and components

### Backend
- Node.js
- TypeScript
- Express.js
- RESTful APIs
- JWT
- bcryptjs
- Zod or equivalent validation

### Database
- MongoDB
- Mongoose

### Testing
- Jest or Vitest
- Supertest
- React Testing Library
- Appropriate frontend integration/component tests

Use the existing package versions where practical. Avoid unnecessary dependency upgrades.

# 4. COMPLETE USER AUTHENTICATION

Implement and integrate:

- User registration.
- User login.
- Password hashing.
- JWT generation and verification.
- Authentication persistence.
- Protected routes.
- User roles: USER and ADMIN.
- Admin-only access.
- Logout.
- Proper validation and error messages.

Mandatory endpoints:

- POST `/api/auth/register`
- POST `/api/auth/login`

Additional endpoints may be implemented when required by the existing frontend.

Ensure that registration and login work through the existing frontend forms.

# 5. COMPLETE EVENT MANAGEMENT SYSTEM

Every event must contain:

- Unique event ID.
- Unique event code.
- Event name.
- Venue.
- Category.
- Event date and time.
- Ticket price.
- Available seats.
- Optional description and event image information where required by the existing frontend.

Mandatory endpoints:

| Method | Endpoint | Permission |
|---|---|---|
| POST | `/api/events` | Admin only |
| GET | `/api/events` | Authenticated |
| GET | `/api/events/search` | Authenticated |
| PUT | `/api/events/:id` | Admin only |
| DELETE | `/api/events/:id` | Admin only |

Implement:

- Event creation.
- Event listing.
- Event details.
- Event updating.
- Event deletion.
- Search by name.
- Search by venue.
- Search by category.
- Date range filtering.
- Price range filtering.
- Pagination where appropriate.
- Admin event management.

Connect all these operations to the existing frontend.

# 6. COMPLETE TICKET BOOKING SYSTEM

Mandatory endpoint:

POST `/api/events/:id/book`

Example request:

`{ "tickets": 2 }`

Implement the following business rules:

1. User must be authenticated.
2. Event must exist.
3. Event must not have started.
4. Ticket quantity must be a positive integer.
5. Ticket quantity must not exceed available seats.
6. Total price must be calculated on the backend.
7. Available seats must decrease after successful booking.
8. Booking must be saved in MongoDB.
9. Invalid bookings must not change seat availability.
10. Prevent overbooking during concurrent requests.

Each booking must contain:

- User reference.
- Event reference.
- Number of tickets.
- Total price snapshot.
- Booking date and time.
- Status (`confirmed` or `cancelled`).

Calculate:

`totalPrice = ticketPriceAtBooking × tickets`

The original booking price must remain unchanged if the event price is updated later.

# 7. BOOKING HISTORY AND CANCELLATION

Implement:

GET `/api/bookings/me`

Return only the logged-in user's bookings.

Include all information required by the existing My Bookings frontend.

Implement:

POST `/api/bookings/:id/cancel`

Rules:

- Only the original booking owner can cancel.
- Cancellation is allowed only before the event starts.
- A booking cannot be cancelled twice.
- Booking status changes to cancelled.
- Cancelled seats are restored.
- Prevent double restoration and concurrency issues.

Connect the existing booking history and cancellation UI to these endpoints.

# 8. ADMIN DASHBOARD AND MANAGEMENT

Inspect the existing admin dashboard and implement the backend functionality it requires.

Support:

- Total events.
- Total bookings.
- Confirmed bookings.
- Cancelled bookings.
- Revenue.
- Event management.
- Booking management.
- Adding seats to events.

Mandatory endpoint:

POST `/api/events/:id/add-seats`

Example:

`{ "seats": 50 }`

Only ADMIN users may access it.

Add appropriate admin statistics endpoints if necessary.

Statistics must be calculated from actual database records, not hardcoded values or the administrator's personal booking history.

# 9. DATABASE ARCHITECTURE

Create or improve:

- User model.
- Event model.
- Booking model.

Requirements:

- Unique email index.
- Unique event code index.
- Proper database references.
- Input validation.
- Timestamps.
- Safe inventory updates.
- Historical booking price snapshots.
- Consistent cancellation records.

Use MongoDB transactions where supported. For standalone local MongoDB, use safe atomic updates and carefully designed compensation logic.

# 10. COMPLETE FRONTEND-BACKEND INTEGRATION

This is a core part of the assignment.

The frontend and backend must function as ONE application.

You must:

1. Configure the frontend API base URL.
2. Connect registration and login.
3. Connect JWT authentication.
4. Connect protected routes.
5. Connect event listing and details.
6. Connect search and filters.
7. Connect ticket booking.
8. Connect booking history.
9. Connect cancellation.
10. Connect admin event management.
11. Connect admin statistics.
12. Replace relevant mock data with actual API data.
13. Handle API errors properly.
14. Verify the correct CORS configuration.
15. Verify actual frontend and backend ports.

Do not simply implement APIs and stop. Test them through the actual frontend.

Do not leave any visible button or form as a nonfunctional placeholder when it represents an assessment feature.

Preserve the existing frontend appearance throughout integration.

# 11. TDD — RED, GREEN, REFACTOR

TDD is mandatory.

Write tests before implementing the associated business logic.

Follow:

RED → GREEN → REFACTOR.

### Backend tests

Include:

- Registration.
- Duplicate registration.
- Login.
- Invalid login.
- JWT verification.
- Admin authorization.
- Event creation.
- Event updates.
- Duplicate event code.
- Event searching.
- Ticket validation.
- Booking past events.
- Insufficient seats.
- Successful booking.
- Concurrent booking.
- Booking price snapshot.
- Booking history ownership.
- Cancellation ownership.
- Double cancellation.
- Cancellation after event start.
- Seat restoration.

### Frontend tests

Test important user-facing behavior:

- Registration validation.
- Login flow.
- Authentication state.
- Protected routes.
- Event rendering.
- Search and filters.
- Ticket selection.
- Booking success and failure.
- Booking history.
- Cancellation.
- Admin-only actions.

Run tests and report actual results.

Do not claim a test passed if it was not executed.

# 12. CLEAN CODE AND SOFTWARE DESIGN

Follow SOLID principles where appropriate.

Use:

- Clear naming conventions.
- Modular architecture.
- Separation of concerns.
- Reusable components where justified.
- Centralized API error handling.
- Proper validation.
- Readable services and controllers.
- Meaningful comments.
- Avoidance of unnecessary abstraction.
- No duplicated business logic.

Keep frontend and backend code maintainable.

# 13. GIT AND VERSION CONTROL

Use Git throughout development.

Commit frequently with meaningful messages.

Examples:

- `test: add authentication registration tests`
- `feat: implement user registration`
- `refactor: improve authentication validation`
- `test: add event inventory tests`
- `feat: implement ticket booking`
- `feat: integrate event listing with backend`
- `test: cover booking cancellation scenarios`

Maintain genuine Red-Green-Refactor development history.

Do not create one huge commit at the end.

Do not fabricate historical commits.

# 14. AI USAGE POLICY AND CO-AUTHORSHIP

The company explicitly encourages AI usage but requires transparency.

For every commit where AI assisted with code generation, tests, debugging, or implementation, include the AI co-author trailer.

Example:

`git commit -m "feat: implement registration endpoint

Used Claude to generate the initial controller and service structure.
Reviewed the generated code and implemented additional validation.

Co-authored-by: Claude <AI@users.noreply.github.com>"`

Follow the exact format and identity requirements in the assessment.

Do not falsely claim that AI tools performed work they did not perform.

# 15. README AND PROJECT DOCUMENTATION

Maintain one complete root README.md.

Include:

- Project overview.
- Problem statement.
- Features.
- Frontend technology stack.
- Backend technology stack.
- Database design.
- Architecture.
- Folder structure.
- Installation.
- Environment configuration.
- How to run the entire application.
- API documentation.
- Authentication and authorization.
- Testing instructions.
- TDD methodology.
- Git workflow.
- Screenshots.
- My AI Usage.

### My AI Usage section

Describe:

- Which AI tools were used.
- How each tool contributed.
- What code, tests, debugging or planning they assisted with.
- How you reviewed and verified AI-generated work.
- Your personal reflection on using AI.

Be transparent and accurate.

# 16. ORIGINAL AI CONVERSATION HISTORY

Create a `prompts/` directory.

Preserve the original relevant AI conversations, including prompts and responses, without replacing them with summaries.

Suggested organization:

prompts/
- claude/
- gemini/
- chatgpt/

Remove secrets, passwords, tokens and private information.

Do not fabricate conversation histories.

# 17. PROJECT STRUCTURE

Maintain one integrated repository, for example:

eventsphere/
  backend/
    src/
    tests/
    package.json
    .env.example

  eventsphere-frontend/
    src/
    public/
    package.json

  prompts/
  screenshots/
  README.md
  .gitignore

  .git/

Adapt this structure to the existing project rather than moving or deleting files unnecessarily.

# 18. ENVIRONMENT AND SECURITY

Create `.env.example` containing required configuration:

- NODE_ENV
- PORT
- MONGODB_URI
- MONGODB_URI_TEST
- JWT_SECRET
- JWT_EXPIRES_IN
- CORS_ORIGIN
- Other required settings.

Never expose secrets in source code.

Ensure `.gitignore` excludes:

- `.env`
- `node_modules`
- `dist`
- `coverage`
- logs
- generated temporary files.

# 19. FINAL END-TO-END VERIFICATION

Test the complete application as a real user would.

### User workflow

1. Open the application.
2. Register a new user.
3. Log in.
4. View upcoming events.
5. Search by name.
6. Filter by venue, category, date and price.
7. Open event details.
8. Select ticket quantity.
9. Book tickets.
10. Verify available seats decrease.
11. Open My Bookings.
12. Verify booking information.
13. Cancel a booking.
14. Verify available seats are restored.
15. Verify the cancelled status.

### Admin workflow

1. Log in as an administrator.
2. Open the admin dashboard.
3. Create an event.
4. Update an event.
5. Delete an event.
6. Add seats.
7. View booking statistics.
8. Verify total bookings and revenue against actual database records.

### Error scenarios

Test:

- Duplicate event codes.
- Invalid ticket quantity.
- Insufficient seats.
- Past event booking.
- Unauthorized access.
- Unauthorized cancellation.
- Double cancellation.
- Invalid credentials.
- Invalid tokens.

Fix issues before declaring the application complete.

# 20. FINAL DELIVERABLE AND REPORT

The final result must be ONE complete EventSphere full-stack application.

Provide:

1. Complete frontend using my existing design.
2. Complete backend with all mandatory APIs.
3. Connected MongoDB database.
4. Working authentication and authorization.
5. Functional event management.
6. Functional booking and cancellation.
7. Working admin dashboard.
8. Fully integrated frontend and backend.
9. Backend and frontend tests.
10. TDD evidence in genuine Git history.
11. AI co-author commit trailers.
12. Complete README with My AI Usage.
13. Original AI conversation history in prompts/.
14. Screenshots of the working application.
15. Clear local setup and execution instructions.

At the end, report:

- What existed before development.
- What you changed and why.
- All files created and modified.
- Completed frontend functionality.
- Completed backend functionality.
- API mapping.
- Database schema.
- Test coverage and actual test results.
- Git commit history.
- Assessment compliance checklist.
- Remaining issues, if any.
- Exact commands to start the complete application.

# 21. STRICT EXECUTION RULES

- This is a COMPLETE FULL-STACK PROJECT, not a backend-only assignment.
- Do not develop frontend and backend as disconnected deliverables.
- Use my uploaded frontend as the foundation.
- Preserve its existing design.
- Build the backend to match the existing frontend.
- Make necessary frontend integration changes without redesigning it.
- Follow every Incubyte requirement.
- Do not skip TDD.
- Do not invent test results.
- Do not fabricate Git history or AI conversations.
- Do not hardcode mock data as a replacement for database functionality.
- Do not overwrite existing files without inspecting them.
- Do not stop after producing a plan.
- Work through implementation, integration, testing and documentation.
- If a requirement conflicts with the existing project, explain it and choose the smallest appropriate change.

If you cannot access or modify files directly in your environment, provide exact file paths and complete code changes rather than pretending the work was completed.

**FINAL OBJECTIVE: Deliver a complete, professional, fully functional EventSphere Full-Stack Event Ticket Booking System using my existing frontend design, a real integrated backend, persistent MongoDB storage, complete business logic, automated tests, genuine TDD Git history, and all Incubyte submission requirements.**