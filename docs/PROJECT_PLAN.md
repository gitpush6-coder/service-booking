# Project Plan

## Purpose
Build a marketplace frontend for discovering local services and requesting bookings. Payment processing, reviews, ratings, and notifications are excluded; other production integrations require separate approval.

## Phases

1. **Project initialization (complete):** establish the Vite/React JavaScript client, Tailwind CSS v4, routing foundation, folder structure, placeholders, and documentation.
2. **Professional light UI design system (complete):** define the shared tokens, accessible component foundations, layouts, and development preview.
3. **Public website (complete):** implement the public homepage, static service listing and filters, and frontend-only service details.
4. **Firebase project setup and integration (complete):** initialize the Firebase JavaScript SDK, Authentication, and Cloud Firestore using local Vite environment variables.
5. **Authentication and role-based access (complete):** implement Email/Password flows, minimal user profiles, auth state, protected routes, and customer/provider/admin dashboard placeholders; provide safe Firestore profile rules for manual review and deployment.
6. **Future phases:** to be scoped and started only after approval.

## Phase 1 boundaries

- No authentication, booking, dashboard, or service functionality.
- No Firebase configuration, credentials, collections, Storage, or Cloud Functions.
- Firebase SDK integration is deferred.

## Phase 3 boundaries

- Service and category content is static demonstration data.
- Search, filtering, sorting, and navigation are client-side only.
- At the end of Phase 3, authentication, provider registration, and real booking were not yet implemented; later approved phases added these workflows. Payment processing remains excluded.
- Location is retained as a search preference only and does not filter results.

## Phase 4 boundaries

- Firebase app, Authentication, and Firestore SDK initialization only.
- Firebase project creation, provider enablement, and database creation remain manual console steps.
- No authentication flows, Firestore collections, data access services, Storage, or Cloud Functions.
- The public website remains usable without local Firebase configuration.

## Phase 5 boundaries

- Public registration may create customer or provider accounts only; admin provisioning remains a trusted manual process.
- The only Firestore data introduced is the minimal `users/{uid}` authentication profile.
- Firestore rules are source-controlled but are not deployed automatically; route guards are not a substitute for server-side rules.
- At the end of Phase 5, dashboard routes were placeholders and booking and service management were still out of scope; later approved phases implemented these workflows.
