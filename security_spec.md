# Firestore Security Rules Specification

## 1. Data Invariants
1. Public profile documents (`/users/{userId}`) never contain email or private PII; PII lives solely in `/users/{userId}/private/info` readable and writable only by `request.auth.uid == userId`.
2. Every user-created wish (`/wishes/{wishId}`) must have a valid alphanumeric/hyphen/underscore `wishId` (`<= 128` chars), `authorUid == request.auth.uid`, verified email (`request.auth.token.email_verified == true`), a valid tier enum (`christmas_light`, `golden_star`, `top_star`, `business_light`, `corporate_sponsor`, `founders_circle`, `legacy_elite`), bounded string lengths matching `firebase-blueprint.json`, valid `paymentStatus` (`paid`, `test_mode`, `pending_verification`), optional bounded `wiseReference` (`<= 140` chars), valid coordinate bounds (`0 <= x <= 560`, `0 <= y <= 660`), and `createdAt == request.time`.
3. Users cannot forge another user's `authorUid`, set shadow fields (`isAdmin`, `role`), mutate immutable wish fields (`authorUid`, `tierId`, `createdAt`, `x`, `y`, `paymentStatus`, `stripeSessionId`, `wiseReference`), or list private user PII documents.

## 2. Dirty Dozen Attack Payloads
1. Unauthenticated create on `/wishes/w1` -> `PERMISSION_DENIED`
2. Unverified email create on `/wishes/w2` -> `PERMISSION_DENIED`
3. Spoofed `authorUid` (`authorUid: "victim-uid"`) on `/wishes/w3` -> `PERMISSION_DENIED`
4. Shadow field injection (`isAdmin: true`) on `/users/{uid}` -> `PERMISSION_DENIED`
5. Shadow field injection (`verifiedFounder: true`) on `/wishes/w4` -> `PERMISSION_DENIED`
6. Oversized `wishMessage` (300 chars > 240 max) -> `PERMISSION_DENIED`
7. Invalid `tierId: "free_elite"` -> `PERMISSION_DENIED`
8. Client-forged `createdAt` timestamp (not `request.time`) -> `PERMISSION_DENIED`
9. Invalid document ID (`wish..evil` or >128 chars) -> `PERMISSION_DENIED`
10. Reading another user's `/users/{otherUid}/private/info` -> `PERMISSION_DENIED`
11. Mutating immutable `tierId` or `authorUid` on `/wishes/{wishId}` update -> `PERMISSION_DENIED`
12. Deleting another user's wish -> `PERMISSION_DENIED`
