import React, { useEffect, useState } from 'react';
import { Building2, CheckCircle2, Plus, PlusCircle, XCircle } from 'lucide-react';
import { useEarnify } from '../context/EarnifyContext';
import { apiRequest } from '../services/api';
import { bdtToMinor, formatBDT } from '../utils/format';
import type {
  BusinessRecord,
  TaskApplication,
  TaskCategory,
  TaskItem,
  TaskSubmission,
} from '../types';

export const BusinessHubPage: React.FC = () => {
  const { user, userDoc, showToast, language, refreshState, openAuthModal } = useEarnify();
  const [business, setBusiness] = useState<BusinessRecord | null>(null);
  const [myTasks, setMyTasks] = useState<TaskItem[]>([]);
  const [applications, setApplications] = useState<TaskApplication[]>([]);
  const [submissions, setSubmissions] = useState<TaskSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  // Business registration form
  const [bizName, setBizName] = useState('');
  const [industry, setIndustry] = useState('E-Commerce & Retail');
  const [district, setDistrict] = useState('Dhaka');
  const [tradeLicense, setTradeLicense] = useState('');
  const [bizDesc, setBizDesc] = useState('');

  // Escrow deposit form
  const [escrowAmountBDT, setEscrowAmountBDT] = useState('1000');
  const [escrowChannel, setEscrowChannel] = useState<'bKash Merchant' | 'Nagad Commercial' | 'Bank Escrow'>('bKash Merchant');
  const [escrowRef, setEscrowRef] = useState('');

  // Campaign creation form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Graphic Design');
  const [description, setDescription] = useState('');
  const [skills, setSkills] = useState('Canva, Figma');
  const [workersCount, setWorkersCount] = useState(5);
  const [paymentPerWorkerBDT, setPaymentPerWorkerBDT] = useState(150);
  const [deadline, setDeadline] = useState('');
  const [requirements, setRequirements] = useState('');
  const [busy, setBusy] = useState(false);

  const loadBusiness = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest('/api/me/state', { requireAuth: true });
      setBusiness(data.business || null);
      setMyTasks(data.myTasks || []);
      setApplications(data.businessApplications || []);
      setSubmissions(data.businessSubmissions || []);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load Business Hub.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBusiness();
  }, [user]);

  const handleRegisterBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userDoc) {
      openAuthModal('login');
      return;
    }
    setBusy(true);
    try {
      await apiRequest('/api/business/register', {
        method: 'POST',
        requireAuth: true,
        body: {
          businessName: bizName,
          industry,
          district,
          tradeLicenseOrRegistration: tradeLicense,
          description: bizDesc,
        },
      });
      showToast('Business profile created! Fund campaign escrow below to publish tasks.', 'success');
      await Promise.all([refreshState(), loadBusiness()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Registration failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDepositEscrow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return openAuthModal('login');
    const amountMinor = bdtToMinor(Number(escrowAmountBDT) || 0);
    if (amountMinor < 10000) {
      showToast('Minimum escrow deposit is ৳100.00.', 'error');
      return;
    }
    setBusy(true);
    try {
      await apiRequest('/api/business/fund-escrow', {
        method: 'POST',
        requireAuth: true,
        body: {
          amountMinor,
          channel: escrowChannel,
          reference: escrowRef.trim(),
        },
      });
      setEscrowRef('');
      showToast('Business escrow funded successfully.', 'success');
      await Promise.all([refreshState(), loadBusiness()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Escrow funding failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const totalWorkerBudgetMinor = bdtToMinor(workersCount * paymentPerWorkerBDT);
  const serviceFeeMinor = Math.round(totalWorkerBudgetMinor * 0.1);
  const totalRequiredMinor = totalWorkerBudgetMinor + serviceFeeMinor;

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !business) return;
    if ((business.escrowBalanceMinor || 0) < totalRequiredMinor) {
      showToast(
        `Please deposit at least ${formatBDT(totalRequiredMinor, language)} into Business Escrow first.`,
        'error'
      );
      return;
    }
    setBusy(true);
    try {
      await apiRequest('/api/business/campaigns', {
        method: 'POST',
        requireAuth: true,
        body: {
          title,
          category,
          description,
          requiredSkills: skills
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          workersCount,
          paymentPerTaskMinor: bdtToMinor(paymentPerWorkerBDT),
          deadline,
          submissionRequirements: requirements,
        },
      });
      setTitle('');
      setDescription('');
      setRequirements('');
      showToast('Task campaign published to EARNIFY Marketplace.', 'success');
      await Promise.all([refreshState(), loadBusiness()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to publish campaign.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAssignApplicant = async (app: TaskApplication) => {
    try {
      await apiRequest(`/api/business/applications/${app.id}/assign`, {
        method: 'POST',
        requireAuth: true,
      });
      showToast(`Assigned task to ${app.applicantName}`, 'success');
      loadBusiness();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Assignment failed.', 'error');
    }
  };

  const handleReviewSubmission = async (
    sub: TaskSubmission,
    decision: 'Approved' | 'Rejected',
    rejectionReason = ''
  ) => {
    try {
      await apiRequest(`/api/business/submissions/${sub.id}/review`, {
        method: 'POST',
        requireAuth: true,
        body: { decision, rejectionReason },
      });
      showToast(
        decision === 'Approved'
          ? 'Submission approved and verified BDT credited to worker wallet.'
          : 'Submission marked rejected.',
        decision === 'Approved' ? 'success' : 'info'
      );
      await Promise.all([refreshState(), loadBusiness()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Review failed.', 'error');
    }
  };

  if (loading) {
    return <div className="h-64 rounded-2xl bg-white dark:bg-slate-900 animate-pulse" />;
  }

  if (!business) {
    return (
      <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <Building2 className="w-6 h-6 text-[#2563EB]" />
          <div>
            <h1 className="text-xl font-bold">Register Your Business on EARNIFY</h1>
            <p className="text-xs text-[#64748B]">
              Publish funded digital task campaigns, hire verified Bangladeshi creators, and manage invoices.
            </p>
          </div>
        </div>

        <form onSubmit={handleRegisterBusiness} className="space-y-3.5">
          <input
            type="text"
            required
            value={bizName}
            onChange={(e) => setBizName(e.target.value)}
            placeholder="Registered Business or Brand Name"
            className="w-full px-3 py-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="Industry"
              className="px-3 py-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
            />
            <input
              type="text"
              required
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="District (e.g. Dhaka)"
              className="px-3 py-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
            />
          </div>
          <input
            type="text"
            value={tradeLicense}
            onChange={(e) => setTradeLicense(e.target.value)}
            placeholder="Trade License / BIN / Registration Ref (Recommended)"
            className="w-full px-3 py-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm font-mono-num"
          />
          <textarea
            rows={3}
            required
            value={bizDesc}
            onChange={(e) => setBizDesc(e.target.value)}
            placeholder="Tell creators and freelancers about your organization..."
            className="w-full p-3 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
          />
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold"
          >
            {busy ? 'Creating...' : 'Create Business Profile'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#64748B]">
            {business.industry} · {business.district} · Verification: {business.verificationStatus}
          </p>
          <h1 className="text-xl font-bold mt-0.5">{business.businessName} — Business Hub</h1>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono-num">
          <span className="text-[#64748B]">
            Plan: {business.subscriptionPlan} · {myTasks.length} Campaigns
          </span>
          <span className="font-bold text-[#7C3AED]">
            Escrow: {formatBDT(business.escrowBalanceMinor || 0, language)}
          </span>
        </div>
      </section>

      {/* Deposit Business Campaign Escrow */}
      <form
        onSubmit={handleDepositEscrow}
        className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold flex items-center gap-2">
            <PlusCircle className="w-4 h-4 text-[#7C3AED]" />
            <span>Fund Business Campaign Escrow</span>
          </h2>
          <span className="text-xs font-mono-num font-bold text-[#7C3AED]">
            Available Escrow: {formatBDT(business.escrowBalanceMinor || 0, language)}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select
            value={escrowChannel}
            onChange={(e) => setEscrowChannel(e.target.value as typeof escrowChannel)}
            className="px-3 py-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-xs font-semibold"
          >
            <option value="bKash Merchant">bKash Merchant</option>
            <option value="Nagad Commercial">Nagad Commercial</option>
            <option value="Bank Escrow">Bank Escrow</option>
          </select>
          <input
            type="text"
            required
            value={escrowRef}
            onChange={(e) => setEscrowRef(e.target.value)}
            placeholder="Payment Reference / TxID"
            className="px-3 py-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm font-mono-num"
          />
          <input
            type="number"
            min={100}
            required
            value={escrowAmountBDT}
            onChange={(e) => setEscrowAmountBDT(e.target.value)}
            placeholder="Amount (BDT)"
            className="px-3 py-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm font-mono-num"
          />
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold"
          >
            {busy ? 'Funding...' : 'Deposit Escrow'}
          </button>
        </div>
      </form>

      {/* Publish Task Campaign */}
      <form
        onSubmit={handleCreateCampaign}
        className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4"
      >
        <h2 className="text-base font-bold flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#2563EB]" />
          <span>Publish Funded Task Campaign</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Campaign / Task Title"
            className="px-3 py-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as TaskCategory)}
            className="px-3 py-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
          >
            <option value="Graphic Design">Graphic Design</option>
            <option value="Video Editing">Video Editing</option>
            <option value="Writing">Writing</option>
            <option value="Translation">Translation</option>
            <option value="Data Entry">Data Entry</option>
            <option value="Product Listing">Product Listing</option>
            <option value="Website Testing">Website Testing</option>
            <option value="Digital Marketing">Digital Marketing</option>
            <option value="Content Preparation">Content Preparation</option>
            <option value="Other Approved Digital Services">Other Approved Digital Services</option>
          </select>
        </div>

        <textarea
          rows={3}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Detailed task deliverables and quality criteria..."
          className="w-full p-3 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
        />

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] text-[#64748B] mb-1">Workers Needed</label>
            <input
              type="number"
              min={1}
              max={500}
              required
              value={workersCount}
              onChange={(e) => setWorkersCount(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm font-mono-num"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#64748B] mb-1">Pay Per Worker (BDT)</label>
            <input
              type="number"
              min={20}
              required
              value={paymentPerWorkerBDT}
              onChange={(e) => setPaymentPerWorkerBDT(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm font-mono-num"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#64748B] mb-1">Required Skills</label>
            <input
              type="text"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#64748B] mb-1">Deadline</label>
            <input
              type="date"
              required
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm font-mono-num"
            />
          </div>
        </div>

        <input
          type="text"
          required
          value={requirements}
          onChange={(e) => setRequirements(e.target.value)}
          placeholder="Submission proof required (e.g. Figma link + PNG export)"
          className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
        />

        <div className="p-4 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5 font-mono-num">
            <p>Worker Escrow: {formatBDT(totalWorkerBudgetMinor, language)}</p>
            <p className="text-[#64748B]">
              10% Marketplace Service Fee: {formatBDT(serviceFeeMinor, language)}
            </p>
            <p className="font-bold text-[#172033] dark:text-white">
              Total Required Escrow: {formatBDT(totalRequiredMinor, language)}
            </p>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-semibold"
          >
            {busy ? 'Publishing...' : 'Publish Campaign'}
          </button>
        </div>
      </form>

      {/* Review Applications & Submissions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold">
            Incoming Applications (<span className="font-mono-num">{applications.length}</span>)
          </h2>
          {applications.length === 0 ? (
            <p className="text-xs text-[#64748B]">No worker applications yet.</p>
          ) : (
            <div className="divide-y divide-[#E7ECF3] dark:divide-slate-800">
              {applications.map((app) => (
                <div key={app.id} className="py-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">
                      {app.applicantName} (@{app.applicantUsername})
                    </span>
                    <span className="text-[11px] font-mono-num text-[#64748B]">{app.status}</span>
                  </div>
                  <p className="text-xs text-[#64748B]">{app.taskTitle}</p>
                  <p className="text-xs">{app.coverNote}</p>
                  {app.status === 'Applied' && (
                    <button
                      type="button"
                      onClick={() => handleAssignApplicant(app)}
                      className="px-3 py-1 rounded-lg bg-[#2563EB] text-white text-xs font-semibold"
                    >
                      Assign Worker
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold">
            Submitted Work Review (<span className="font-mono-num">{submissions.length}</span>)
          </h2>
          {submissions.length === 0 ? (
            <p className="text-xs text-[#64748B]">No task submissions pending review.</p>
          ) : (
            <div className="divide-y divide-[#E7ECF3] dark:divide-slate-800">
              {submissions.map((sub) => (
                <div key={sub.id} className="py-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">
                      {sub.workerName} · {sub.taskTitle}
                    </span>
                    <span className="text-xs font-mono-num font-semibold text-[#16A34A]">
                      {formatBDT(sub.paymentMinor, language)}
                    </span>
                  </div>
                  <p className="text-xs">{sub.evidenceText}</p>
                  {sub.evidenceUrl && (
                    <a
                      href={sub.evidenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[#2563EB] hover:underline block truncate"
                    >
                      {sub.evidenceUrl}
                    </a>
                  )}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-[#64748B]">Status: {sub.status}</span>
                    {sub.status === 'Submitted' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleReviewSubmission(sub, 'Approved')}
                          className="px-3 py-1 rounded-lg bg-[#16A34A] text-white text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve & Credit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleReviewSubmission(
                              sub,
                              'Rejected',
                              'Deliverable did not match campaign requirements.'
                            )
                          }
                          className="px-3 py-1 rounded-lg bg-[#DC2626]/10 text-[#DC2626] text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
