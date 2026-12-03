import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';

admin.initializeApp();
const db = admin.firestore();

function assertAuth(request: { auth?: { uid: string; token: admin.auth.DecodedIdToken } }) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication is required.');
  }
  return request.auth;
}

function assertAdmin(request: { auth?: { uid: string; token: admin.auth.DecodedIdToken } }) {
  const auth = assertAuth(request);
  if (auth.token.admin !== true && auth.token.email !== 'rahmangxhd@gmail.com') {
    throw new HttpsError('permission-denied', 'Admin privileges required.');
  }
  return auth;
}

export const assignAdminRole = onCall(async (request) => {
  const caller = assertAdmin(request);
  const { targetUid, role } = request.data as { targetUid: string; role: string };
  if (!targetUid || !['user', 'creator', 'business', 'moderator', 'admin'].includes(role)) {
    throw new HttpsError('invalid-argument', 'Invalid targetUid or role.');
  }
  await admin.auth().setCustomUserClaims(targetUid, {
    admin: role === 'admin',
    moderator: role === 'moderator' || role === 'admin',
  });
  await db.doc(`users/${targetUid}`).update({
    role,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });
  if (role === 'admin') {
    await db.doc(`admins/${targetUid}`).set({
      uid: targetUid,
      grantedBy: caller.uid,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }
  await db.collection('adminAuditLogs').add({
    adminUid: caller.uid,
    action: `assign_role_${role}`,
    targetId: targetUid,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });
  return { ok: true };
});

export const approveTaskSubmission = onCall(async (request) => {
  const caller = assertAuth(request);
  const { submissionId, idempotencyKey } = request.data as {
    submissionId: string;
    idempotencyKey: string;
  };
  if (!submissionId || !idempotencyKey) {
    throw new HttpsError('invalid-argument', 'submissionId and idempotencyKey required.');
  }

  return db.runTransaction(async (tx) => {
    const ledgerRef = db.doc(`financialLedger/${idempotencyKey}`);
    if ((await tx.get(ledgerRef)).exists) {
      return { ok: true, idempotentReplay: true };
    }

    const subRef = db.doc(`taskSubmissions/${submissionId}`);
    const subSnap = await tx.get(subRef);
    if (!subSnap.exists) {
      throw new HttpsError('not-found', 'Submission not found.');
    }
    const sub = subSnap.data()!;
    if (sub.businessId !== caller.uid && caller.token.admin !== true) {
      throw new HttpsError('permission-denied', 'Only the campaign owner or admin may approve.');
    }
    if (sub.status === 'Approved' || sub.status === 'Paid') {
      throw new HttpsError('failed-precondition', 'Submission already approved.');
    }

    const amountMinor = Number(sub.paymentMinor);
    if (!Number.isInteger(amountMinor) || amountMinor <= 0) {
      throw new HttpsError('invalid-argument', 'Invalid payment amount.');
    }

    const walletRef = db.doc(`walletAccounts/${sub.workerId}`);
    tx.update(subRef, {
      status: 'Approved',
      reviewedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    tx.set(ledgerRef, {
      transactionId: idempotencyKey,
      uid: sub.workerId,
      amountMinor,
      currency: 'BDT',
      type: 'Task Payment',
      referenceId: submissionId,
      description: `Approved task: ${sub.taskTitle}`,
      status: 'Verified',
      idempotencyKey,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      verifiedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    tx.update(walletRef, {
      availableBalanceMinor: admin.firestore.FieldValue.increment(amountMinor),
      totalEarnedMinor: admin.firestore.FieldValue.increment(amountMinor),
      taskEarningsMinor: admin.firestore.FieldValue.increment(amountMinor),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    return { ok: true };
  });
});

export const createWithdrawalRequest = onCall(async (request) => {
  const caller = assertAuth(request);
  const { method, accountLabel, amountMinor, idempotencyKey } = request.data as {
    method: 'bKash' | 'Nagad' | 'Bank Transfer';
    accountLabel: string;
    amountMinor: number;
    idempotencyKey: string;
  };
  if (!['bKash', 'Nagad', 'Bank Transfer'].includes(method) || !accountLabel || !idempotencyKey) {
    throw new HttpsError('invalid-argument', 'Missing withdrawal parameters.');
  }
  if (!Number.isInteger(amountMinor) || amountMinor < 10000) {
    throw new HttpsError('invalid-argument', 'Minimum withdrawal is 10000 paisa (৳100.00).');
  }

  return db.runTransaction(async (tx) => {
    const wdRef = db.doc(`withdrawalRequests/${idempotencyKey}`);
    if ((await tx.get(wdRef)).exists) {
      return { ok: true, idempotentReplay: true };
    }
    const walletRef = db.doc(`walletAccounts/${caller.uid}`);
    const walletSnap = await tx.get(walletRef);
    if (!walletSnap.exists) {
      throw new HttpsError('not-found', 'Wallet not initialized.');
    }
    const avail = Number(walletSnap.data()!.availableBalanceMinor || 0);
    if (avail < amountMinor) {
      throw new HttpsError('failed-precondition', 'Insufficient available balance.');
    }

    const feeMinor = method === 'Bank Transfer' ? 2500 : Math.round(amountMinor * 0.015);
    const netAmountMinor = amountMinor - feeMinor;

    tx.set(wdRef, {
      uid: caller.uid,
      method,
      accountLabel,
      amountMinor,
      feeMinor,
      netAmountMinor,
      currency: 'BDT',
      status: 'Requested',
      idempotencyKey,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    tx.set(db.doc(`financialLedger/${idempotencyKey}`), {
      transactionId: idempotencyKey,
      uid: caller.uid,
      amountMinor: -amountMinor,
      currency: 'BDT',
      type: 'Withdrawal',
      referenceId: idempotencyKey,
      description: `Withdrawal request via ${method}`,
      status: 'Pending',
      idempotencyKey,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    tx.update(walletRef, {
      availableBalanceMinor: admin.firestore.FieldValue.increment(-amountMinor),
      pendingBalanceMinor: admin.firestore.FieldValue.increment(amountMinor),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    return { ok: true };
  });
});

export const verifyAndSettleWithdrawal = onCall(async (request) => {
  const caller = assertAdmin(request);
  const { withdrawalId, approved, providerReference } = request.data as {
    withdrawalId: string;
    approved: boolean;
    providerReference?: string;
  };
  if (!withdrawalId) {
    throw new HttpsError('invalid-argument', 'withdrawalId is required.');
  }

  return db.runTransaction(async (tx) => {
    const wdRef = db.doc(`withdrawalRequests/${withdrawalId}`);
    const wdSnap = await tx.get(wdRef);
    if (!wdSnap.exists) {
      throw new HttpsError('not-found', 'Withdrawal request not found.');
    }
    const wd = wdSnap.data()!;
    if (wd.status !== 'Requested' && wd.status !== 'Under Review') {
      throw new HttpsError('failed-precondition', 'Withdrawal already settled.');
    }
    const walletRef = db.doc(`walletAccounts/${wd.uid}`);

    if (approved) {
      if (!providerReference) {
        throw new HttpsError('invalid-argument', 'Verified providerReference is required.');
      }
      tx.update(wdRef, {
        status: 'Paid',
        providerReference,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      tx.update(walletRef, {
        pendingBalanceMinor: admin.firestore.FieldValue.increment(-wd.amountMinor),
        totalWithdrawnMinor: admin.firestore.FieldValue.increment(wd.amountMinor),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    } else {
      tx.update(wdRef, {
        status: 'Rejected',
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      tx.update(walletRef, {
        pendingBalanceMinor: admin.firestore.FieldValue.increment(-wd.amountMinor),
        availableBalanceMinor: admin.firestore.FieldValue.increment(wd.amountMinor),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    tx.set(db.collection('adminAuditLogs').doc(), {
      adminUid: caller.uid,
      action: approved ? 'withdrawal_paid' : 'withdrawal_rejected',
      targetId: withdrawalId,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    return { ok: true };
  });
});
