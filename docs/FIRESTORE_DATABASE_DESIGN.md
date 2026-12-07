# Firestore Database Architecture

**Status: Phase 6 proposal only.** This document describes a future schema and
access model. It does not create collections, change the existing rules, deploy
indexes, or authorize a production migration. All sample documents below are
synthetic illustrations; they are not seed data.

## Design decisions

- Keep `users/{uid}` and its existing `uid`, `fullName`, `email`, `role`,
  `createdAt`, and `updatedAt` fields unchanged.
- Use Firebase Auth UIDs as user and provider-profile document IDs. Store
  references as document ID strings, not copied user documents.
- Keep account email and other personal data private. Use a separate public
  provider profile and private provider record because Firestore rules cannot
  hide selected fields of a readable document.
- Store provider street address, phone, postal code, and internal verification
  state in `providerPrivate/{providerId}`. Do not put these in public catalog
  documents. No verification files or Storage URLs are part of this design.
- Share a provider phone snapshot only in
  `bookings/{bookingId}/privateContact/contact`, after the assigned provider
  accepts the booking. Never put a provider phone in a public profile or the
  ordinary booking document.
- Use integer minor currency units for all prices (`149900` means INR 1,499.00)
  and store the ISO currency code alongside amounts. Do not use floating-point
  amounts.
- Keep a global service catalog separate from each provider's offer.
- Store private booking-time snapshots so later catalog or provider changes do
  not rewrite the agreed service, schedule, location, or price.
- Customers may cancel pending or accepted bookings, but not bookings already
  in progress, completed, or rejected. No fee, refund, or penalty policy is
  implied.
- Do not add `adminSettings` or a separate admins collection. Admin
  authorization belongs to trusted manual provisioning, not mutable client
  settings or public registration.

Firestore has no joins. Read the referenced documents needed for a page, use
small purposeful snapshots only where historical accuracy requires them, and
avoid copying full profiles or service documents.

## Conventions

- `Timestamp` means Firestore `Timestamp`; use server timestamps for
  `createdAt`/`updatedAt` writes.
- `Map` means a Firestore map; `Array<string>` means an array of strings.
- All IDs are strings. Unless stated otherwise, document IDs are Firestore
  auto-generated IDs.
- `required` means present on every document; optional fields may be absent.
- URLs are HTTPS URLs hosted outside Firebase Storage. Validate allowed hosts
  and URL shape before publishing.
- Example `Timestamp(...)` values are illustrative notation, not literal
  Firestore data.

## Collections

### `users/{uid}` — private account profile

One authentication-linked record per user. This is the existing collection;
preserve its field names and current registration behavior.

| Field | Firestore type | Required | Visibility / notes |
| --- | --- | --- | --- |
| `uid` | string | Yes | Must equal the Auth UID and document ID. |
| `fullName` | string | Yes | Private account name; not a public provider display name. |
| `email` | string | Yes | Private; must match the Auth account. |
| `role` | string | Yes | `customer`, `provider`, or trusted-provisioned `admin`. |
| `createdAt` | Timestamp | Yes | Set at profile creation. |
| `updatedAt` | Timestamp | Yes | Set on any future permitted profile update. |

No extra account fields are required for this phase. In particular, do not add
provider business details or addresses here.

Illustrative document:

```js
users/{uid_example} = {
  uid: "uid_example",
  fullName: "Example Account",
  email: "example@example.invalid",
  role: "customer",
  createdAt: Timestamp(...),
  updatedAt: Timestamp(...),
}
```

### `providerProfiles/{providerId}` — curated public business profile

Public information suitable for provider cards and service details. The
document ID and `providerId` equal the provider's Auth UID.

| Field | Firestore type | Required | Visibility / notes |
| --- | --- | --- | --- |
| `providerId` | string | Yes | Auth UID; must equal document ID. |
| `businessName` | string | Yes | Public display name. |
| `description` | string | Yes | Public business summary; impose a modest length limit. |
| `profileImageUrl` | string | No | HTTPS URL only; no Firebase Storage. |
| `city` | string | Yes | Coarse public service location. |
| `state` | string | Yes | Coarse public service location. |
| `isVerified` | boolean | Yes | Public badge only; changed only through a separately authorized trusted process. Admin dashboard access is read-only for provider profiles. |
| `isActive` | boolean | Yes | Public listing visibility; provider cannot enable a suspended profile. |
| `createdAt` | Timestamp | Yes | Server timestamp. |
| `updatedAt` | Timestamp | Yes | Server timestamp. |

