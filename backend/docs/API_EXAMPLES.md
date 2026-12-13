# EventSphere API - real example requests & responses

Captured from the running server (`node dist/server.js`) against a real MongoDB. JWTs are replaced by `<jwt>`; ids and timestamps are the real values from that run.

### Register

Request:
```http
POST /api/auth/register
```
```json
{
  "fullName": "Asha Rao",
  "email": "asha1797140493@example.com",
  "password": "secret123"
}
```
Response `201`:
```json
{
  "success": true,
  "message": "Registration successful",
  "token": "<jwt>",
  "user": {
    "id": "6b1e300d53b3347aa6d6d4a6",
    "fullName": "Asha Rao",
    "name": "Asha Rao",
    "email": "asha1797140493@example.com",
    "role": "USER",
    "createdAt": "2026-12-13T05:41:33.383Z",
    "updatedAt": "2026-12-13T05:41:33.383Z"
  }
}
```

### Register - duplicate email (409)

Request:
```http
POST /api/auth/register
```
```json
{
  "fullName": "Asha Rao",
  "email": "asha1797140493@example.com",
  "password": "secret123"
}
```
Response `409`:
```json
{
  "success": false,
  "message": "Email is already registered"
}
```

### Login - invalid credentials (401)

Request:
```http
POST /api/auth/login
```
```json
{
  "email": "asha1797140493@example.com",
  "password": "wrong"
}
```
Response `401`:
```json
{
  "success": false,
  "message": "Invalid email or password"
}
```

### Login (user)

Request:
```http
POST /api/auth/login
```
```json
{
  "email": "asha1797140493@example.com",
  "password": "secret123"
}
```
Response `200`:
```json
{
  "success": true,
  "message": "Login successful",
  "token": "<jwt>",
  "user": {
    "id": "6b1e300d53b3347aa6d6d4a6",
    "fullName": "Asha Rao",
    "name": "Asha Rao",
    "email": "asha1797140493@example.com",
    "role": "USER",
    "createdAt": "2026-12-13T05:41:33.383Z",
    "updatedAt": "2026-12-13T05:41:33.383Z"
  }
}
```

### Login (admin, created by `npm run seed`)

Request:
```http
POST /api/auth/login
```
```json
{
  "email": "admin@eventsphere.test",
  "password": "Admin@12345"
}
```
Response `200`:
```json
{
  "success": true,
  "message": "Login successful",
  "token": "<jwt>",
  "user": {
    "id": "6b1e2faa8eaa0fda77cfbb98",
    "fullName": "EventSphere Admin",
    "name": "EventSphere Admin",
    "email": "admin@eventsphere.test",
    "role": "ADMIN",
    "createdAt": "2026-12-13T05:39:54.793Z",
    "updatedAt": "2026-12-13T05:39:54.793Z"
  }
}
```

### Create event (admin)

Request:
```http
POST /api/events
Authorization: Bearer <token>
```
```json
{
  "eventCode": "DEMO-1797140493",
  "name": "Jazz Under The Stars",
  "description": "Open-air jazz night",
  "venue": "Riverside Park, Pune",
  "category": "Concert",
  "date": "2027-01-02",
  "time": "19:30",
  "price": 499.5,
  "availableSeats": 100
}
```
Response `201`:
```json
{
  "success": true,
  "message": "Event created",
  "data": {
    "id": "6b1e300d53b3347aa6d6d4a7",
    "eventCode": "DEMO-1797140493",
    "name": "Jazz Under The Stars",
    "description": "Open-air jazz night",
    "venue": "Riverside Park, Pune",
    "category": "Concert",
    "date": "2027-01-02",
    "time": "19:30",
    "dateTime": "2027-01-02T14:00:00.000Z",
    "price": 499.5,
    "totalSeats": 100,
    "availableSeats": 100,
    "featured": false,
    "createdAt": "2026-12-13T05:41:33.695Z",
    "updatedAt": "2026-12-13T05:41:33.695Z"
  }
}
```

### Create event - duplicate code (409)

Request:
```http
POST /api/events
Authorization: Bearer <token>
```
```json
{
  "eventCode": "DEMO-1797140493",
  "name": "X",
  "venue": "Y",
  "category": "Sports",
  "date": "2027-01-02",
  "time": "10:00",
  "price": 1,
  "availableSeats": 1
}
```
Response `409`:
```json
{
  "success": false,
  "message": "Event code \"DEMO-1797140493\" already exists"
}
```

### Create event as USER (403)

Request:
```http
POST /api/events
Authorization: Bearer <token>
```
```json
{
  "eventCode": "Z"
}
```
Response `403`:
```json
{
  "success": false,
  "message": "Admin access required"
}
```

