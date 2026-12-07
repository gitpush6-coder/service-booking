# Service Booking Marketplace

A React-based home and everyday service marketplace prototype. Public discovery reads active categories and services from Cloud Firestore; Firebase Email/Password authentication, customer/provider profiles, and role-gated dashboard landing pages are available when Firebase is configured.

## Technology

- React with JavaScript
- Vite
- Tailwind CSS v4 using its official Vite plugin
- React Router DOM
- Firebase Authentication and Cloud Firestore SDK initialization

## Getting started

Requirements: Node.js 20.19+ and npm.

```powershell
cd client
npm install
# Copy .env.example to .env.local and add your Firebase web app values
npm run dev
```

Firebase project setup and environment configuration are documented in
[docs/FIREBASE_SETUP.md](docs/FIREBASE_SETUP.md). Without local Firebase
configuration, catalog pages show an explicit configuration error instead of
mock listings, while authentication routes display a configuration notice.
Create catalog documents and review the public read rules by following
[docs/CATALOG_SETUP.md](docs/CATALOG_SETUP.md); no catalog data is seeded
automatically.
Authentication and profile setup instructions are in
[docs/AUTHENTICATION_SETUP.md](docs/AUTHENTICATION_SETUP.md).

## Local Firebase Emulator testing

The browser app connects to emulators only when started explicitly with
`npm run dev:emulator`. This mode uses the demo project ID
`demo-service-booking`, Auth at `127.0.0.1:9099`, and Firestore at
`127.0.0.1:8080`; it does not use the Firebase project values in `.env.local`.
Production builds reject emulator mode.

Start the emulators and browser app in separate terminals:

```powershell
cd client
npm run emulators:start
```

```powershell
cd client
npm run dev:emulator
```

Do not use production accounts or data for emulator testing. Emulator data is
isolated from the live Firebase project.

Create a production build with:

```powershell
npm run build
```

## Project structure

- `client/` — Vite frontend application
- `client/src/pages/` — public pages, authentication pages, and role-gated dashboard placeholders
- `client/src/components/` — shared design-system, public layout, home, category, and service components
- `client/src/context/` — authentication state provider
- `client/src/routes/` — protected and role-based route guards
- `client/src/data/` — category presentation metadata
- `client/src/services/catalogService.js` — active Firestore catalog queries
- `client/src/firebase/` — Firebase app, Authentication, and Firestore initialization
- `firebase/` — Firestore rules source (review and deploy manually)
- `docs/` — project plan, proposed database schema, and progress notes

See [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md) for the phase plan,
[docs/DEVELOPMENT_PROGRESS.md](docs/DEVELOPMENT_PROGRESS.md) for the current
status, [docs/FIREBASE_SETUP.md](docs/FIREBASE_SETUP.md) for Firebase setup, and
[docs/AUTHENTICATION_SETUP.md](docs/AUTHENTICATION_SETUP.md) for auth and role details.

## Prototype limitations

Search, category filtering, and price sorting use active Firestore catalog
records. The approved catalog schema has no rating aggregate, so rating sort
falls back to name order until a rating source is approved. Location is
a search preference and does not filter results. Booking creation, booking
management, lifecycle transitions, cancellation, rejection, and private
provider-contact access are implemented and verified through emulator tests
and real-Firebase manual E2E tests. Payments and reviews are not implemented.
Firestore rules in
`firebase/firestore.rules` are not deployed automatically; review and publish
them manually before relying on catalog or profile access.