Do not include phone, street address, pincode, government identifiers, or
verification documents. Firestore document reads return the entire document,
so those fields cannot be safely mixed into this public record. Provider phone
is shared only through a booking-specific private contact record after
acceptance.

Illustrative document:

```js
providerProfiles/{uid_example_provider} = {
  providerId: "uid_example_provider",
  businessName: "Example Home Services",
  description: "Example profile for schema illustration.",
  profileImageUrl: "https://images.example.invalid/provider.png",
  city: "Example City",
  state: "Example State",
  isVerified: false,
  isActive: true,
  createdAt: Timestamp(...),
  updatedAt: Timestamp(...),
}
```

### `providerPrivate/{providerId}` — private provider contact and verification data

This additional collection is justified by document-level Firestore access
control: it keeps contact and verification details out of public profile reads.
Its document ID equals the provider Auth UID.

| Field | Firestore type | Required | Visibility / notes |
| --- | --- | --- | --- |
| `providerId` | string | Yes | Auth UID; must equal document ID. |
| `phone` | string | Yes | Private contact detail. |
| `address` | Map | Yes | Private business address: required string `line1`, `city`, `state`, `pincode`, `country`; optional string `line2`. |
| `verificationStatus` | string | Yes | `pending`, `verified`, or `rejected`; provider cannot set or change it. |
| `verificationNotes` | string | No | Private administrative notes; never include document contents. |
| `createdAt` | Timestamp | Yes | Server timestamp. |
| `updatedAt` | Timestamp | Yes | Server timestamp. |

No identity documents or document URLs are stored. Providers may read their own
record and update only their contact/address fields. Verification-state changes require a separately authorized trusted process,
which must keep public `isVerified` in sync with the private
`verificationStatus`. Admin dashboard rules do not grant access to this
private record. The `phone` here is private
provider account data and is not readable by customers; booking-specific
disclosure uses a separate snapshot described below.

Illustrative document:

```js
providerPrivate/{uid_example_provider} = {
  providerId: "uid_example_provider",
  phone: "+10000000000",
  address: {
    line1: "Example address",
    city: "Example City",
    state: "Example State",
    pincode: "000000",
    country: "IN",
  },
  verificationStatus: "pending",
  createdAt: Timestamp(...),
  updatedAt: Timestamp(...),
}
```

### `categories/{categoryId}` — service taxonomy

The document ID should be a stable, lowercase slug such as `home-cleaning`.
Do not reuse a deleted category ID for a different meaning.

| Field | Firestore type | Required | Visibility / notes |
| --- | --- | --- | --- |
| `name` | string | Yes | Public label. |
| `slug` | string | Yes | Unique stable URL slug; should equal the document ID. |
| `description` | string | Yes | Public summary. |
| `imageUrl` | string | No | HTTPS URL only. |
| `isActive` | boolean | Yes | Only active categories appear in public queries. |
| `sortOrder` | integer | Yes | Non-negative display order. |
| `createdAt` | Timestamp | Yes | Server timestamp. |
| `updatedAt` | Timestamp | Yes | Server timestamp. |

Illustrative document:

```js
categories/home-cleaning = {
  name: "Example Cleaning",
  slug: "home-cleaning",
  description: "Example category for schema illustration.",
  imageUrl: "https://images.example.invalid/category.png",
  isActive: true,
  sortOrder: 10,
  createdAt: Timestamp(...),
  updatedAt: Timestamp(...),
}
```

### `services/{serviceId}` — global service catalog

Catalog definitions are independent of any particular provider. Use a stable
slug or generated ID; `slug` must be unique.

