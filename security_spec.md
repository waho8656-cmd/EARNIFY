# EARNIFY Security Specification & Invariants

1. **Identity Integrity**: Users can only create or edit their own `users/{uid}` and `userProfiles/{uid}` records and cannot elevate `role` or `isVerifiedBadge`.
2. **PII Isolation**: Private user records (`users/{uid}`) and `walletAccounts/{uid}` are readable only by the owner or verified Admin.
3. **Append-Only Financial Ledger**: `financialLedger/{transactionId}` forbids all updates and deletions by any user.
4. **Zero Client Balance Inflation**: `walletAccounts/{uid}` rejects non-zero initial balances and forbids ordinary users from updating balances.
5. **Withdrawal Verification**: Users cannot update or approve their own `withdrawalRequests`.
6. **Private Messaging**: `conversations` and `messages` are accessible strictly to the two listed `participantIds`.
7. **Post & Comment Ownership**: Users cannot edit or delete posts or comments authored by other users.
