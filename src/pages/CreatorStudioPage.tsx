import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Sparkles, Video } from 'lucide-react';
import { useEarnify } from '../context/EarnifyContext';
import { apiRequest } from '../services/api';
import { formatBDT } from '../utils/format';
import { AnalyticsChart } from '../components/AnalyticsChart';
import { MediaBox } from '../components/MediaBox';
import type { CreatorProfile, PostItem } from '../types';

export const CreatorStudioPage: React.FC = () => {
  const { user, userDoc, userProfile, wallet, language, showToast, refreshState } = useEarnify();
  const [creatorProfile, setCreatorProfile] = useState<CreatorProfile | null>(null);
  const [myPosts, setMyPosts] = useState<PostItem[]>([]);
  const [niche, setNiche] = useState('Tech & Design Education');
  const [sampleWorkNote, setSampleWorkNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadCreator = async () => {
    if (!user) return;
    try {
      const data = await apiRequest('/api/me/state', { requireAuth: true });
      if (data.creatorProfile) {
        setCreatorProfile(data.creatorProfile);
        if (data.creatorProfile.niche) setNiche(data.creatorProfile.niche);
      }
      setMyPosts(data.myPosts || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadCreator();
  }, [user]);

  const totalEngagement = myPosts.reduce(
    (sum, p) => sum + (p.totalReactions || 0) + (p.commentsCount || 0),
    0
  );
  const videoCount = myPosts.filter((p) => p.type === 'video').length;

  const isEligibleToApply = Boolean(userDoc?.isAdult18Plus) && myPosts.length >= 1;

  const handleApplyMonetization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userDoc) return;
    if (myPosts.length < 1) {
      showToast('Publish at least 1 original post in Social Feed before applying.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/api/creator/apply', {
        method: 'POST',
        requireAuth: true,
        body: { niche, sampleWorkNote },
      });
      showToast('Creator monetization application submitted for Admin review.', 'success');
      await Promise.all([refreshState(), loadCreator()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Submission failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const labels = myPosts.slice(0, 6).map((_, i) => `Post ${i + 1}`);
  const chartData = myPosts
    .slice(0, 6)
    .map((p) => (p.totalReactions || 0) + (p.commentsCount || 0));

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-7 p-6 flex flex-col justify-between space-y-3">
          <div>
            <p className="text-xs text-[#64748B]">
              Monetization Status: {creatorProfile?.monetizationStatus || 'Not Applied'}
            </p>
            <h1 className="text-xl font-bold mt-1">EARNIFY Creator Studio</h1>
            <p className="text-sm text-[#64748B] mt-1">
              Manage original posts, track genuine audience engagement, and partner on verified commercial brand campaigns.
            </p>
          </div>
          <div className="text-xs text-[#64748B]">
            Creator payouts are calculated strictly from verified brand sponsorships and approved commercial revenue shares—never automated clicks or views.
          </div>
        </div>
        <div className="md:col-span-5 min-h-[160px]">
          <MediaBox
            src="/src/assets/images/creator_studio_desk_1796290127881.jpg"
            alt="Creator filming studio content"
            className="w-full h-full object-cover"
            aspectClass="aspect-video md:aspect-auto md:h-full"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-[#64748B]">Total Followers</p>
          <p className="text-2xl font-bold font-mono-num mt-1">
            {userProfile?.followersCount || 0}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-[#64748B]">Published Posts</p>
          <p className="text-2xl font-bold font-mono-num mt-1">{myPosts.length}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-[#64748B]">Real Engagement / Videos</p>
          <p className="text-2xl font-bold font-mono-num mt-1">
            {totalEngagement} / {videoCount}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-[#64748B]">Approved Creator Revenue</p>
          <p className="text-2xl font-bold font-mono-num text-[#16A34A] mt-1">
            {formatBDT(wallet?.creatorEarningsMinor || 0, language)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold">Content Engagement Overview</h2>
          {myPosts.length === 0 ? (
            <div className="h-52 flex flex-col items-center justify-center text-center text-xs text-[#64748B] border border-dashed border-[#E7ECF3] dark:border-slate-800 rounded-xl">
              <Video className="w-6 h-6 mb-2" />
              <span>Publish posts in Social Feed to view real engagement analytics here.</span>
            </div>
          ) : (
            <AnalyticsChart
              type="bar"
              labels={labels}
              datasets={[
                { label: 'Reactions & Comments', data: chartData, color: '#2563EB' },
              ]}
            />
          )}
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold">Creator Monetization Eligibility</h2>
          <ul className="space-y-2 text-xs">
            <li className="flex items-center gap-2">
              {userDoc?.isAdult18Plus ? (
                <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
              ) : (
                <Clock className="w-4 h-4 text-[#F59E0B]" />
              )}
              <span>
                Account holder aged <span className="font-mono-num">18+</span>
              </span>
            </li>
            <li className="flex items-center gap-2">
              {myPosts.length >= 1 ? (
                <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
              ) : (
                <Clock className="w-4 h-4 text-[#F59E0B]" />
              )}
              <span>
                At least <span className="font-mono-num">1</span> original post (
                <span className="font-mono-num">{myPosts.length}</span> published)
              </span>
            </li>
          </ul>

          {creatorProfile?.monetizationStatus === 'Approved' ? (
            <div className="p-4 rounded-xl bg-[#16A34A]/10 text-[#16A34A] text-xs font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span>Approved Creator! Eligible for sponsored business campaigns.</span>
            </div>
          ) : creatorProfile?.monetizationStatus === 'Pending Review' ? (
            <div className="p-4 rounded-xl bg-[#F59E0B]/10 text-[#F59E0B] text-xs font-semibold">
              Your monetization application is under Admin review.
            </div>
          ) : (
            <form onSubmit={handleApplyMonetization} className="space-y-3 pt-2">
              <input
                type="text"
                required
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                placeholder="Primary content niche"
                className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-xs"
              />
              <textarea
                rows={2}
                required
                value={sampleWorkNote}
                onChange={(e) => setSampleWorkNote(e.target.value)}
                placeholder="Describe your original content focus for brands..."
                className="w-full p-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-xs"
              />
              <button
                type="submit"
                disabled={!isEligibleToApply || submitting}
                className="w-full py-2.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] disabled:opacity-50 text-white text-xs font-semibold"
              >
                {submitting ? 'Submitting...' : 'Apply for Creator Monetization'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