| Field | Firestore type | Required | Visibility / notes |
| --- | --- | --- | --- |
| `name` | string | Yes | Public service name. |
| `slug` | string | Yes | Unique URL slug. |
| `categoryId` | string | Yes | ID of `categories/{categoryId}`. |
| `description` | string | Yes | Public catalog description. |
| `basePrice` | integer | Yes | Indicative amount in minor units, not a provider quote. |
| `currency` | string | Yes | ISO 4217 code, currently planned as `INR`. |
| `duration` | integer | Yes | Estimated duration in minutes. |
| `imageUrl` | string | No | HTTPS URL only. |
| `isActive` | boolean | Yes | Inactive catalog items are not publicly listed. |
| `createdAt` | Timestamp | Yes | Server timestamp. |
| `updatedAt` | Timestamp | Yes | Server timestamp. |

Illustrative document:

```js
services/example-service = {
  name: "Example Service",
  slug: "example-service",
  categoryId: "home-cleaning",
  description: "Illustrative catalog entry only.",
  basePrice: 149900,
  currency: "INR",
  duration: 120,
  imageUrl: "https://images.example.invalid/service.png",
  isActive: true,
  createdAt: Timestamp(...),
  updatedAt: Timestamp(...),
}
```

### `providerServices/{providerServiceId}` — provider offer

One provider-specific offer for one catalog service. Use a deterministic ID
`{providerId}~{serviceId}`; constrain both IDs so `~` is not allowed in either
component. This prevents duplicate offers for the same provider/service pair.

| Field | Firestore type | Required | Visibility / notes |
| --- | --- | --- | --- |
| `providerId` | string | Yes | Auth UID; references `providerProfiles/{providerId}`. |
| `serviceId` | string | Yes | References `services/{serviceId}`. |
| `customPrice` | integer | Yes | Provider price in minor units. |
| `currency` | string | Yes | ISO 4217 code; must match the catalog currency. |
| `description` | string | No | Provider-specific public scope or notes. |
| `isAvailable` | boolean | Yes | Public queries include only available offers. |
| `createdAt` | Timestamp | Yes | Server timestamp. |
| `updatedAt` | Timestamp | Yes | Server timestamp. |

Illustrative document:

```js
providerServices/uid_example_provider~example-service = {
  providerId: "uid_example_provider",
  serviceId: "example-service",
  customPrice: 159900,
  currency: "INR",
  description: "Illustrative provider offer only.",
  isAvailable: true,
  createdAt: Timestamp(...),
  updatedAt: Timestamp(...),
}
```

### `bookings/{bookingId}` — private booking and immutable snapshots

Use an auto-generated document ID. The document is readable only by the
customer and assigned provider. Admin claims do not grant access to individual
bookings or private booking contacts. `scheduledAt` is a Firestore Timestamp
rather than separate date/time strings; `timeZone` preserves the intended
local interpretation.

The approved admin dashboard scope includes booking counts, not booking
documents. Firestore client-side aggregation counts are authorized using the
underlying query's read permissions; rules cannot grant count-only access
while denying document reads/listing. Do not grant admin booking `list` access
for counts. A count solution requires a separately approved architecture
decision; none is implemented here.

| Field | Firestore type | Required | Visibility / notes |
| --- | --- | --- | --- |
| `customerId` | string | Yes | Auth UID; set from the authenticated user. |
| `providerId` | string | Yes | Auth UID of the selected provider. |
| `serviceId` | string | Yes | Global catalog ID. |
| `providerServiceId` | string | Yes | Selected offer ID. |
| `scheduledAt` | Timestamp | Yes | Requested appointment instant. |
| `timeZone` | string | Yes | IANA zone, e.g. `Asia/Kolkata`. |
| `address` | Map | Yes | Private service address snapshot: required string `line1`, `city`, `state`, `pincode`; optional string `line2`, `landmark`. Visible only to booking participants. |
| `customerNotes` | string | No | Private; impose a length limit and do not use as a command field. |
| `serviceSnapshot` | Map | Yes | Required string `serviceName`, string `providerBusinessName`, integer `durationMinutes`; optional short string `description`. |
| `priceSnapshot` | Map | Yes | Required integer `amountMinor`, string `currency`, and string `pricingBasis` (currently `fixed`). |
| `status` | string | Yes | One of the defined lifecycle states below. |
| `createdAt` | Timestamp | Yes | Server timestamp. |
| `updatedAt` | Timestamp | Yes | Server timestamp on each permitted transition. |
| `cancelledBy` | string | No | Customer Auth UID; set only when customer cancellation succeeds. |
| `cancelledAt` | Timestamp | No | Server timestamp; set only on customer cancellation. |
| `cancellationReason` | string | No | Optional bounded customer-provided reason; no fee or penalty is implied. |

