# Authentication Setup

This phase adds Firebase Email/Password authentication, a minimal Firestore
profile, and role-gated dashboard landing pages. It does not add bookings,
service management, or other marketplace transactions.

## Routes

- `/register` — create a Customer or Service Provider account.
- `/login` — sign in and continue to the dashboard matching the verified
  Firestore profile role.
- `/forgot-password` — request Firebase password-reset instructions.
- `/customer/dashboard`, `/provider/dashboard`, `/admin/dashboard` — protected
  role-specific landing placeholders.

Registration validates the full name, email, password (8–128 characters),
password confirmation, and account type. Admin is not a registration option.
Passwords are sent only to Firebase Authentication and are never written to
Firestore or local storage.

## Registration and profile

After Firebase creates the Auth user, the client sets the Auth display name and
creates `users/{uid}` with this minimal profile:

| Field | Purpose |
| --- | --- |
| `uid` | Must match the Firebase Auth UID and document ID |
| `fullName` | Display name entered at registration |
| `email` | Email address from the Firebase Auth user |
| `role` | `customer` or `provider` for public registration |
| `createdAt` | Firestore server timestamp |
| `updatedAt` | Firestore server timestamp |

If profile setup fails after Auth account creation, the client signs out and
shows an account-setup error. The Auth account may still exist; an authorized
administrator must inspect and resolve that incomplete account before the user
can access a dashboard.

## Login, logout, and password reset

Login uses Firebase `signInWithEmailAndPassword`. The app waits for the auth
state listener and the corresponding profile read before redirecting. A
missing, malformed, or unsupported profile role never receives dashboard
access. Email/password errors are translated to user-friendly messages.

Logout uses Firebase `signOut`; the auth listener clears the current session
state and protected routes stop rendering. Firebase Auth manages persistence;
the app does not save credentials or tokens manually.

Password reset uses Firebase `sendPasswordResetEmail`. The success message is
worded so it does not reveal whether an email address is registered.

## Auth context and route guards

`AuthProvider` subscribes to `onIdTokenChanged`, loads only the signed-in
user's profile, and reads the signed ID token's custom claims. It exposes the
current user, profile, profile role, `isAdmin`, loading state, authentication
status, logout, and profile/admin-claim refresh methods. `isAdmin` is true only
when the verified token contains `admin: true`; a Firestore profile role alone
does not grant admin route access.

`ProtectedRoute` waits for initialization, sends signed-out visitors to
`/login`, and blocks access when the profile is missing or invalid.
`RoleRoute` checks the profile role for customer/provider routes and the trusted
custom claim for the admin route. Unauthorized users see an access-denied page.
These client-side guards improve navigation and UX; they are not a replacement
for Firestore Security Rules.

## Roles and admin provisioning

Allowed roles are `customer`, `provider`, and `admin`. The public registration
flow and Firestore create rule allow only `customer` and `provider`. The client
has no role-update function, and Firestore rules deny profile updates and
deletes, preventing users from promoting themselves.

An administrator must be provisioned through a separately authorized trusted
process. The `admin: true` custom claim can only be assigned or revoked by a
trusted Firebase Admin SDK environment; this client has no provisioning
automation. Never assign the claim from React/browser code or store service
account credentials in the frontend.

The first administrator account and any matching `users/{uid}` profile require
a trusted manual/privileged process. Verify the intended account owner and UID
before granting the claim. After a claim is changed, the signed-in account must
refresh its ID token or sign in again before the app recognizes the new claim.
Do not create shared, fake, or hardcoded admin credentials.

## Firestore Security Rules

The source rules are in [`../firebase/firestore.rules`](../firebase/firestore.rules).
They allow a signed-in user to read their own profile, allow creation of a
strictly shaped customer/provider profile whose UID and email match the Auth
identity, deny profile listing/updates/deletes, and deny all unspecified
collections.

Review these rules against the project's Firebase Console before deploying
them. They have not been deployed automatically, and the rules currently
deployed in Firebase Console could not be verified from the repository. Deploy
only through an authorized Console or Firebase CLI workflow after confirming
the target project. Never use public unrestricted rules. Future collections
will need their own rules and access review.

## Testing

The production build and public/auth route rendering can be checked locally
without creating an account. Form validation can be exercised with invalid
inputs without contacting Firebase. Do not create real test users or trigger
password reset emails without the account owner's approval.

Once approved, manually verify registration for both public roles, duplicate
email and weak-password errors, valid/invalid login, persistence after refresh,
password reset, logout, missing/invalid profile handling, and denial of
cross-role dashboard access. Verify Firestore behavior only after the reviewed
rules are deployed. Do not claim these live tests passed unless performed.

## Known limitations

- Firebase client configuration and the presence of the supplied environment
  variables do not by themselves prove live connectivity or correct Console
  settings.
- Firestore rules are source-controlled but not deployed from this workspace.
- Dashboard pages are placeholders; bookings and role-specific marketplace
  workflows are not implemented.
- Admin role setup remains a trusted manual operation.
