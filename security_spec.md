# CareNear Firestore Security Specification (Phase 0)

## Data Invariants
1. **Default Deny**: All paths outside explicitly allowed matches are denied by `match /{document=**} { allow read, write: if false; }`.
2. **PII Isolation**: `/users/{userId}` stores `email`, `displayName`, and `photoURL`. Only the owner (`request.auth.uid == userId`) or a verified admin (`isAdmin()`) may read or write it.
3. **No Self-Assigned Privileges**: Users cannot set `role`, `isAdmin`, or any undocumented shadow field on `/users/{userId}`, and clients cannot write to `/admins/{userId}`.
4. **Verified Identity**: Write operations require `request.auth != null && request.auth.token.email_verified == true`.
5. **Owner-Scoped Subcollections**: `/users/{userId}/favorites/{providerId}` and `/users/{userId}/history/{searchId}` strictly require `request.auth.uid == userId` AND `incoming().ownerId == userId`.
6. **Report Lifecycle Integrity**: Users create `/reports/{reportId}` strictly with `ownerId == request.auth.uid`, `status == 'pending_review'`, `adminNote == ''`, and server timestamps (`request.time`). Only verified admins can transition `status` or edit `adminNote`. Once `status` reaches `'resolved'` or `'dismissed'`, only admins may adjust it.
7. **Strict Query Enforcement**: `allow list` on `/reports` strictly evaluates `resource.data.ownerId == request.auth.uid || isAdmin()`.
8. **Path & Field Bounds**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and every string field has strict `.size()` limits.

## Dirty Dozen Attack Payloads (All Must Be Denied)
1. **Unauthenticated read of `/users/alice`**: No auth token -> `PERMISSION_DENIED`.
2. **Cross-user PII read**: `bob` reads `/users/alice` -> `PERMISSION_DENIED`.
3. **Shadow field / privilege escalation on create**: `alice` creates `/users/alice` with `isAdmin: true` -> `PERMISSION_DENIED`.
4. **Unverified email spoofing admin**: Token has `email: 'hamlesh17@gmail.com'`, `email_verified: false` -> `PERMISSION_DENIED`.
5. **Writing to `/admins/{uid}` from client**: Authenticated user attempts `setDoc('/admins/bob', { enabled: true })` -> `PERMISSION_DENIED`.
6. **Cross-user favorite injection**: `bob` writes `/users/alice/favorites/prov-1` -> `PERMISSION_DENIED`.
7. **Owner ID spoofing on report create**: `bob` creates `/reports/CN-123` with `ownerId: 'alice'` -> `PERMISSION_DENIED`.
8. **State shortcutting on report create**: `bob` creates `/reports/CN-123` with `status: 'resolved'` -> `PERMISSION_DENIED`.
9. **Non-admin report triage**: `bob` updates `status` or `adminNote` on `/reports/CN-123` -> `PERMISSION_DENIED`.
10. **Ghost field update on report**: Admin updates `/reports/CN-123` adding `extraField: 'hack'` -> `PERMISSION_DENIED`.
11. **Fake client timestamp**: Creating a report with `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
12. **Poisoned oversized ID or note**: Creating `/reports/{1500_char_id}` or `note` with `> 400` chars -> `PERMISSION_DENIED`.