### Create event without token (401)

Request:
```http
POST /api/events
```
```json
{
  "eventCode": "Z"
}
```
Response `401`:
```json
{
  "success": false,
  "message": "Authentication required: missing Bearer token"
}
```

### List upcoming events

Request:
```http
GET /api/events
Authorization: Bearer <token>
```
Response `200`:
```json
{
  "success": true,
  "count": 7,
  "data": [
    {
      "id": "6b1e2faa8eaa0fda77cfbb9b",
      "eventCode": "EVT-SPT-001",
      "name": "City Derby Football Final",
      "description": "City Derby Football Final at National Stadium, Delhi.",
      "venue": "National Stadium, Delhi",
      "category": "Sports",
      "date": "2026-12-20",
      "time": "17:00",
      "dateTime": "2026-12-20T11:30:00.000Z",
      "price": 799,
      "totalSeats": 500,
      "availableSeats": 500,
      "featured": false,
      "createdAt": "2026-12-13T05:39:54.824Z",
      "updatedAt": "2026-12-13T05:39:54.824Z"
    },
    {
      "id": "6b1e2faa8eaa0fda77cfbb99",
      "eventCode": "EVT-CON-001",
      "name": "Neon Nights Live",
      "description": "Neon Nights Live at Arena Hall, Mumbai.",
      "venue": "Arena Hall, Mumbai",
      "category": "Concert",
      "date": "2026-12-27",
      "time": "19:30",
      "dateTime": "2026-12-27T14:00:00.000Z",
      "price": 1499,
      "totalSeats": 200,
      "availableSeats": 200,
      "featured": true,
      "createdAt": "2026-12-13T05:39:54.819Z",
      "updatedAt": "2026-12-13T05:39:54.819Z"
    },
    {
      "id": "6b1e2ff8428c79fe6b08ca74",
      "eventCode": "DEMO-1797140472",
      "name": "Jazz Under The Stars (Late Show)",
      "description": "Open-air jazz night",
      "venue": "Riverside Park, Pune",
      "category": "Concert",
      "date": "2027-01-02",
      "time": "19:30",
      "dateTime": "2027-01-02T14:00:00.000Z",
      "price": 549,
      "totalSeats": 150,
      "availableSeats": 150,
      "featured": false,
      "createdAt": "2026-12-13T05:41:12.881Z",
      "updatedAt": "2026-12-13T05:41:12.939Z"
    },
    {
      "id": "6b1e300d53b3347aa6d6d4a7",
      "eventCode": "DEMO-1797140493",
      "name": "Jazz Under The Stars",
      "description": "Open-air jazz night",
      "venue": "Riverside Park, Pune",
      "category": "Concert",
      "date": "2027-01-02",
      "time": "19:30",
      "dateTime": "2027-01-02T14:00:00.000Z",
      "price": 499.5,
      "totalSeats": 100,
      "availableSeats": 100,
      "featured": false,
      "createdAt": "2026-12-13T05:41:33.695Z",
      "updatedAt": "2026-12-13T05:41:33.695Z"
    },
    {
      "id": "6b1e2faa8eaa0fda77cfbb9c",
      "eventCode": "EVT-THR-001",
      "name": "The Last Act",
      "description": "The Last Act at Grand Playhouse, Kolkata.",
      "venue": "Grand Playhouse, Kolkata",
      "category": "Theatre",
      "date": "2027-01-03",
      "time": "20:00",
      "dateTime": "2027-01-03T14:30:00.000Z",
      "price": 999,
      "totalSeats": 120,
      "availableSeats": 120,
      "featured": false,
      "createdAt": "2026-12-13T05:39:54.826Z",
      "updatedAt": "2026-12-13T05:39:54.826Z"
    },
    {
      "id": "6b1e2faa8eaa0fda77cfbb9a",
      "eventCode": "EVT-CNF-001",
      "name": "DevSummit 2027",
      "description": "DevSummit 2027 at Convention Centre, Bengaluru.",
      "venue": "Convention Centre, Bengaluru",
      "category": "Conference",
      "date": "2027-01-12",
      "time": "09:30",
      "dateTime": "2027-01-12T04:00:00.000Z",
      "price": 4999,
      "totalSeats": 150,
      "availableSeats": 150,
      "featured": true,
      "createdAt": "2026-12-13T05:39:54.822Z",
      "updatedAt": "2026-12-13T05:39:54.822Z"
    },
    {
      "id": "6b1e2fe8428c79fe6b08ca71",
      "eventCode": "FE-1797140456159",
      "name": "Frontend Gig 2",
      "description": "d",
      "venue": "Hall 1",
      "category": "Concert",
      "date": "2031-03-10",
      "time": "19:00",
      "dateTime": "2031-03-10T13:30:00.000Z",
      "price": 25,
      "totalSeats": 8,
      "availableSeats": 8,
      "featured": false,
      "createdAt": "2026-12-13T05:40:56.649Z",
      "updatedAt": "2026-12-13T05:40:56.919Z"
    }
  ]
}
```

