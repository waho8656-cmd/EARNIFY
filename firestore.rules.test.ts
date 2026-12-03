/**
 * EARNIFY Firebase Rules Emulator Test Suite
 * Run against Firebase Firestore Emulator:
 *   npx firebase emulators:exec --only firestore "npx vitest run firestore.rules.test.ts"
 */
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

let testEnv: RulesTestEnvironment;

export async function runEarnifySecurityTests() {
  testEnv = await initializeTestEnvironment({
    projectId: 'earnging-dbefb',
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8'),
    },
  });

  const alice = testEnv.authenticatedContext('alice_uid', {
    email: 'alice@example.com',
    email_verified: true,
  });
  const bob = testEnv.authenticatedContext('bob_uid', {
    email: 'bob@example.com',
    email_verified: true,
  });
  const anon = testEnv.unauthenticatedContext();

  // 1. Unauthorized read of private user PII
  await assertFails(getDoc(doc(anon.firestore(), 'users/alice_uid')));
  await assertFails(getDoc(doc(bob.firestore(), 'users/alice_uid')));

  // 2. Role escalation attempt
  await assertFails(
    setDoc(doc(alice.firestore(), 'users/alice_uid'), {
      uid: 'alice_uid',
      fullName: 'Alice',
      username: 'alice_bd',
      email: 'alice@example.com',
      role: 'admin',
      accountStatus: 'active',
      isVerifiedBadge: false,
    })
  );

  // 3. Valid user creation + non-zero wallet manipulation block
  await assertSucceeds(
    setDoc(doc(alice.firestore(), 'users/alice_uid'), {
      uid: 'alice_uid',
      fullName: 'Alice',
      username: 'alice_bd',
      email: 'alice@example.com',
      role: 'user',
      accountStatus: 'active',
      isVerifiedBadge: false,
    })
  );
  await assertFails(
    setDoc(doc(alice.firestore(), 'walletAccounts/alice_uid'), {
      uid: 'alice_uid',
      currency: 'BDT',
      availableBalanceMinor: 500000,
      pendingBalanceMinor: 0,
      totalEarnedMinor: 500000,
      totalWithdrawnMinor: 0,
    })
  );

  // 4. Unauthorized content deletion & cross-user post edit
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'posts/post_1'), {
      authorId: 'alice_uid',
      type: 'text',
      content: 'Original post',
      privacy: 'public',
    });
  });
  await assertFails(deleteDoc(doc(bob.firestore(), 'posts/post_1')));
  await assertFails(
    updateDoc(doc(bob.firestore(), 'posts/post_1'), { content: 'Tampered' })
  );

  // 5. Unauthorized withdrawal approval by creator
  await assertSucceeds(
    setDoc(doc(alice.firestore(), 'withdrawalRequests/wd_1'), {
      uid: 'alice_uid',
      method: 'bKash',
      amountMinor: 15000,
      status: 'Requested',
    })
  );
  await assertFails(
    updateDoc(doc(alice.firestore(), 'withdrawalRequests/wd_1'), { status: 'Paid' })
  );

  await testEnv.cleanup();
}
