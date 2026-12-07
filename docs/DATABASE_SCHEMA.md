# Database Schema

The preliminary schema in this file has been superseded by the Phase 6
architecture proposal in
[FIRESTORE_DATABASE_DESIGN.md](FIRESTORE_DATABASE_DESIGN.md). That document
preserves the implemented `users/{uid}` fields and defines the proposed
collections, field types, access model, relationships, queries, and indexes.

The canonical proposal incorporates the finalized Phase 6 decisions:
provider contact is stored in a booking-specific private snapshot and is
available only to that booking's customer and provider after acceptance;
customers may cancel pending or accepted bookings; reviews require admin
moderation before publication; and admin accounts require trusted manual
provisioning. Only published reviews are public, and public review documents
contain no customer UID or email.

The proposal is documentation only. No new collections, documents, rules, or
indexes have been deployed. The existing root `firestore.indexes.json` remains
a proposal aligned with the documented query plan.
