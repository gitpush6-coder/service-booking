# Development Progress

## Phase 1: Project initialization

**Status: Complete**

- Created a Vite React JavaScript application in `client/`.
- Added React Router DOM and Tailwind CSS v4 with the official Vite plugin.
- Added the requested source folders and Firebase/service placeholders.
- Added project documentation and a root README and `.gitignore`.
- Configured a minimal routed landing screen.
- Firebase was not configured during initialization; SDK setup was added in Phase 4.

## Phase 2: Professional light UI design system

**Status: Complete**

- Added centralized light-theme color tokens and a typography scale.
- Added reusable accessible controls, form fields, cards, badges, alerts, and loading/empty states.
- Added reusable application, public header/footer, page, and section layout foundations.
- Added a development-only `/design-system` preview route.
- Verified the home and preview routes, mobile navigation, and no horizontal overflow at 320px, 375px, 768px, 1024px, and 1440px.
- `npm run build` passes; the design-system preview is excluded from production assets.
- No dependencies or Firebase configuration were added.

## Phase 3: Public website development

**Status: Complete**

- Implemented the public homepage with hero search, categories, sample service listings, three-step overview, product principles, and CTA.
- Added `/services` with URL-backed service search, category filtering, sorting, result counts, and a clear-filters empty state.
- Added `/services/:serviceId` with overview, included items, highlights, a clearly non-transactional booking preview, related listings, and invalid-ID handling.
- Added static category and service demonstration data, shared service/category visuals, and INR price formatting.
- Connected the responsive public header/footer and navigation; account/provider actions explain that those features are not available.
- Verified search, category filters, sorting, empty-state recovery, detail and related-service navigation, invalid IDs, mobile navigation, and the development-only `/design-system` route.
- Checked the homepage, listing, and detail routes at 320px, 375px, 768px, 1024px, and 1440px with no horizontal overflow.
- `npm run build` passes. No dependencies, Firebase services, or backend features were added.

## Phase 4: Firebase project setup and integration

**Status: Code complete; Firebase Console setup and live connectivity unverified**

- Installed the official `firebase@12.19.0` JavaScript SDK in `client/`; this release line supports the documented Node 20.19+ project environment.
- Added environment-based Firebase app initialization with duplicate default-app protection.
- Exported the Firebase app, Authentication instance, and Firestore instance through the existing `client/src/firebase/` modules.
- Added `client/.env.example`; the user supplied local Firebase environment values in the ignored `client/.env.local`. No values were committed or printed.
- Confirmed `.gitignore` excludes local environment files while permitting `.env.example`.
- Firebase SDK instances are initialized only when all required environment variables are present. Development messages identify missing variable names without printing values; the success message explicitly does not claim live service connectivity.
- Added [FIREBASE_SETUP.md](FIREBASE_SETUP.md) with project, web app, Email/Password, Firestore, environment, verification, security, and troubleshooting instructions.
- Updated the README and project plan without removing Phase 1–3 history.
- `npm run build` passes and emits a separate Firebase configuration chunk.
- Browser verification passed for `/`, `/services`, `/services/deep-home-cleaning`, and the development-only `/design-system`; no console or page errors, and no horizontal overflow at 320px.
- Firebase Console provider/database settings, deployed rules, and live service connectivity have not been independently verified.
- Phase 4 created no collections or documents; authentication flows and role assignment were not part of that phase. Storage, Cloud Functions, and other backend services remain out of scope.
- `npm audit --omit=dev` reports four high-severity findings for transitive `@grpc/grpc-js@1.9.16`. The browser production bundle contains no gRPC/proto-loader code. The suggested forced npm fix would downgrade Firebase to 9.14.0, so no breaking forced downgrade or dependency override was applied.

## Phase 5: Authentication and role-based access

**Status: Implementation complete; live Firebase verification pending**

- Added Email/Password registration, login, logout, and password-reset flows, with public registration limited to customer and provider roles.
- Added auth context, minimal `users/{uid}` profile reads/creation, protected role-based dashboard placeholders, and access-denied handling.
- Added deny-by-default Firestore source rules for the user profile. The rules have not been deployed, and the currently deployed Console rules could not be verified.
- Configured Vite to deduplicate `@firebase/app`. Browser testing exposed that the Firebase app and Auth imports otherwise loaded separate app registries; deduplication resolved the `Component auth has not been registered yet` startup error.
- Browser checks passed for `/`, `/services`, a service detail, `/design-system`, registration, login, forgot-password, and protected-dashboard redirection. No page errors were observed.
- At 320px, the document width was 305px, so no horizontal overflow was present. Empty registration was blocked by required-field validation without contacting Firebase.
- `npm run build` passes. Vite reports a minified JavaScript chunk of approximately 866 kB, above its 500 kB advisory threshold.
- No real accounts were created, no password-reset emails were sent, and no Firestore reads/writes or live authentication flows were tested.