### Search events (multiple filters)

Request:
```http
GET /api/events/search?name=jazz&venue=riverside&category=Concert&startDate=2027-01-02&endDate=2027-01-02&minPrice=100&maxPrice=600
Authorization: Bearer <token>
```
Response `200`:
```json
{
  "success": true,
  "count": 2,
  "data": [
    {
      "id": "6b1e2ff8428c79fe6b08ca74",
      "eventCode": "DEMO-1797140472",
      "name": "Jazz Under The Stars (Late Show)",
      "description": "Open-air jazz night",
      "venue": "Riverside Park, Pune",
      "category": "Concert",
      "date": "2027-01-02",
      "time": "19:30",
      "dateTime": "2027-01-02T14:00:00.000Z",
      "price": 549,
      "totalSeats": 150,
      "availableSeats": 150,
      "featured": false,
      "createdAt": "2026-12-13T05:41:12.881Z",
      "updatedAt": "2026-12-13T05:41:12.939Z"
    },
    {
      "id": "6b1e300d53b3347aa6d6d4a7",
      "eventCode": "DEMO-1797140493",
      "name": "Jazz Under The Stars",
      "description": "Open-air jazz night",
      "venue": "Riverside Park, Pune",
      "category": "Concert",
      "date": "2027-01-02",
      "time": "19:30",
      "dateTime": "2027-01-02T14:00:00.000Z",
      "price": 499.5,
      "totalSeats": 100,
      "availableSeats": 100,
      "featured": false,
      "createdAt": "2026-12-13T05:41:33.695Z",
      "updatedAt": "2026-12-13T05:41:33.695Z"
    }
  ]
}
```

### Get one event

Request:
```http
GET /api/events/6b1e300d53b3347aa6d6d4a7
Authorization: Bearer <token>
```
Response `200`:
```json
{
  "success": true,
  "data": {
    "id": "6b1e300d53b3347aa6d6d4a7",
    "eventCode": "DEMO-1797140493",
    "name": "Jazz Under The Stars",
    "description": "Open-air jazz night",
    "venue": "Riverside Park, Pune",
    "category": "Concert",
    "date": "2027-01-02",
    "time": "19:30",
    "dateTime": "2027-01-02T14:00:00.000Z",
    "price": 499.5,
    "totalSeats": 100,
    "availableSeats": 100,
    "featured": false,
    "createdAt": "2026-12-13T05:41:33.695Z",
    "updatedAt": "2026-12-13T05:41:33.695Z"
  }
}
```

### Update event (admin)

Request:
```http
PUT /api/events/6b1e300d53b3347aa6d6d4a7
Authorization: Bearer <token>
```
```json
{
  "price": 549,
  "name": "Jazz Under The Stars (Late Show)"
}
```
Response `200`:
```json
{
  "success": true,
  "message": "Event updated",
  "data": {
    "id": "6b1e300d53b3347aa6d6d4a7",
    "eventCode": "DEMO-1797140493",
    "name": "Jazz Under The Stars (Late Show)",
    "description": "Open-air jazz night",
    "venue": "Riverside Park, Pune",
    "category": "Concert",
    "date": "2027-01-02",
    "time": "19:30",
    "dateTime": "2027-01-02T14:00:00.000Z",
    "price": 549,
    "totalSeats": 100,
    "availableSeats": 100,
    "featured": false,
    "createdAt": "2026-12-13T05:41:33.695Z",
    "updatedAt": "2026-12-13T05:41:33.730Z"
  }
}
```

### Add seats (admin)

Request:
```http
POST /api/events/6b1e300d53b3347aa6d6d4a7/add-seats
Authorization: Bearer <token>
```
```json
{
  "seats": 50
}
```
Response `200`:
```json
{
  "success": true,
  "message": "Seats added",
  "data": {
    "id": "6b1e300d53b3347aa6d6d4a7",
    "eventCode": "DEMO-1797140493",
    "name": "Jazz Under The Stars (Late Show)",
    "description": "Open-air jazz night",
    "venue": "Riverside Park, Pune",
    "category": "Concert",
    "date": "2027-01-02",
    "time": "19:30",
    "dateTime": "2027-01-02T14:00:00.000Z",
    "price": 549,
    "totalSeats": 150,
    "availableSeats": 150,
    "featured": false,
    "createdAt": "2026-12-13T05:41:33.695Z",
    "updatedAt": "2026-12-13T05:41:33.737Z"
  }
}
```