The address map contains `line1`, optional `line2`, `city`, `state`,
`pincode`, and optional `landmark`. It is not copied to the public provider
profile or service catalog.

Snapshots are deliberately small, not full document copies. The provider may
change its price, name, or service description after a booking is placed; the
booking must still show what the customer requested and what price was agreed.
Ownership IDs remain references, while names, duration, and price are snapshots.

Illustrative document:

```js
bookings/{autoId} = {
  customerId: "uid_example_customer",
  providerId: "uid_example_provider",
  serviceId: "example-service",
  providerServiceId: "uid_example_provider~example-service",
  scheduledAt: Timestamp(...),
  timeZone: "Asia/Kolkata",
  address: {
    line1: "Example service address",
    city: "Example City",
    state: "Example State",
    pincode: "000000",
  },
  customerNotes: "Illustrative note only.",
  serviceSnapshot: {
    serviceName: "Example Service",
    providerBusinessName: "Example Home Services",
    durationMinutes: 120,
  },
  priceSnapshot: {
    amountMinor: 159900,
    currency: "INR",
    pricingBasis: "fixed",
  },
  status: "pending",
  createdAt: Timestamp(...),
  updatedAt: Timestamp(...),
}
```

Booking ownership, references, schedule, address, notes, snapshots, and
`createdAt` are immutable after creation. For provider status changes, only
`status` and `updatedAt` may change. For customer cancellation, only
`status`, `cancelledBy`, `cancelledAt`, optional `cancellationReason`, and
`updatedAt` may change. Rules must reject all other changed fields. A customer
cannot change `providerId`, `customerId`, or any other ownership/reference
field. `cancelledBy` must equal the authenticated customer UID.

Booking lifecycle:

| Current state | Allowed next state | Actor |
| --- | --- | --- |
| `pending` | `accepted`, `rejected`, `cancelled` | Assigned provider accepts/rejects; customer may cancel. |
| `accepted` | `in_progress`, `cancelled` | Assigned provider starts; customer may cancel. |
| `in_progress` | `completed` | Assigned provider marks completion; any dispute process must be separately designed. |
| `rejected` | None | Terminal. |
| `completed` | None | Terminal. |
| `cancelled` | None | Terminal. |

Only the customer creates a booking, initially `pending`. Customers cannot
cancel `in_progress`, `completed`, or `rejected` bookings. Providers cannot
cancel on the customer's behalf. Cancellation fees, refunds, and business
penalties are future policy decisions, not part of this schema. Rules must
validate the actor, parent references, transition, and exact changed fields;
route guards or UI restrictions are not security controls. No booking writes
or transitions are implemented in this phase.

### `bookings/{bookingId}/privateContact/contact` — accepted-booking contact snapshot

This single, fixed-ID document is private to the assigned customer and
provider. It is separate from both the ordinary booking document and the
public provider profile because Firestore cannot redact fields from a read.
Coordinate provider acceptance and contact-snapshot creation in one atomic
Firestore transaction or batched write where feasible. Only the provider
assigned to the booking may accept it, and the child snapshot must use that
provider's own registered private phone from
`providerPrivate/{providerId}.phone`; `verificationStatus` describes overall
provider verification and does not independently verify the phone number. The
parent booking must transition from `pending` to `accepted` as part of the
operation. The customer must not be able to read contact information before
acceptance. If the operation fails, it must not leave a misleading
partially-completed acceptance flow; the write should fail atomically rather
than recording only one side of the acceptance/contact change.