## Phase 6: Firestore database architecture design

**Status: In progress**

- Inspected the existing `users/{uid}` profile creation/validation, role constants, Firestore rules, database schema, and development progress.
- Documented a proposed marketplace schema, relationships, privacy boundaries, access matrix, booking lifecycle, expected queries, and cost/performance guidance in `docs/FIRESTORE_DATABASE_DESIGN.md`.
- Preserved the existing `users` fields and current owner-only rules. No live rules or Firestore data were changed.
- Added a root `firestore.indexes.json` proposal for documented query patterns. It has not been deployed; the repository has no `firebase.json`.
- Replaced the outdated preliminary schema notes with a pointer to the canonical design document.
- `npm run build` passes; `firestore.indexes.json` parses successfully with 9 composite indexes and 11 single-field index exemptions.
- The production build still reports its existing ~866 kB minified JavaScript chunk advisory. No application code or dependencies changed in this phase.
- Incorporated the four finalized architecture decisions: post-acceptance booking-specific provider contact, customer cancellation from pending/accepted only, admin-moderated reviews, and trusted manual admin provisioning.
- Documented the private contact subcollection policy, booking transition-specific immutable fields, review access/moderation transitions, and collection permissions/security invariants. Admin provisioning does not imply that current Firestore rules grant admin access.
- Reviewed `firestore.indexes.json` against the documented query plan. Existing composite indexes cover the documented queries; no index changes or deployment were made.
- Updated `docs/DATABASE_SCHEMA.md` to summarize the finalized decisions and remain subordinate to the canonical architecture document.
- Phase 6 remains in progress pending final review. No UI, authentication, Firestore rules, or marketplace functionality was changed.

## Phase 7: Dynamic service catalog

**Status: Code complete; Firebase Console setup and live catalog verification pending**

- Replaced the public static demonstration catalog with reusable Firestore reads for active `categories` and `services`; service detail lookup also constrains `isActive == true`.
- Connected homepage category and service sections, category navigation/filtering, service search and sorting, service details, and related services to active catalog records. No mock catalog fallback is displayed.
- Added catalog loading, error/retry, empty, and missing/inactive service states. Preserved price sorting and documented that rating data is not part of the approved catalog schema.
- Added public read-only rules for active category/service documents. Existing `users/{uid}` rules remain unchanged; unspecified collections remain denied by default.
- Added `docs/CATALOG_SETUP.md` with approved fields, examples, manual Console setup, activation guidance, rules review, and index guidance. Updated README and Firebase setup documentation.
- No dependencies were added. No Firestore collections/documents were created; rules and indexes were not deployed. `firestore.indexes.json` remains unchanged; its existing category `isActive`/`sortOrder` composite is still a proposal requiring review and manual creation if not already present.
- `npm run build` passes. The project has no lint/test scripts and Firebase CLI is not installed. Browser interaction checks used mocked catalog responses for rendering, category/search filtering, price/rating sort controls, clear filters, detail/not-found/inactive handling, and empty states. Responsive widths 320, 375, 768, 1024, and 1440 had no horizontal overflow.
- A read-only browser attempt against the configured Firebase project returned `Missing or insufficient permissions`; live catalog reads are therefore unverified. Review and manually publish the source rules, then create/verify catalog documents and required indexes in Firebase Console.
- Service retrieval sorts active documents by name in the reusable data function without adding a composite service index. User-facing Firestore errors are mapped to safe permission/network/general messages; development console logging records only error codes.

## Phase 9: Provider dashboard

**Status: Dashboard and source rules implemented; Firebase deployment and authenticated CRUD verification pending**

