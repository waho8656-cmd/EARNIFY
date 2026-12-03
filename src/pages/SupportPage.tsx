import React, { useState } from 'react';
import { LifeBuoy, ShieldCheck, Send, Copy, ExternalLink } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useEarnify } from '../context/EarnifyContext';
import { sanitizeText } from '../utils/format';
import firestoreRulesRaw from '../../firestore.rules?raw';

export const SupportPage: React.FC = () => {
  const { user, openAuthModal, showToast } = useEarnify();
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<
    'Task & Dispute' | 'Wallet & Payout' | 'Account & Safety' | 'Business Billing' | 'Bug Report'
  >('Task & Dispute');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return openAuthModal('login');
    setBusy(true);
    try {
      await apiRequest('/api/support/tickets', {
        method: 'POST',
        requireAuth: true,
        body: {
          subject: sanitizeText(subject, 140),
          category,
          message: sanitizeText(message, 1500),
        },
      });
      setSubject('');
      setMessage('');
      showToast('Support ticket created. Our Dhaka operations team will respond shortly.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit support ticket.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyRules = () => {
    navigator.clipboard?.writeText(firestoreRulesRaw);
    showToast('firestore.rules copied! Paste into Firebase Console → Firestore → Rules and click Publish.', 'success');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <LifeBuoy className="w-5 h-5 text-[#2563EB]" />
          <h1 className="text-xl font-bold">EARNIFY Support & Legal Policies</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Ticket subject"
              className="px-3 py-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as typeof category)}
              className="px-3 py-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
            >
              <option value="Task & Dispute">Task & Dispute</option>
              <option value="Wallet & Payout">Wallet & Payout</option>
              <option value="Account & Safety">Account & Safety</option>
              <option value="Business Billing">Business Billing</option>
              <option value="Bug Report">Bug Report</option>
            </select>
          </div>
          <textarea
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your question or issue with reference IDs if applicable..."
            className="w-full p-3 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
          />
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{busy ? 'Sending...' : 'Submit Support Ticket'}</span>
          </button>
        </form>
      </div>

      {/* Policies */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-bold">Earnings & Commercial Policy</h2>
          <p className="text-xs text-[#64748B] leading-relaxed">
            EARNIFY operates strictly on legitimate commercial tasks, business subscriptions, and approved creator sponsorships. Deposit-to-earn, guaranteed daily returns, and artificial engagement payouts are prohibited.
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-bold">Withdrawal & Refund Policy</h2>
          <p className="text-xs text-[#64748B] leading-relaxed">
            Withdrawals via bKash, Nagad, or Bangladesh Bank Transfer require verified 18+ eligibility and licensed gateway confirmation. Unused business escrow funds can be refunded after campaign reconciliation.
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-bold">Terms of Service & Community Guidelines</h2>
          <p className="text-xs text-[#64748B] leading-relaxed">
            Users must publish original content, respect intellectual property, and avoid spam, harassment, or duplicate account abuse. Violations trigger moderation review and suspension.
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
            <span>Firebase Setup & Compliance (earnging-dbefb)</span>
          </h2>
          <p className="text-xs text-[#64748B] leading-relaxed">
            In Firebase Console for <span className="font-mono-num">earnging-dbefb</span>, enable Email/Password + Google Authentication, and publish <span className="font-mono-num">firestore.rules</span> so database reads &amp; writes succeed.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopyRules}
              className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy firestore.rules</span>
            </button>
            <a
              href="https://console.firebase.google.com/project/earnging-dbefb/firestore/rules"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg border border-[#E7ECF3] dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <span>Open Firebase Rules</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
