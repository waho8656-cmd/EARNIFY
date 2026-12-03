# EARNIFY — Connect. Create. Work. Earn.

EARNIFY is a full-stack social networking, digital task marketplace, creator monetization, business campaign, and BDT (`৳`) wallet platform built for Bangladesh (`Asia/Dhaka`), with full **English** and **বাংলা (Bengali)** support.

## Pre-Configured Firebase Project
The frontend is pre-wired in `src/firebase/config.ts` and `firebase-applet-config.json` to project **`earnging-dbefb`**.

### Firebase Console Checklist
1. Enable **Email/Password** and **Google** providers in **Firebase Console → Authentication → Sign-in method**.
2. Create the default **Cloud Firestore** database in `earnging-dbefb`.
3. Enable **Firebase Storage** in `earnging-dbefb`.
4. Deploy rules and indexes:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```
5. Deploy trusted Cloud Functions (`functions/src/index.ts`) on a Blaze project:
   ```bash
   cd functions && npm install && npm run deploy
   ```

## Core Architecture
- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 (`Plus Jakarta Sans`, `DM Sans`, `Hind Siliguri`, `JetBrains Mono`) + Chart.js + Lucide Icons.
- **Database & Security**: `firebase-blueprint.json`, `firestore.rules`, `storage.rules`, `firestore.indexes.json`.
- **Financial Integrity**: All monetary amounts use integer minor units (`paisa`, where `100 paisa = ৳1.00`) and append-only ledger records (`financialLedger`).

## Testing & Verification
- Type-check & build:
  ```bash
  npm run lint && npm run build
  ```
- Security Rules Emulator test suite: `firestore.rules.test.ts` (see `security_spec.md`).

## Production Readiness Checklist
- [x] EARNIFY brand identity applied across UI, HTML metadata, and `metadata.json`.
- [x] Firebase project `earnging-dbefb` configured in `src/firebase/config.ts`.
- [x] Bilingual English & বাংলা switcher (`Hind Siliguri` font).
- [x] 18+ age verification check on registration, tasks, creator monetization, and withdrawals.
- [x] Default-deny `firestore.rules` & `storage.rules` + Cloud Functions (`functions/src/index.ts`).
- [ ] Deploy `firestore.rules`, `storage.rules`, and Cloud Functions to `earnging-dbefb` before going live.
- [ ] Complete Bangladesh Bank / MFS merchant licensing (bKash/Nagad) and legal review prior to enabling live money disbursement.