### Add seats - invalid (400)

Request:
```http
POST /api/events/6b1e300d53b3347aa6d6d4a7/add-seats
Authorization: Bearer <token>
```
```json
{
  "seats": -3
}
```
Response `400`:
```json
{
  "success": false,
  "message": "seats must be at least 1"
}
```

### Book tickets

Request:
```http
POST /api/events/6b1e300d53b3347aa6d6d4a7/book
Authorization: Bearer <token>
```
```json
{
  "tickets": 2
}
```
Response `201`:
```json
{
  "success": true,
  "message": "Booking confirmed",
  "booking": {
    "id": "6b1e300d53b3347aa6d6d4a8",
    "userId": "6b1e300d53b3347aa6d6d4a6",
    "eventId": "6b1e300d53b3347aa6d6d4a7",
    "eventCode": "DEMO-1797140493",
    "eventName": "Jazz Under The Stars (Late Show)",
    "eventDate": "2027-01-02",
    "eventTime": "19:30",
    "venue": "Riverside Park, Pune",
    "tickets": 2,
    "ticketsCount": 2,
    "pricePerTicket": 549,
    "totalPrice": 1098,
    "bookedAt": "2026-12-13T05:41:33.744Z",
    "status": "confirmed",
    "cancelledAt": null,
    "event": {
      "id": "6b1e300d53b3347aa6d6d4a7",
      "eventCode": "DEMO-1797140493",
      "name": "Jazz Under The Stars (Late Show)",
      "description": "Open-air jazz night",
      "venue": "Riverside Park, Pune",
      "category": "Concert",
      "date": "2027-01-02",
      "time": "19:30",
      "dateTime": "2027-01-02T14:00:00.000Z",
      "price": 549,
      "totalSeats": 150,
      "availableSeats": 148,
      "featured": false,
      "createdAt": "2026-12-13T05:41:33.695Z",
      "updatedAt": "2026-12-13T05:41:33.745Z"
    }
  },
  "availableSeats": 148
}
```

### Book - decimal quantity (400)

Request:
```http
POST /api/events/6b1e300d53b3347aa6d6d4a7/book
Authorization: Bearer <token>
```
```json
{
  "tickets": 1.5
}
```
Response `400`:
```json
{
  "success": false,
  "message": "tickets must be a whole number"
}
```

### Book - more than available (409)

Request:
```http
POST /api/events/6b1e300d53b3347aa6d6d4a7/book
Authorization: Bearer <token>
```
```json
{
  "tickets": 5000
}
```
Response `409`:
```json
{
  "success": false,
  "message": "Only 148 seats available, requested 5000",
  "details": {
    "availableSeats": 148,
    "requested": 5000
  }
}
```

### My bookings

Request:
```http
GET /api/bookings/me
Authorization: Bearer <token>
```
Response `200`:
```json
{
  "success": true,
  "count": 1,
  "data": [
    {
      "id": "6b1e300d53b3347aa6d6d4a8",
      "userId": "6b1e300d53b3347aa6d6d4a6",
      "eventId": "6b1e300d53b3347aa6d6d4a7",
      "eventCode": "DEMO-1797140493",
      "eventName": "Jazz Under The Stars (Late Show)",
      "eventDate": "2027-01-02",
      "eventTime": "19:30",
      "venue": "Riverside Park, Pune",
      "tickets": 2,
      "ticketsCount": 2,
      "pricePerTicket": 549,
      "totalPrice": 1098,
      "bookedAt": "2026-12-13T05:41:33.744Z",
      "status": "confirmed",
      "cancelledAt": null,
      "event": {
        "id": "6b1e300d53b3347aa6d6d4a7",
        "eventCode": "DEMO-1797140493",
        "name": "Jazz Under The Stars (Late Show)",
        "description": "Open-air jazz night",
        "venue": "Riverside Park, Pune",
        "category": "Concert",
        "date": "2027-01-02",
        "time": "19:30",
        "dateTime": "2027-01-02T14:00:00.000Z",
        "price": 549,
        "totalSeats": 150,
        "availableSeats": 148,
        "featured": false,
        "createdAt": "2026-12-13T05:41:33.695Z",
        "updatedAt": "2026-12-13T05:41:33.745Z"
      }
    }
  ]
}
```

### Cancel booking