- Replaced the provider dashboard placeholder with an overview, profile-completion indicator based on saved profile fields, provider/listing status summaries, service management, and clearly marked Phase 10 bookings and future earnings placeholders.
- Added read-only display/edit forms for the approved public provider profile and private contact/address profile. Private phone and street address are stored only under `providerPrivate/{providerId}`; the public profile contains business name, description, and coarse city/state.
- Added active catalog service selection and provider-owned offers using `{providerId}~{serviceId}`, integer minor-unit INR prices, edit controls, activation/deactivation, loading/error/retry states, and empty states. Counts and listings are based on Firestore data; no sample statistics or bookings were added.
- Added narrowly scoped provider permissions to `firebase/firestore.rules`, checking provider role from the existing `users/{uid}` profile, validating schema/ownership, keeping verification fields operator-controlled, and preserving default-deny behavior. Existing user, catalog, and authentication logic was not changed. Rules have not been deployed.
- The canonical provider profile schema has no business-category field; none was added. No booking, payment, storage, or Cloud Functions functionality was implemented, and no Firestore documents were created.
- `npm run build` passes. Vite reports a 908 kB minified JavaScript chunk, above its existing 500 kB advisory threshold.
- A local browser check confirmed a signed-out visit to `/provider/dashboard` redirects to `/login` with no console or page errors. Provider login, profile/listing CRUD, cross-provider isolation, customer denial, and authenticated dashboard viewport checks were not tested because no approved test credentials were available.
- Firebase CLI is not installed and `firebase.json` is absent, so the Firestore rules were not compiled or deployed. Review and publish the source rules through the Firebase Console, then verify provider/customer permissions and CRUD with authorized test accounts before relying on live behavior.

## Phase 10: Booking management

### Step 1: Booking foundation and Firestore security

**Status: Complete locally; emulator verification passed and real-Firebase booking lifecycle manually verified**

- Added booking creation validation for customer ownership, active provider/service records, available deterministic provider offers, immutable service/provider/price snapshots, India-local appointment timestamps, private address snapshots, and pending-only initial status.
- Added participant-only booking reads, customer cancellation from pending/accepted only, and the approved provider lifecycle transitions with exact changed-field validation.
- Provider acceptance and creation of `bookings/{bookingId}/privateContact/contact` must be atomic. Rules verify the phone against the assigned provider's own `providerPrivate` record. Contact reads are revoked for rejected/cancelled bookings and expire 30 days after completion based on the parent booking's `updatedAt`; no automatic document deletion or TTL field was added.
- Implemented the booking service with authenticated-user ownership, transactional reference revalidation and creation, participant queries, cancellation, provider transitions, and atomic acceptance/contact creation.
- Extended the Firestore/Auth Emulator suite to cover booking ownership, snapshots, references, lifecycle, query ownership, atomic contact creation, privacy, cross-user access restrictions, and 30-day expiry. Added Auth Emulator-backed integration coverage for the exported `acceptBooking` API and Phase 9 provider profile/listing save and update APIs.
- **Automated emulator verification:** `npm run test:firestore-rules` passes 41/41 tests. These tests verify the booking lifecycle and ownership/security rules, including the 30-day private-contact expiry rule and cross-user booking/private-contact access restrictions. These are emulator results only.
- Configured the local Auth Emulator alongside Firestore for the integration tests; test Firebase configuration targets the demo project and emulator endpoints only.
- `npm run build` passes. Vite reports a 912.56 kB minified JavaScript chunk, above its 500 kB advisory threshold.
- Existing booking indexes cover the owner/status/scheduledAt queries; `firestore.indexes.json` was not changed.
- No customer/provider booking UI, payments, reviews, admin features, live Firestore writes, or rule deployment were included in Step 1.

### Step 2: Customer and provider booking UI

**Status: Complete; customer and provider booking workflows are verified in emulator and real-Firebase manual testing**

- Added a customer-only booking request route from each available provider offer. The request page loads the active service and selected provider offer, collects the appointment date/time, service address, and optional note, and displays a review summary using the provider's actual offer price.
- Booking creation uses the existing `createBooking` service and authenticated identity. The selected offer price is rechecked in the booking transaction; if it changed after display, the request is stopped so the customer can review the refreshed price.
- Replaced the customer booking placeholder with participant-scoped booking history, loading/empty/error states, refresh and pagination, authorized provider-contact access, and cancellation controls for pending/accepted bookings.
- Replaced the provider booking placeholder with incoming participant-scoped booking requests, lifecycle actions, manual appointment-conflict reminders, and authorized contact access. Private contact reads go through the booking service and remain subject to Firestore rules and the 30-day completed-booking limit.
- Preserved the existing `ProtectedRoute`/`RoleRoute` guards and added return-path handling for customer booking requests after login. No schema, Firestore rules, indexes, or Phase 9 provider business logic were changed.
- The Firestore/Auth Emulator suite passes 41/41 tests; the production build passes. Vite reports a 941.36 kB minified JavaScript chunk advisory.
- **Automated emulator verification:** Booking lifecycle and ownership/security rules, 30-day private-contact expiry, and cross-user booking/private-contact access restrictions are covered by the emulator suite.
- **Real Firebase manual E2E verification:** Customer booking creation, customer/provider booking visibility, provider acceptance, customer provider-contact visibility after acceptance, provider start and completion, completed status/contact visibility, customer cancellation, provider rejection, and rejected status visibility all passed.
- The 30-day private-contact expiry rule and cross-user access denial have not been manually verified against a real Firebase project; those behaviors remain covered only by emulator tests.

