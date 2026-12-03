import React, { useState } from 'react';
import { Download, AlertTriangle } from 'lucide-react';
import { requestAccountDeactivation, requestAccountDeletion } from '../firebase/auth';
import { useEarnify } from '../context/EarnifyContext';

export const SettingsPage: React.FC = () => {
  const {
    user,
    userDoc,
    userProfile,
    wallet,
    language,
    setLanguage,
    theme,
    toggleTheme,
    openAuthModal,
    refreshState,
    showToast,
  } = useEarnify();
  const [deletionReason, setDeletionReason] = useState('');
  const [notifTasks, setNotifTasks] = useState(true);
  const [notifPayments, setNotifPayments] = useState(true);
  const [busyAction, setBusyAction] = useState(false);

  const handleExportData = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      platform: 'EARNIFY',
      user: userDoc,
      profile: userProfile,
      wallet,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `earnify_data_export_${userDoc?.username || 'user'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Personal data exported as JSON.', 'success');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <h1 className="text-xl font-bold">Account & Preferences</h1>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 space-y-2">
            <p className="text-xs font-semibold">Interface Language</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  language === 'en' ? 'bg-[#2563EB] text-white' : 'bg-white dark:bg-slate-900'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('bn')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  language === 'bn' ? 'bg-[#2563EB] text-white' : 'bg-white dark:bg-slate-900'
                }`}
              >
                বাংলা (Bengali)
              </button>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 space-y-2">
            <p className="text-xs font-semibold">Appearance Mode</p>
            <button
              type="button"
              onClick={toggleTheme}
              className="px-3.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-700 text-xs font-semibold"
            >
              Current: {theme === 'light' ? 'Premium Light (Default)' : 'Dark Mode'}
            </button>
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-[#E7ECF3] dark:border-slate-800">
          <h2 className="text-sm font-bold">Notification Preferences</h2>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={notifTasks}
              onChange={(e) => setNotifTasks(e.target.checked)}
            />
            <span>Task assignments, review feedback, and dispute alerts</span>
          </label>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={notifPayments}
              onChange={(e) => setNotifPayments(e.target.checked)}
            />
            <span>Wallet credits and bKash / Nagad / Bank withdrawal updates</span>
          </label>
        </div>

        <div className="pt-2 border-t border-[#E7ECF3] dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold">Data Export Workflow</h2>
            <p className="text-xs text-[#64748B]">
              Download a JSON archive of your EARNIFY profile and wallet records.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportData}
            className="px-4 py-2 rounded-xl border border-[#E7ECF3] dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Account Deactivation & Deletion */}
      <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-[#DC2626]">
          <AlertTriangle className="w-4 h-4" />
          <h2 className="text-sm font-bold">Account Deactivation & Deletion</h2>
        </div>
        <p className="text-xs text-[#64748B]">
          Current status: <span className="font-semibold font-mono-num">{userDoc?.accountStatus || 'active'}</span>. Deactivating hides your public activity while preserving required financial audit records.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busyAction}
            onClick={async () => {
              if (!user) return openAuthModal('login');
              setBusyAction(true);
              try {
                await requestAccountDeactivation(user.uid);
                await refreshState();
                showToast('Account marked as deactivated.', 'info');
              } catch (err) {
                showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
              } finally {
                setBusyAction(false);
              }
            }}
            className="px-4 py-2 rounded-xl border border-[#F59E0B] text-[#F59E0B] text-xs font-semibold disabled:opacity-60"
          >
            Deactivate Account
          </button>
        </div>

        <div className="pt-3 border-t border-[#E7ECF3] dark:border-slate-800 space-y-2">
          <input
            type="text"
            value={deletionReason}
            onChange={(e) => setDeletionReason(e.target.value)}
            placeholder="Optional reason for permanent account deletion request..."
            className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-xs"
          />
          <button
            type="button"
            disabled={busyAction}
            onClick={async () => {
              if (!user) return openAuthModal('login');
              setBusyAction(true);
              try {
                await requestAccountDeletion(user.uid, deletionReason);
                await refreshState();
                setDeletionReason('');
                showToast('Permanent account deletion ticket submitted.', 'info');
              } catch (err) {
                showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
              } finally {
                setBusyAction(false);
              }
            }}
            className="px-4 py-2 rounded-xl bg-[#DC2626] text-white text-xs font-semibold disabled:opacity-60"
          >
            Request Account Deletion
          </button>
        </div>
      </div>
    </div>
  );
};
