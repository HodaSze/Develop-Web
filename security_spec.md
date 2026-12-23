# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Default-Deny Baseline:** Every unmatched path under `/databases/{database}/documents` is denied read and write (`allow read, write: if false;`).
2. **Verified Admin-Only Mutations:** Only authenticated Google users whose `email_verified == true` AND either match a bootstrapped owner email (`dailycateringjogja@gmail.com` / `xyz.hoda@gmail.com`) or have a corresponding document in `/admins/{request.auth.uid}` can create, update, or delete CMS collections (`weekly_menus`, `package_pricelists`, `add_on_items`, `food_gallery_videos`, `testimonials`, `cms_config`, `coverage_areas`) or manage `/admins/{adminId}`.
3. **Public Non-PII Catalog Reads:** Visitors may read (`get`, `list`) the public catering catalog collections (`weekly_menus`, `package_pricelists`, `add_on_items`, `food_gallery_videos`, `testimonials`, `cms_config`, `coverage_areas`). None of these collections store PII (emails, phone numbers, or home addresses).
4. **Admin PII Isolation:** `/admins/{adminId}` contains admin email addresses and is strictly readable and writable only by verified admins (`isAdmin()`).
5. **Strict Key & Size Validation:** Every document write validates `hasAll` + `hasOnly` (on create), `affectedKeys().hasOnly(...)` (on update), `isValidId()` on document IDs, strict `.size()` bounds on all strings, enum checks on constrained strings, integer/number bounds on prices, coordinates (`[-90..90]`, `[-180..180]`), polygon vertex counts (`3..500`), and sort orders, and `updatedAt == request.time` (plus immutable `createdAt` on `/admins/{adminId}`).

## 2. Dirty Dozen Attack Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Write to `weekly_menus`:** Unauthenticated client attempts `setDoc(doc(db, 'weekly_menus', 'reguler-senin-lunch'), ...)` -> DENIED.
2. **Non-Admin Authenticated Write:** Random verified Google user (`other@gmail.com`) without `/admins/{uid}` entry attempts `setDoc` on `package_pricelists/reguler` -> DENIED.
3. **Unverified Email Spoofing:** Authenticated token with `email: 'dailycateringjogja@gmail.com'` and `email_verified: false` attempts write -> DENIED (`email_verified == true` enforced).
4. **Self-Assigned Admin Escalation:** Non-admin user attempts `setDoc(doc(db, 'admins', request.auth.uid), { role: 'admin', ... })` -> DENIED.
5. **Non-Admin Read of Admin PII:** Authenticated non-admin attempts `getDoc` or `getDocs` on `/admins` -> DENIED.
6. **Shadow Field Injection on Create:** Admin sends extra ghost field `{ isFeaturedHack: true }` when creating a `testimonials` doc -> DENIED by `keys().hasOnly(...)`.
7. **Shadow Field Injection on Update:** Admin attempts `updateDoc` modifying `createdAt` on `/admins/{id}` -> DENIED by `affectedKeys().hasOnly(...)` and immutability check.
8. **ID Poisoning Attack:** Admin attempts to create `/food_gallery_videos/bad$id..slash` or a 300-char document ID -> DENIED by `isValidId()`.
9. **Resource Exhaustion (1MB String):** Admin or attacker sends 5,000-character string in `weekly_menus.description` -> DENIED by `.size() <= 400`.
10. **Invalid Enum Value:** Payload sets `weekly_menus.day = "Minggu"` or `packageId = "invalid"` -> DENIED by enum allowlist.
11. **Negative Price / Type Poisoning:** Payload sets `add_on_items.price = -500` or `price = "gratis"` -> DENIED by `(data.price is int || data.price is float) && data.price >= 0 && data.price <= 100000000`.
12. **Client Timestamp Forgery:** Payload passes a custom Date instead of `serverTimestamp()` (`updatedAt != request.time`) -> DENIED by `data.updatedAt == request.time`.
