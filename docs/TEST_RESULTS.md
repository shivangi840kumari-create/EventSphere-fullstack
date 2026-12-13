# EventSphere – Test Results

**Verification date:** 13 December 2026

## 1. Backend Automated Tests

**Command:** `npm test`  
**Directory:** `backend/`

Result: **149 tests passed across 8 test files.**

| Test suite     | Tests passed |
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

### Concurrency verification

The concurrency test checked 30 simultaneous requests for one ticket when only 5 seats were available.

- Successful bookings: 5
- Rejected bookings: 25
- Remaining available seats: 0

## 2. Frontend Automated Tests

**Command:** `npm test`  
**Directory:** `eventsphere-frontend/`

Result: **16 tests passed across 4 test files.**

| Test suite           | Tests passed |
| -------------------- | -----------: |
| ProtectedRoute       |            4 |
| Authentication pages |            2 |
| Event service        |            1 |
| Business rules       |            9 |
| **Total**            |       **16** |

## 3. Build Verification

### Backend

**Command:** `npm run build`

Result: Successful TypeScript compilation using `tsc -p tsconfig.build.json`.

### Frontend

**Command:** `npm run build`

Result: Successful TypeScript compilation and Vite production build. The build transformed 1667 modules.

## 4. Manual Functional Verification

The following application workflows were manually checked by the developer:

- User registration and login.
- Event browsing and searching.
- Event booking.
- My Bookings page.
- Booking cancellation.
- Seat availability restoration.
- Admin dashboard and event management.

These are manual checks, not automated browser end-to-end test results.

## 5. Database Notes

The application was tested with MongoDB in standalone mode.

The backend reported that multi-document transactions were unavailable and used its atomic-update and compensation fallback. Replica-set or MongoDB Atlas configuration is required for transaction support.

## 6. Overall Results

| Category                  | Result                     |
| ------------------------- | -------------------------- |
| Backend automated tests   | 149 passed                 |
| Frontend automated tests  | 16 passed                  |
| Total automated tests     | **165 passed**             |
| Backend production build  | Successful                 |
| Frontend production build | Successful                 |
| Manual functional checks  | Reported successful        |
| Automated browser E2E     | Not independently verified |

**Note:** These results are based on the developer's local Windows terminal outputs shared during project verification on 13 December 2026. They are separate from checks performed in another workspace where dependencies were unavailable.

## 7. Verification Limitations

- Automated browser-based end-to-end testing has not been independently verified.
- Transaction behavior was tested in MongoDB standalone mode using the application's fallback strategy.
- The reported test results reflect local execution and should not be interpreted as independent CI verification.