## Phase 11: Admin dashboard foundation

### Step 1: Trusted custom-claim authorization

**Status: Complete locally; emulator verification and production build passed**

- Added trusted `admin: true` ID-token claim verification to the auth context. The admin route uses this claim rather than `users/{uid}.role`; customer/provider role checks remain unchanged. Auth token changes are observed, and an explicit claim refresh is available.
- Added a deny-by-default Firestore `isAdmin()` helper that checks `request.auth.token.admin == true`. No collection permissions were granted or changed, including access to user, provider-private, booking, or private-contact data.
- Extended emulator coverage for exact boolean claim recognition, continued customer/provider profile creation, rejection of public admin-role profile creation, and denial of user/private-data access to users with or without the admin claim.
- **Automated emulator verification:** `npm run test:firestore-rules` passes 45/45 tests. A direct positive Firestore-rule-helper test is not applicable until a later approved step grants a specific admin operation; this step deliberately grants none.
- `npm run build` passes. Vite reports the existing advisory for a minified JavaScript chunk larger than 500 kB. The Emulator Suite also emits a Node `url.parse()` deprecation warning from a transitive dependency; expected permission-denied logs are produced by denial tests.
- No admin account or claim was provisioned, no live Firebase data was changed, and no rules or indexes were deployed.

### Step 2: Admin Firestore security rules

**Status: Complete locally; emulator verification and production build passed**

- Added claim-gated, read-only access to customer `users/{uid}` profiles; customer list queries must constrain `role == customer`. Admins cannot create, update, or delete user profiles through admin rules.
- Added read-only access to all public `providerProfiles`, including inactive documents. Admins have no access to `providerPrivate`.
- Added claim-gated reads of active and inactive categories/services and schema-validated create/update permissions using only approved fields. Hard deletes remain denied.
- Admin claims do not grant access to individual bookings or private booking contacts. Existing customer/provider ownership, lifecycle, contact, and privacy rules remain participant-scoped.
- Booking-count feasibility: Firestore client aggregation counts use the underlying query's read authorization; rules cannot grant count-only access while denying document reads/listing. No broad booking permission or count mechanism was added. Any architecture expansion requires separate approval.
- **Automated emulator verification:** `npm run test:firestore-rules` passes 53/53 tests, including the new admin access boundaries and existing customer/provider booking lifecycle tests.
- `npm run build` passes. Vite reports a 943.14 kB minified JavaScript chunk advisory; the Emulator Suite emits a transitive `url.parse()` deprecation warning and expected permission-denied logs for denial assertions.
- No admin account or claim was provisioned, no live Firebase data was changed, and no rules or indexes were deployed.

### Step 3: Admin dashboard UI

**Status: Complete locally; emulator verification and production build passed**

- Replaced the admin placeholder with a responsive dashboard shell and Overview, Customers, Providers, Categories, and Services navigation. The existing `ProtectedRoute` and custom-claim `RoleRoute` remain in place; the admin route now also receives the catalog context required by the shared website layout.
- Added service-layer queries for permitted customer/provider/category/service counts and cursor-paginated lists. Customer queries constrain `role == customer`; provider lists include inactive public profiles. The UI displays only public provider fields and read-only customer profile fields.
- Added category and global service create/edit/activate/deactivate forms using the approved schema only. Slugs remain stable after creation, category references include inactive categories, currency remains INR, input validation is client-side, and activation changes require confirmation. Hard delete is not exposed.
- No booking documents/counts, provider-private data, private booking contacts, or other unapproved collections are read. Unavailable count results are shown as unavailable rather than as zero.
- Added the `users` composite index proposal for customer-role filtering and full-name ordering, and documented that query in the database design. The index has not been deployed.
- **Automated emulator verification:** `npm run test:firestore-rules` passes 53/53 tests, preserving existing customer/provider and booking permission assertions.
- `npm run build` passes. Vite reports a 965.78 kB minified JavaScript chunk advisory. The Emulator Suite emits its existing transitive `url.parse()` deprecation warning and expected permission-denied logs for denial assertions.
- Browser smoke check confirmed a signed-out request to `/admin/dashboard` redirects to `/login`. An authenticated admin UI session was not provisioned for visual CRUD testing.
- No Firestore rules were changed or deployed, no live data or accounts were modified, and no indexes were deployed.