| Field | Firestore type | Required | Visibility / notes |
| --- | --- | --- | --- |
| `providerId` | string | Yes | Must match both the parent booking and document provider. Immutable. |
| `providerPhone` | string | Yes | Snapshot from `providerPrivate/{providerId}.phone`; never copied into the parent booking. |
| `sharedAt` | Timestamp | Yes | Server timestamp for initial post-acceptance disclosure. |
| `updatedAt` | Timestamp | Yes | Server timestamp; update only if an explicitly authorized refresh policy is later adopted. |

Illustrative document:

```js
bookings/{bookingId_example}/privateContact/contact = {
  providerId: "uid_example_provider",
  providerPhone: "+10000000000",
  sharedAt: Timestamp(...),
  updatedAt: Timestamp(...),
}
```

Recommended access policy: allow the assigned customer and provider to read
the snapshot while the parent booking is `accepted`, `in_progress`, or
`completed`. Retaining access after completion supports reasonable follow-up
and preserves the accepted booking's contact context. A rejected or cancelled
booking must not allow reads; cancellation revokes access immediately,
including cancellation after acceptance. Define an eventual retention/deletion
period before implementation. This policy does not grant access to
unassociated users or reveal the provider's general private profile. Future
rules must load the parent booking and verify `customerId`, `providerId`, and
the allowed current `status` on every read. For the coordinated acceptance
write, rules must validate the resulting parent booking and child contact
document states using appropriate rule mechanisms, including `getAfter()`
where applicable, and confirm the child phone matches the assigned provider's
own `providerPrivate` phone. Do not implement these rules or contact sharing
in Phase 6.

### Admin identity and trusted provisioning — no extra collection

No collection is justified for the current scope. Role authorization belongs
to the trusted Firebase Authentication custom claim `admin: true`, not to
`users/{uid}.role` or client-editable settings. The profile role is descriptive
and is not an authorization source. Static, non-secret defaults belong in
application configuration. Secrets must never be stored in public Firestore
documents. If a concrete dynamic setting is later required, design only that
setting and its narrow admin-only rules rather than creating a general-purpose
settings collection.

Initial administrator provisioning is a trusted manual operation:

1. A trusted project operator creates the designated administrator's Firebase
   Authentication account.
2. The operator creates or updates the corresponding `users/{uid}` profile
   with `role: admin` through an authorized privileged process, such as the
   Firebase Console.
3. Verify the UID, email, and account ownership before granting access.
4. A trusted Firebase Admin SDK environment assigns the `admin: true` custom
   claim. Never assign this claim from React/browser code.
5. Protect and audit the initial administrator account.
6. Never expose service-account credentials in the React application.

There is no admin option in public registration, and customer/provider
registration must never assign the admin role. Ordinary clients must never
edit the admin role or grant themselves privileges. The current source rules
use the verified custom claim for the scoped customer, provider-profile, and
catalog permissions below. These source rules have not been deployed.

## Relationships

```mermaid
erDiagram
    USERS ||--o| PROVIDER_PROFILES : "same uid"
    USERS ||--o| PROVIDER_PRIVATE : "same uid"
    CATEGORIES ||--o{ SERVICES : "categoryId"
    SERVICES ||--o{ PROVIDER_SERVICES : "serviceId"
    USERS ||--o{ PROVIDER_SERVICES : "providerId"
    USERS ||--o{ BOOKINGS : "customerId"
    USERS ||--o{ BOOKINGS : "providerId"
    SERVICES ||--o{ BOOKINGS : "serviceId"
    PROVIDER_SERVICES ||--o{ BOOKINGS : "providerServiceId"
    BOOKINGS ||--o| BOOKING_PRIVATE_CONTACT : "bookingId"
```

- `users` ↔ `providerProfiles` and `providerPrivate` are one-to-zero-or-one;
  all use the provider UID as the document ID.
- A category has many global services via `services.categoryId`.
- A global service may have many provider offers via `providerServices.serviceId`.
  An offer also references its provider through `providerId`.
- A customer and provider each have many bookings. Booking fields store their
  UIDs; a booking references the chosen global service and provider offer.
- An accepted booking may have one private contact snapshot in its
  `privateContact/contact` subcollection document; it is not part of the
  parent booking or public provider profile.
- `serviceSnapshot`, `priceSnapshot`, booking address, and provider/service
  display names are point-in-time values, not live references.

