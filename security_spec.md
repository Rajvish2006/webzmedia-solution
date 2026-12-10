# Firestore Security Specification

## Data Invariants
1. Only the single verified administrator (`office56630@gmail.com` with `email_verified == true`) may read, update, or delete `/enquiries`, `/admins`, or inactive/draft content, or mutate `/services`, `/pricing`, `/portfolio`, `/blogs`, `/testimonials`, and `/settings`.
2. Public visitors may read `active` services, pricing packages, portfolio projects, testimonials, `published` blog posts, and `settings/site-settings`.
3. Public visitors may create a new `/enquiries/{enquiryId}` document ONLY with `status == 'New'`, `adminNotes == ''`, valid bounded string lengths, and server-verified timestamps (`createdAt == request.time`, `updatedAt == request.time`).
4. Every write validates strict allowlisted keys (`keys().hasAll(...) && keys().hasOnly(...)` on create, `diff(existing()).affectedKeys().hasOnly(...)` on update), valid document IDs (`isValidId`), and immutable `createdAt`.

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read (`get`/`list`) of `/enquiries/{enquiryId}` (PII leak attempt).
2. Signed-in non-admin Google user attempting `list` or `get` on `/enquiries`.
3. Signed-in attacker with spoofed email claim where `email_verified == false` attempting admin write.
4. Visitor creating `/enquiries/{id}` with `status: 'Converted'` or non-empty `adminNotes`.
5. Visitor creating `/enquiries/{id}` with shadow field `{ isVerified: true }`.
6. Visitor creating `/enquiries/{id}` with backdated/forged `createdAt` timestamp instead of `request.time`.
7. Attacker injecting a >128 char or slash-containing document ID (`../bad` or 2KB string) in `/services/{serviceId}`.
8. Non-admin creating or updating `/admins/{uid}` with `role: 'super_admin'`.
9. Non-admin listing `/blogs` without `status == 'published'` filter (attempting to scrape drafts).
10. Admin or caller attempting `update` on `/services/{id}` with forged `createdAt` modification.
11. Unauthenticated caller attempting to create or update `/settings/site-settings`.
12. Visitor creating `/enquiries/{id}` with oversized `message` (>3000 chars) or missing `email`.
