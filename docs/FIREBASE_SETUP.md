# Firebase Setup

This project uses the Firebase JavaScript SDK for Firebase Authentication and
Cloud Firestore. Public service discovery reads active categories and services
from Firestore. Email/Password account flows and minimal user profiles are
described in [AUTHENTICATION_SETUP.md](AUTHENTICATION_SETUP.md); bookings and
other business features are not implemented.

## 1. Create a Firebase project

1. Open [Firebase Console](https://console.firebase.google.com/).
2. Create a project named **Service Booking Marketplace** or another suitable
   name.
3. Google Analytics is optional and is not required by this project.
4. Finish project creation.

## 2. Register a web app

1. Open the Firebase project and add a Web App.
2. Give it a meaningful name and register it.
3. Copy the Firebase web app configuration values for the local environment.
4. Do not download or share service-account credentials. They are not used by
   this frontend.

Firebase web configuration is included in client-side code at runtime. It is
not a substitute for security rules; never put service-account keys or other
private server credentials in Vite environment variables.

## 3. Enable Email/Password Authentication

1. In Firebase Console, open **Build → Authentication** and select **Get
   started** if prompted.
2. Open **Sign-in method**.
3. Enable **Email/Password** and save.

The client uses Email/Password for account registration, sign-in, password
reset, and sign-out. See [AUTHENTICATION_SETUP.md](AUTHENTICATION_SETUP.md) for
the implemented flow and its limitations.

## 4. Create the Firestore database

1. Open **Build → Firestore Database** and select **Create database**.
2. Choose a location appropriate for expected users. Location selection can be
   difficult to change later; check availability and pricing for the selected
   region.
3. Choose the production/safe initial rules option (deny access by default).
   Do not use unrestricted rules such as `allow read, write: if true;`.
4. Create the database.

Customer/provider registration creates only `users/{uid}` profile documents.
The baseline source rules are in `firebase/firestore.rules`; they deny access
by default, allow a user to read their own profile, allow customer/provider
profile creation, deny profile updates and deletes, and allow public reads of
active `categories` and `services` only. Catalog documents remain read-only to
clients. Review and publish the rules manually through Firebase Console or a
trusted Firebase CLI workflow. They have not been deployed automatically, and
the project's currently deployed rules could not be verified from this
repository. Do not loosen rules to make the public pages run. See
[CATALOG_SETUP.md](CATALOG_SETUP.md) for catalog documents and index guidance.

## 5. Configure local environment variables

From `client/`, copy `.env.example` to `.env.local`, then replace every
placeholder with the corresponding value from the Firebase web app
configuration:

| Variable | Firebase web configuration field |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | `apiKey` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `VITE_FIREBASE_PROJECT_ID` | `projectId` |
| `VITE_FIREBASE_STORAGE_BUCKET` | `storageBucket` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` |
| `VITE_FIREBASE_APP_ID` | `appId` |

Keep `.env.local` on your machine; it is ignored by Git. Never commit it, and
do not paste real configuration values into issue trackers or public logs.
The checked-in `.env.example` contains placeholders only. Restart the Vite
development server after changing environment variables.

## 6. Run and verify

From `client/`:

```powershell
npm install
npm run build
npm run dev
```

In development, the console reports either the missing variable names or that
the Firebase app, Authentication, and Firestore SDK instances initialized.
The latter confirms SDK initialization only; it does **not** test network
connectivity, Firebase Console settings, Authentication provider state, or
Firestore rules. No test writes, collections, or verification buttons are
used. Public catalog pages require Firebase configuration and read access to
active catalog documents; if configuration or reads fail, the UI shows an
error state and does not substitute sample records.

## Troubleshooting

- **Missing environment variable warning:** copy `client/.env.example` to
  `client/.env.local`, fill in all six values, and restart Vite.
- **Firebase configuration errors:** confirm each value was copied from the
  intended Firebase web app and that the project/app IDs belong to the same
  project. Do not leave placeholder values in `.env.local`.
- **Authentication later reports an unauthorized domain:** add the local or
  production website domain under Firebase Authentication's authorized
  domains. This is not needed to render the current public pages.
- **Firestore later reports permission denied:** verify the database exists
  and design appropriate collection-specific rules before using it. Do not
  solve this by opening access to everyone.
- **Environment edits appear ignored:** restart the Vite server; Vite reads
  `VITE_*` variables when it starts.

## Security and scope

Only Firebase Authentication and Cloud Firestore are used. Firebase Storage,
Cloud Functions, Firebase Hosting, Admin SDK, and service-account credentials
are not used by the React application. The client reads public active catalog
documents and the existing owner profile only.