## Security and access design

### Existing rules reviewed

The source rules preserve owner profile creation for customer/provider
accounts and owner profile reads. A verified admin claim permits read-only
access to customer profiles, public provider profiles (including inactive
ones), and all categories/services; it permits schema-validated category and
service creation/update, but not deletion. Admins receive no access to
`providerPrivate`, individual bookings, private booking contacts, or other
unapproved collections. Public catalog reads remain limited to active
documents. Provider self-service and participant-only booking lifecycle
permissions remain in place.

The rules are source files and have not been deployed; the Firebase Console
state has not been verified. The app's route guards are not a security
boundary. Every read/write must be authorized by rules using the trusted
custom claim, document ownership, allowed changed fields, valid values, and
status transitions. Never trust a client-supplied role.

### Role access matrix

The matrix reflects current rules for implemented collections.

| Collection / document | Public / signed-out | Customer | Provider | Admin / trusted process |
| --- | --- | --- | --- | --- |
| `users/{uid}` | R/C/U/D: No | R own; C own customer profile; U/D: No | R own; C own provider profile; U/D: No | R customer profiles only; list must constrain `role == customer`; C/U/D: No |
| `providerProfiles/{providerId}` | R active; C/U/D: No | R active; C/U/D: No | R public; C own; U own safe business fields only; D: No | R all public profiles, including inactive; C/U/D: No |
| `providerPrivate/{providerId}` | R/C/U/D: No | R/C/U/D: No | R own; C own phone/address only; D: No | R/C/U/D: No |
| `categories/{categoryId}` | R active; C/U/D: No | R active; C/U/D: No | R active; C/U/D: No | R all; C/U schema-validated; D: No |
| `services/{serviceId}` | R active; C/U/D: No | R active; C/U/D: No | R active; C/U/D: No | R all; C/U schema-validated; D: No |
| `providerServices/{providerServiceId}` | R available; C/U/D: No | R available; C/U/D: No | R offers; C own; U own offer fields; D: No (deactivate instead) | No admin-specific access; only public available offers |
| `bookings/{bookingId}` | R/C/U/D: No | R own; C own pending booking; U cancellation only from pending/accepted; D: No | R assigned; C/D: No; U only pending→accepted/rejected, accepted→in_progress, in_progress→completed | No admin-specific access; R only if independently a booking participant; no admin booking counts |
| `bookings/{bookingId}/privateContact/contact` | R/C/U/D: No | R only when parent customerId matches and status is accepted/in_progress/completed; no client create/update/delete | R only when parent providerId matches and status is accepted/in_progress/completed; create only for own assigned accepted booking if explicitly authorized; no arbitrary phone value or other-provider access | No admin-specific access; R only if independently a booking participant |
| `adminSettings` / separate `admins` collection | Not created | None | None | Not justified; use protected role record or verified claims |

`R/C/U/D` mean read/create/update/delete. Public listing access is limited to
the fields/documents designated public; Firestore cannot redact fields from an
allowed document read. “Trusted process” means an authorized privileged
operation, not a browser client or route guard.

Important rule invariants for a future implementation:

- Never allow a client to set `users.role` to `admin`; the current create rule
  permits only `customer` and `provider` and all user updates are denied.
- Provider phone must not appear in `providerProfiles` or the ordinary booking
  document. Private-contact reads must check the parent booking's
  `customerId`, `providerId`, and current status. Acceptance and contact
  snapshot creation should be coordinated atomically where feasible, and rules
  must validate the resulting parent/child state, using `getAfter()` where
  applicable. Creation must prove the caller is the assigned provider and
  that the phone is their own registered private phone; overall provider
  `verificationStatus` is not phone verification. Unrelated users must never
  gain access.
- A booking's `customerId` must match `request.auth.uid` on creation. Validate
  `providerId`, `serviceId`, `providerServiceId`, status, and snapshots against
  referenced records. Make all ownership, reference, address, and snapshot
  fields immutable after create.
- Allow only the documented lifecycle transitions and their transition
  fields. Customer cancellation is limited to pending/accepted and must set
  `cancelledBy` to the caller; providers cannot cancel or alter cancellation
  metadata.