Request:
```http
POST /api/bookings/6b1e300d53b3347aa6d6d4a8/cancel
Authorization: Bearer <token>
```
Response `200`:
```json
{
  "success": true,
  "message": "Booking cancelled; tickets returned to the event",
  "booking": {
    "id": "6b1e300d53b3347aa6d6d4a8",
    "userId": "6b1e300d53b3347aa6d6d4a6",
    "eventId": "6b1e300d53b3347aa6d6d4a7",
    "eventCode": "DEMO-1797140493",
    "eventName": "Jazz Under The Stars (Late Show)",
    "eventDate": "2027-01-02",
    "eventTime": "19:30",
    "venue": "Riverside Park, Pune",
    "tickets": 2,
    "ticketsCount": 2,
    "pricePerTicket": 549,
    "totalPrice": 1098,
    "bookedAt": "2026-12-13T05:41:33.744Z",
    "status": "cancelled",
    "cancelledAt": "2026-12-13T05:41:33.770Z",
    "event": {
      "id": "6b1e300d53b3347aa6d6d4a7",
      "eventCode": "DEMO-1797140493",
      "name": "Jazz Under The Stars (Late Show)",
      "description": "Open-air jazz night",
      "venue": "Riverside Park, Pune",
      "category": "Concert",
      "date": "2027-01-02",
      "time": "19:30",
      "dateTime": "2027-01-02T14:00:00.000Z",
      "price": 549,
      "totalSeats": 150,
      "availableSeats": 150,
      "featured": false,
      "createdAt": "2026-12-13T05:41:33.695Z",
      "updatedAt": "2026-12-13T05:41:33.772Z"
    }
  },
  "availableSeats": 150
}
```

### Cancel again (409)

Request:
```http
POST /api/bookings/6b1e300d53b3347aa6d6d4a8/cancel
Authorization: Bearer <token>
```
Response `409`:
```json
{
  "success": false,
  "message": "Booking is already cancelled"
}
```

### Cancel someone else's booking (403)

Request:
```http
POST /api/bookings/6b1e300d53b3347aa6d6d4a8/cancel
Authorization: Bearer <token>
```
Response `403`:
```json
{
  "success": false,
  "message": "You can only cancel your own bookings"
}
```

### Delete event with bookings (409)

Request:
```http
DELETE /api/events/6b1e300d53b3347aa6d6d4a7
Authorization: Bearer <token>
```
Response `409`:
```json
{
  "success": false,
  "message": "Cannot delete an event that has bookings. Cancel or keep the event instead."
}
```

### Create a throw-away event

Request:
```http
POST /api/events
Authorization: Bearer <token>
```
```json
{
  "eventCode": "TMP-1797140493",
  "name": "Temp",
  "venue": "V",
  "category": "Theatre",
  "date": "2027-01-02",
  "time": "10:00",
  "price": 10,
  "availableSeats": 5
}
```
Response `201`:
```json
{
  "success": true,
  "message": "Event created",
  "data": {
    "id": "6b1e300d53b3347aa6d6d4a9",
    "eventCode": "TMP-1797140493",
    "name": "Temp",
    "description": "",
    "venue": "V",
    "category": "Theatre",
    "date": "2027-01-02",
    "time": "10:00",
    "dateTime": "2027-01-02T04:30:00.000Z",
    "price": 10,
    "totalSeats": 5,
    "availableSeats": 5,
    "featured": false,
    "createdAt": "2026-12-13T05:41:33.786Z",
    "updatedAt": "2026-12-13T05:41:33.786Z"
  }
}
```

### Delete event (admin)

Request:
```http
DELETE /api/events/6b1e300d53b3347aa6d6d4a9
Authorization: Bearer <token>
```
Response `200`:
```json
{
  "success": true,
  "message": "Event deleted"
}
```


## Admin dashboard reporting (ADMIN token)

```http
GET /api/admin/stats
Authorization: Bearer <admin-jwt>
```

```json
{
  "success": true,
  "data": {
    "totalEvents": 4,
    "totalAvailableSeats": 320,
    "totalBookings": 12,
    "confirmedBookings": 10,
    "cancelledBookings": 2,
    "revenue": 2750
  }
}
```

The figures above are illustrative response-shape examples, not live database results. Revenue is the sum of `totalPrice` snapshots for confirmed bookings only.

```http
GET /api/admin/bookings?limit=50
Authorization: Bearer <admin-jwt>
```

Returns up to 100 most recent bookings across all users. Both endpoints reject missing tokens and non-admin users.


```http
GET /api/admin/events
Authorization: Bearer <admin-jwt>
```

Returns all events (past and upcoming) for the administrator's management view.
