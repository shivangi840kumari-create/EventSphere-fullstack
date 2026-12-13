# EventSphere — Full-Stack Event Ticket Booking System

EventSphere is a full-stack event ticket booking application built using React, TypeScript, Express.js and MongoDB.

The application allows users to register, log in, browse and search events, book tickets, view their booking history and cancel eligible bookings. Administrators can manage events, manage ticket inventory and monitor booking statistics.

The existing React frontend was retained as the foundation of the application. Integration changes connect the frontend to the backend REST API and MongoDB database while preserving its existing visual design and component structure.

This project was developed against the **Incubyte TDD Kata: Event Ticket Booking System** assessment requirements.

---

## Table of Contents

1. [Features](#features)
2. [Technology Stack](#technology-stack)
3. [Application Architecture](#application-architecture)
4. [Project Structure](#project-structure)
5. [Requirements](#requirements)
6. [Installation and Setup](#installation-and-setup)
7. [Environment Configuration](#environment-configuration)
8. [Running the Application](#running-the-application)
9. [API Documentation](#api-documentation)
10. [Database Design](#database-design)
11. [Business Rules and Booking Integrity](#business-rules-and-booking-integrity)
12. [Testing](#testing)
13. [Production Builds](#production-builds)
14. [Manual Functional Verification](#manual-functional-verification)
15. [Application Screenshots](#application-screenshots)
16. [TDD and Git Workflow](#tdd-and-git-workflow)
17. [My AI Usage](#my-ai-usage)
18. [Known Limitations](#known-limitations)
19. [Assessment Compliance](#assessment-compliance)

---

## Features

### User Features

- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Protected routes.
- Browse upcoming events.
- Search and filter events.
- View event details.
- Select ticket quantity.
- Book event tickets.
- View personal booking history.
- Cancel eligible bookings before the event starts.
- View booking status and booking information.

### Administrator Features

- Role-based administrator authentication.
- Create new events.
- Update existing events.
- Delete eligible events.
- Add seats to existing events.
- View event and booking statistics.
- View confirmed and cancelled bookings.
- Monitor available ticket inventory.
- View revenue from confirmed bookings.
- Review recent bookings across users.

### Booking Integrity

- Ticket totals are calculated by the backend.
- Booking records preserve the ticket price at the time of booking.
- Conditional atomic inventory updates help prevent overselling.
- Invalid booking requests do not consume seats.
- Past events cannot be booked.
- Cancellation uses a conditional booking-status transition.
- Only the original booking owner can cancel a booking.
- Duplicate cancellation is prevented.
- Seats are restored after successful cancellation.
- MongoDB transactions are used when supported by the database deployment.
- Standalone MongoDB deployments use the application's atomic-update and compensation fallback.

---

## Technology Stack

| Layer             | Technologies                    |
| ----------------- | ------------------------------- |
| Frontend          | React, TypeScript, Vite         |
| Styling           | Tailwind CSS                    |
| Routing           | React Router                    |
| Backend           | Node.js, Express.js, TypeScript |
| Database          | MongoDB                         |
| ODM               | Mongoose                        |
| Authentication    | JWT, bcrypt                     |
| API Communication | Axios                           |
| Backend Testing   | Vitest, Supertest               |
| Frontend Testing  | Vitest, React Testing Library   |
| Version Control   | Git and GitHub                  |

---

## Application Architecture

EventSphere follows a frontend-backend architecture.

```text
                  Browser
                     |
                     v
         React + TypeScript + Vite
                     |
                Axios Client
                     |
              Bearer JWT Token
                     |
                     v
              Express REST API
                 TypeScript
                     |
          Authentication and
          Authorization Middleware
                     |
                     v
                Service Layer
                     |
                     v
                M
```
