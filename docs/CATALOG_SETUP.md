# Firestore Catalog Setup

The public catalog reads only active documents from the approved Phase 6
`categories` and `services` collections. This setup is manual: the application
does not create collections, upload sample documents, or change Firestore
rules/indexes. The canonical field definitions are in
[FIRESTORE_DATABASE_DESIGN.md](FIRESTORE_DATABASE_DESIGN.md).

## Collections and fields

### `categories/{categoryId}`

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `name` | string | Yes | Public category label. |
| `slug` | string | Yes | Stable lowercase slug; must equal the document ID. |
| `description` | string | Yes | Public category summary. |
| `imageUrl` | string | No | HTTPS URL only; Firebase Storage is not used. |
| `isActive` | boolean | Yes | Only `true` categories are readable/listed publicly. |
| `sortOrder` | integer | Yes | Non-negative display order. |
| `createdAt` | timestamp | Yes | Creation timestamp. |
| `updatedAt` | timestamp | Yes | Last-update timestamp. |

Use the stable slug as the document ID, for example `home-cleaning`. Keep
category IDs stable because services reference them through `categoryId`.

### `services/{serviceId}`

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `name` | string | Yes | Public service name. |
| `slug` | string | Yes | Unique stable URL slug. |
| `categoryId` | string | Yes | ID of an existing `categories/{categoryId}` document. |
| `description` | string | Yes | Public catalog description. |
| `basePrice` | integer | Yes | Indicative price in minor currency units; `149900` is INR 1,499.00. |
| `currency` | string | Yes | ISO 4217 code, currently planned as `INR`. |
| `duration` | integer | Yes | Estimated duration in minutes. |
| `imageUrl` | string | No | HTTPS URL only; Firebase Storage is not used. |
| `isActive` | boolean | Yes | Only `true` services are readable/listed publicly. |
| `createdAt` | timestamp | Yes | Creation timestamp. |
| `updatedAt` | timestamp | Yes | Last-update timestamp. |

Use a stable slug or generated document ID; keep `slug` unique. Do not add
provider offer, review, rating, or booking fields to these catalog documents.
The approved schema does not define a rating aggregate. The existing rating
sort control is retained, but it displays an explanatory message and sorts by
name without reading any rating field. Do not add a rating field without an
approved schema change. The default listing order is name order.
The current location control is only a search preference and does not filter
catalog records.

## Example documents

These are documentation examples only; they are not seed data and have not
been uploaded.

```text
categories/home-cleaning
{
  "name": "Home Cleaning",
  "slug": "home-cleaning",
  "description": "Routine and deep cleaning for your home.",
  "imageUrl": "https://images.example.invalid/home-cleaning.png",
  "isActive": true,
  "sortOrder": 10,
  "createdAt": <Firestore timestamp>,
  "updatedAt": <Firestore timestamp>
}
```

```text
services/deep-home-cleaning
{
  "name": "Deep Home Cleaning",
  "slug": "deep-home-cleaning",
  "categoryId": "home-cleaning",
  "description": "A detailed clean for kitchens, bathrooms, and living spaces.",
  "basePrice": 149900,
  "currency": "INR",
  "duration": 120,
  "imageUrl": "https://images.example.invalid/deep-cleaning.png",
  "isActive": true,
  "createdAt": <Firestore timestamp>,
  "updatedAt": <Firestore timestamp>
}
```

When entering examples in Firebase Console, create Timestamp-valued fields as
Firestore timestamps (not strings). Replace `.invalid` example URLs only with
approved public HTTPS image URLs. Do not enter real customer/provider contact
information in catalog documents.

## Create documents manually

1. In Firebase Console, open the intended project and select **Firestore
   Database**.
2. Select **Start collection** and enter `categories`. Use a category slug as
   the first document ID.
3. Add each field using the exact names and Firestore types above. Set
   `isActive` to `true` only when ready for public listing.
4. Add additional category documents with stable IDs.
5. Create the `services` collection. Use a stable service slug or generated
   ID, and set `categoryId` to an existing category document ID.
6. Verify required values, currency units, and timestamp types before saving.
7. Repeat for further catalog items. No live documents were created as part of
   this implementation.

To hide a category or service, an authenticated administrator with the
verified `admin: true` custom claim may set its `isActive` field to `false`.
Claim-bearing admins may create and update schema-valid categories/services;
hard deletes remain denied. Public and ordinary customer/provider reads are
limited to active catalog documents. The Admin Dashboard UI is not part of this
step; trusted Firebase Console setup may still be used to seed catalog data.

## Security rules and indexes

The source rules in `firebase/firestore.rules` permit unauthenticated and
ordinary customer/provider reads only for documents whose `isActive` field is
exactly `true` in `categories` or `services`. A verified admin claim permits
reading inactive catalog documents and schema-validated create/update
operations; deletes remain denied. Other collections retain their explicitly
scoped rules or default deny. Review the diff and manually publish rules
through Firebase Console. Rules have not been deployed or verified against the
live project. Never rely on React route guards as security controls.

The catalog's category query filters `isActive == true` and orders by
`sortOrder`; the root `firestore.indexes.json` proposal already contains the
`categories` composite index (`isActive` ascending, `sortOrder` ascending).
Active service listing uses the automatic single-field index on `isActive`.
The service detail query filters by active status and document ID; no additional
composite index is currently proposed.

To create the category index manually, open **Firestore Database → Indexes →
Composite → Add index** in Firebase Console, set collection ID to `categories`,
add `isActive` ascending and `sortOrder` ascending, choose collection query
scope, and create the index. This matches the root proposal; it has not been
created or deployed by this implementation. If Firestore reports a missing
index for another query, review its suggested fields, add the approved
definition to the root proposal, and create it manually. Do not deploy indexes
from this implementation.

## Validation status

Catalog documents, live rules, and indexes still require manual Firebase
Console setup/review. The application does not seed data. Live Firestore
functionality is not considered verified until successful reads are observed
against the configured project with the reviewed rules published.