- Admin role assignment requires trusted provisioning. Admin permissions in
  the current source rules use only the verified `admin: true` custom claim;
  never authorize from `users/{uid}.role` alone.
- Do not grant booking `list` permission for dashboard counts. A client
  aggregation count is authorized by the underlying query read rules, so it
  cannot be made count-only using Firestore rules. No count solution is
  implemented or proposed in this phase.
- Query rules are not filters: clients must issue queries constrained so every
  possible result is authorized.
- Firestore rules cannot redact fields. Keep every public-readable document
  free of private fields.

## Query plan and indexes

All list queries should be paginated with `limit()` and `startAfter(lastDoc)`;
never use offsets. Suggested page sizes are 20 for services, offers, and
bookings, adjusted after measurement. Avoid listeners for historical lists;
use one-shot reads and reserve real-time listeners for small, active views
that need immediate updates.

| Requirement | Query shape |
| --- | --- |
| Admin customer list | `users`: `role == customer`, ordered by `fullName`; paginate with a cursor |
| Active categories in display order | `categories`: `isActive == true`, ordered by `sortOrder` |
| Active services by category | `services`: `categoryId ==`, `isActive == true`, ordered by `name`, then document ID |
| Services by category and price | `services`: `categoryId ==`, `isActive == true`, ordered by `basePrice` |
| Provider services by provider | `providerServices`: `providerId ==`, `isAvailable == true`, ordered by `updatedAt` descending |
| Provider services by service | `providerServices`: `serviceId ==`, `isAvailable == true`, ordered by `customPrice` ascending |
| Customer bookings by date/status | `bookings`: `customerId ==`, `status ==`, `scheduledAt` range/order descending |
| Provider bookings by date/status | `bookings`: `providerId ==`, `status ==`, `scheduledAt` range/order descending |

The root `firestore.indexes.json` contains the composite indexes required by
the current query shapes, including the admin customer list; single-field
indexes remain automatic. `firebase.json` references this index file.
Text, map, and other non-query fields have single-field index exemptions to
avoid needless index entries. This documentation change does not deploy
indexes.

## Cost, performance, and lifecycle

- Each document read, write, and delete is billable under Firestore usage
  accounting; avoid repeatedly fetching the same profiles/catalog records and
  avoid broad listeners. Check current Spark quotas before launch because
  quotas and regional availability may change.
- Use pagination and bounded result sets. Query only required fields where
  practical, but remember Firestore document reads are charged per document.
- Do not copy entire user/provider/service documents into bookings. Snapshot
  only the small values needed to preserve booking history.
- Firestore documents have a 1 MiB maximum. Bound descriptions and notes; do
  not store growing event histories or unbounded arrays in a document.
- Indexes consume storage and add write work. Keep the composite indexes tied
  to actual screens/queries and exempt long text or maps that are never
  queried.
- Prefer deactivation (`isActive`/`isAvailable`) to deleting catalog/provider
  records that historical bookings reference. Do not cascade-delete completed
  bookings when a user/service is closed.
- Define account deletion, retention, privacy, and financial-record cleanup
  policies before implementing deletion. A client cascade cannot safely remove
  an arbitrary user's graph of records; use a trusted, auditable process if
  deletion is later required.
- Keep `providerPrivate` and bookings private. Public catalog reads must never
  return customer email/phone/address or provider phone, street address,
  pincode, verification notes/documents.

## Decisions still required before implementation

1. Define the address-entry validation and completion-dispute process.
2. Define cancellation reason constraints and any cancellation fee, refund, or
   penalty policy. None is assumed by this proposal.
3. Define how long the accepted-booking private contact snapshot is retained
   after completion, and whether it may be refreshed if a provider changes
   their phone.
4. Specify the operational audit and recovery process for manually provisioned
   administrator accounts, and select whether future rules use a protected
   role record or verified custom claims.

The approved decisions on contact visibility, customer cancellation, and
trusted manual admin provisioning are documented here. Phase 11 admin rules
are maintained separately; this document change does not deploy rules or
indexes, and no booking-count mechanism is implemented.
