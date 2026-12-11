# Security Specification: Bucket Storage RBAC

## 1. Data Invariants
1. **User Identity & Privilege Escalation Guard**: A user document at `/users/{userId}` can only be created by the matching authenticated user (`request.auth.uid == userId`) with verified email, and `role` may only be `'admin'` if `request.auth.token.email == 'agustoyuzron002@gmail.com'` and `email_verified == true`; all other self-registrations must have `role == 'mahasiswa'`.
2. **PII Isolation**: User documents contain `email` and `name`. Only the document owner (`request.auth.uid == userId`) or a verified admin (`isAdmin()`) may read `/users/{userId}`; listing `/users` is restricted to `isAdmin()`.
3. **Bucket Governance**: Only verified admins (`users/{uid}.role == 'admin'`) may create, update, or delete `/buckets/{bucketId}`. Authenticated users (`admin` and `mahasiswa`) may read buckets.
4. **Relational Integrity for Folders & Files**: Every folder in `/folders/{folderId}` and file in `/files/{fileId}` must reference an existing parent bucket (`exists(/databases/$(database)/documents/buckets/$(incoming().bucketId))`) on creation, and only verified admins may create, update, or delete them. Files `<= 700 KB` (`716800` bytes) must use `storageMode == 'firestore'` with payload stored in `/file_contents/{fileId}`, while files `> 700 KB` and `<= 25 MB` (`26214400` bytes) must use `storageMode == 'indexeddb'`.
5. **File Content Isolation**: `/file_contents/{fileId}` documents enforce `dataUrl.size() <= 1000000`, forbid `list` queries (`allow list: if false`) and updates, allow targeted `get` only to authenticated users, and restrict `create`/`delete` to verified admins.
6. **Immutable Audit Fields & Strict Keys**: `createdAt` and ownership fields (`uid`, `email`, `createdBy`, `uploadedBy`) are immutable after creation, `createdAt == request.time` on creation, and every document schema enforces exact `hasAll` + `hasOnly` key allowlists.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Self-escalation on `users/{uid}` create by non-admin setting `role: "admin"`.
2. Privilege escalation on `users/{uid}` update by `mahasiswa` changing `role` to `"admin"`.
3. Cross-user PII read (`get /users/otherUid`) by a `mahasiswa`.
4. Unauthenticated read on `buckets`, `folders`, or `files`.
5. Bucket creation by `mahasiswa` (`role: "mahasiswa"`).
6. Bucket creation by `admin` with shadow field (`isPublicOverride: true`).
7. Bucket creation with oversized `id` (> 63 chars) or uppercase characters.
8. Folder creation referencing non-existent `bucketId`.
9. File creation by `mahasiswa`.
10. File creation with disallowed extension (`.exe`).
11. File creation with client-forged `createdAt` timestamp instead of server `request.time`.
12. File deletion by `mahasiswa`.
