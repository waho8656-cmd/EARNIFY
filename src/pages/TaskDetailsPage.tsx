import React, { useEffect, useState } from 'react';
import { ArrowLeft, AlertTriangle, CheckCircle2, FileUp } from 'lucide-react';
import { uploadEarnifyMedia } from '../firebase/storage';
import { useEarnify } from '../context/EarnifyContext';
import { apiRequest } from '../services/api';
import { formatBDT, isSafeHttpUrl } from '../utils/format';
import type { TaskApplication, TaskItem, TaskSubmission } from '../types';

export const TaskDetailsPage: React.FC = () => {
  const { user, userDoc, selectedTaskId, navigate, openAuthModal, showToast, language } = useEarnify();
  const [task, setTask] = useState<TaskItem | null>(null);
  const [myApplication, setMyApplication] = useState<TaskApplication | null>(null);
  const [mySubmission, setMySubmission] = useState<TaskSubmission | null>(null);
  const [loading, setLoading] = useState(true);

  const [coverNote, setCoverNote] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [evidenceText, setEvidenceText] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeDetails, setDisputeDetails] = useState('');
  const [showDispute, setShowDispute] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadDetails = async () => {
    if (!selectedTaskId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const taskRes = await apiRequest(`/api/tasks/${selectedTaskId}`);
      setTask(taskRes.task || null);
      if (user) {
        const me = await apiRequest('/api/me/state', { requireAuth: true });
        const foundApp = (me.myApplications || []).find(
          (a: TaskApplication) => a.taskId === selectedTaskId
        );
        const foundSub = (me.mySubmissions || []).find(
          (s: TaskSubmission) => s.taskId === selectedTaskId
        );
        setMyApplication(foundApp || null);
        setMySubmission(foundSub || null);
      }
    } catch {
      setTask(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [selectedTaskId, user]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userDoc || !task) return openAuthModal('login');
    if (portfolioUrl && !isSafeHttpUrl(portfolioUrl)) {
      showToast('Portfolio URL must start with http:// or https://.', 'error');
      return;
    }
    setBusy(true);
    try {
      await apiRequest(`/api/tasks/${task.id}/apply`, {
        method: 'POST',
        requireAuth: true,
        body: { coverNote, portfolioUrl },
      });
      showToast('Application submitted.', 'success');
      loadDetails();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Application failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userDoc || !task) return openAuthModal('login');
    if (evidenceUrl && !isSafeHttpUrl(evidenceUrl)) {
      showToast('Evidence link must start with https:// or http://.', 'error');
      return;
    }
    setBusy(true);
    try {
      let finalUrl = evidenceUrl.trim();
      if (evidenceFile) {
        try {
          finalUrl = await uploadEarnifyMedia(evidenceFile, 'tasks', user.uid);
        } catch {
          // Fallback if storage rules not published
        }
      }
      await apiRequest(`/api/tasks/${task.id}/submit`, {
        method: 'POST',
        requireAuth: true,
        body: { evidenceText, evidenceUrl: finalUrl },
      });
      showToast('Work evidence submitted for business review.', 'success');
      loadDetails();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Submission failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRaiseDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !task || !mySubmission) return;
    setBusy(true);
    try {
      await apiRequest(`/api/tasks/${task.id}/dispute`, {
        method: 'POST',
        requireAuth: true,
        body: {
          submissionId: mySubmission.id,
          reason: disputeReason,
          details: disputeDetails,
        },
      });
      setShowDispute(false);
      showToast('Dispute filed for Admin Task Review.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Dispute failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="h-64 rounded-2xl bg-white dark:bg-slate-900 animate-pulse" />;
  }

  if (!task) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-8 text-center space-y-3">
        <p className="text-sm font-semibold">Task not found</p>
        <button
          type="button"
          onClick={() => navigate('tasks')}
          className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold"
        >
          Back to Tasks
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <button
        type="button"
        onClick={() => navigate('tasks')}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#2563EB]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Task Marketplace</span>
      </button>

      <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs text-[#64748B]">
              {task.category} · {task.businessName} · Status: {task.status}
            </p>
            <h1 className="text-2xl font-bold">{task.title}</h1>
          </div>
          <div className="sm:text-right shrink-0">
            <p className="text-xs text-[#64748B]">Verified Reward</p>
            <p className="text-2xl font-bold font-mono-num text-[#16A34A]">
              {formatBDT(task.paymentPerTaskMinor, language)}
            </p>
            <p className="text-[11px] font-mono-num text-[#64748B]">
              {task.availableSlots} of {task.totalSlots} slots remaining
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-[#E7ECF3] dark:border-slate-800">
          <div className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
              Task Description
            </h2>
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{task.description}</p>
            <p className="text-xs text-[#64748B] pt-1">
              Required Skills: {task.requiredSkills.join(', ')}
            </p>
          </div>
          <div className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
              Submission Requirements & Rules
            </h2>
            <p className="text-sm leading-relaxed">{task.submissionRequirements}</p>
            <p className="text-xs text-[#64748B] font-mono-num">Deadline: {task.deadline}</p>
            {task.rules && <p className="text-xs text-[#64748B]">{task.rules}</p>}
          </div>
        </div>
      </section>

      {!myApplication ? (
        <form
          onSubmit={handleApply}
          className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold">Apply for This Task</h2>
          <textarea
            rows={3}
            required
            value={coverNote}
            onChange={(e) => setCoverNote(e.target.value)}
            placeholder="Briefly explain your relevant experience and how you will deliver..."
            className="w-full p-3 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
          />
          <input
            type="url"
            value={portfolioUrl}
            onChange={(e) => setPortfolioUrl(e.target.value)}
            placeholder="Portfolio or sample work URL (optional, https://...)"
            className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
          />
          <button
            type="submit"
            disabled={busy || task.availableSlots <= 0}
            className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-semibold disabled:opacity-50"
          >
            {busy ? 'Submitting...' : 'Submit Application'}
          </button>
        </form>
      ) : (
        <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Assignment Status: {myApplication.status}</h2>
            <span className="text-xs text-[#16A34A] inline-flex items-center gap-1 font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              Applied
            </span>
          </div>

          {mySubmission ? (
            <div className="p-4 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">
                  Submission Status: {mySubmission.status}
                </span>
                <span className="text-[11px] font-mono-num text-[#64748B]">
                  Key: {mySubmission.idempotencyKey}
                </span>
              </div>
              <p className="text-sm">{mySubmission.evidenceText}</p>
              {mySubmission.rejectionReason && (
                <p className="text-xs text-[#DC2626]">
                  Rejection Reason: {mySubmission.rejectionReason}
                </p>
              )}
              {mySubmission.status === 'Rejected' && (
                <button
                  type="button"
                  onClick={() => setShowDispute(true)}
                  className="mt-2 px-3 py-1.5 rounded-lg border border-[#F59E0B] text-[#F59E0B] text-xs font-semibold inline-flex items-center gap-1"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Raise Fair Dispute</span>
                </button>
              )}
            </div>
          ) : myApplication.status === 'Assigned' ? (
            <form onSubmit={handleSubmitEvidence} className="space-y-3">
              <h3 className="text-sm font-bold">Submit Completed Work Evidence</h3>
              <textarea
                rows={3}
                required
                value={evidenceText}
                onChange={(e) => setEvidenceText(e.target.value)}
                placeholder="Describe completed deliverables..."
                className="w-full p-3 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
              />
              <input
                type="url"
                value={evidenceUrl}
                onChange={(e) => setEvidenceUrl(e.target.value)}
                placeholder="Deliverable link (Google Drive / Figma / GitHub, https://...)"
                className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
              />
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E7ECF3] dark:border-slate-700 text-xs cursor-pointer">
                <FileUp className="w-4 h-4 text-[#2563EB]" />
                <span>{evidenceFile ? evidenceFile.name : 'Attach Proof Image/MP4 (Optional)'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,video/mp4"
                  className="hidden"
                  onChange={(e) => setEvidenceFile(e.target.files?.[0] || null)}
                />
              </label>
              <div>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2.5 rounded-xl bg-[#16A34A] text-white text-xs font-semibold"
                >
                  {busy ? 'Submitting...' : 'Submit Evidence for Payment'}
                </button>
              </div>
            </form>
          ) : (
            <p className="text-xs text-[#64748B]">
              Waiting for the business to assign your slot. Once assigned, you can submit work evidence here.
            </p>
          )}

          {showDispute && (
            <form onSubmit={handleRaiseDispute} className="pt-4 border-t border-[#E7ECF3] dark:border-slate-800 space-y-3">
              <h3 className="text-sm font-bold">File Task Dispute</h3>
              <input
                type="text"
                required
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                placeholder="Reason summary"
                className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-xs"
              />
              <textarea
                rows={3}
                required
                value={disputeDetails}
                onChange={(e) => setDisputeDetails(e.target.value)}
                placeholder="Provide clear evidence showing requirements were met..."
                className="w-full p-3 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-xs"
              />
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-[#F59E0B] text-white text-xs font-semibold"
              >
                Submit Dispute to Admin
              </button>
            </form>
          )}
        </section>
      )}
    </div>
  );
};
