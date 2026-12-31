# Security Spec — School Private Document Vault (Firestore Metadata Sync)

## 1. Data Invariants
1. Every `/files/{fileId}` document must belong to a verified Firebase Auth user (`ownerId == request.auth.uid`), with `driveFileId == fileId` and strictly validated ID regex `^[a-zA-Z0-9_\\-]+$`.
2. No raw file binaries or base64 blobs are stored in Firestore; only Drive metadata fields allowlisted in `firebase-blueprint.json` are accepted.
3. Timestamps `uploadedAt` and `updatedAt` are server-enforced (`request.time`); `uploadedAt`, `ownerId`, `driveFileId`, and `folderId` are immutable on update.
4. `settings/{settingId}` stores only `vaultFolderId`, `folderName`, `ownerId`, and `updatedAt`; only the owner (or bootstrapped verified admin) can read or mutate it.
5. `allow list` queries on `/files` strictly require `resource.data.ownerId == request.auth.uid || isAdmin()`.
6. Unverified emails (`email_verified != true`) are rejected on all write operations.

## 2. Dirty Dozen Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Create**: Create `/files/abc123` with `request.auth == null`.
2. **Identity Spoofing**: Create `/files/abc123` with `ownerId: "victim-uid"` when signed in as `"attacker-uid"`.
3. **Unverified Email Admin Spoof**: Write with `email: "vinayakmishra923@gmail.com"` and `email_verified: false`.
4. **Shadow Field Injection**: Create `/files/abc123` including extra field `isVerified: true` or `rawBase64: "..."`.
5. **Path ID Poisoning**: Create `/files/` with a 200-char ID or invalid chars (`../evil`).
6. **Value Poisoning (Size)**: Update `/files/abc123` setting `name` to a 5,000-character string.
7. **Value Poisoning (Type)**: Update `/files/abc123` setting `trashed: "yes"` instead of boolean.
8. **Invalid Enum**: Create `/files/abc123` with `fileType: "executable"`.
9. **Client Timestamp Forgery**: Create `/files/abc123` with `uploadedAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()`.
10. **Immortal Field Tampering**: Update `/files/abc123` changing `ownerId` or `uploadedAt`.
11. **Cross-User Read/List**: Signed-in user B attempts `get` or unfiltered `list` on user A's `/files`.
12. **Settings Hijack**: Non-owner user B attempts to overwrite `settings/driveConfig` `vaultFolderId`.
