# EventSphere Frontend

This is the existing EventSphere React application, retained as the UI foundation for the integrated full-stack project.

## Run locally

```bash
cp .env.example .env
# Set VITE_API_BASE_URL=http://localhost:8080
npm install
npm run dev
```

The frontend uses React 18, TypeScript, Vite, Tailwind CSS, React Router, Axios and Lucide React. Event exploration/details, My Bookings and Admin routes use the authenticated REST API. See the repository-root `README.md` for the complete setup and API instructions.

## Build and tests

```bash
npm run build
npm test
```

Tests use Vitest, React Testing Library and jsdom. They cover protected routes, login/registration form submission, event response normalization, and client-side booking/cancellation business rules.
