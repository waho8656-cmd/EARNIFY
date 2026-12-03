import React, { useEffect, useState } from 'react';
import { Users, Plus, Lock, Globe, LogOut, UserCheck, Flag } from 'lucide-react';
import { useEarnify } from '../context/EarnifyContext';
import { apiRequest } from '../services/api';
import { MediaBox } from '../components/MediaBox';
import type { CommunityItem } from '../types';

export const CommunitiesPage: React.FC = () => {
  const { user, openAuthModal, showToast } = useEarnify();
  const [communities, setCommunities] = useState<CommunityItem[]>([]);
  const [joinedIds, setJoinedIds] = useState<Set<string>>(new Set());
  const [creating, setCreating] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Creators & Freelancers');
  const [privacy, setPrivacy] = useState<'public' | 'private'>('public');
  const [description, setDescription] = useState('');
  const [rulesText, setRulesText] = useState('Respect every member\nNo spam or artificial engagement schemes\nShare original work');

  const loadCommunities = async () => {
    try {
      const pub = await apiRequest('/api/public/feed');
      setCommunities(pub.communities || []);
      if (user) {
        const me = await apiRequest('/api/me/state', { requireAuth: true });
        setJoinedIds(new Set(me.joinedCommunityIds || []));
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadCommunities();
  }, [user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return openAuthModal('login');
    try {
      await apiRequest('/api/communities', {
        method: 'POST',
        requireAuth: true,
        body: {
          name,
          category,
          privacy,
          description,
          rules: rulesText.split('\n').filter(Boolean),
        },
      });
      setCreating(false);
      setName('');
      setDescription('');
      showToast('Community created.', 'success');
      loadCommunities();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to create community.', 'error');
    }
  };

  const toggleJoin = async (cm: CommunityItem) => {
    if (!user) return openAuthModal('login');
    try {
      const res = await apiRequest(`/api/communities/${cm.id}/toggle`, {
        method: 'POST',
        requireAuth: true,
      });
      showToast(res.joined ? `Joined ${cm.name}` : `Left ${cm.name}`, res.joined ? 'success' : 'info');
      loadCommunities();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-7 p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold">EARNIFY Communities</h1>
            <p className="text-sm text-[#64748B]">
              Join district hubs, creator guilds, and skill-focused communities across Bangladesh.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => (user ? setCreating(!creating) : openAuthModal('login'))}
              className="px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>{creating ? 'Close Form' : 'Create Community'}</span>
            </button>
          </div>
        </div>
        <div className="md:col-span-5 min-h-[160px]">
          <MediaBox
            src="/src/assets/images/community_dhaka_hub_1796290127077.jpg"
            alt="EARNIFY Community Hub"
            className="w-full h-full object-cover"
            aspectClass="aspect-video md:aspect-auto md:h-full"
          />
        </div>
      </div>

      {creating && (
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold">Launch a New Community</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Community Name (e.g. Dhaka UI Designers)"
              className="px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
            >
              <option value="Creators & Freelancers">Creators & Freelancers</option>
              <option value="Graphic Design">Graphic Design</option>
              <option value="Video & Photography">Video & Photography</option>
              <option value="Business & Startups">Business & Startups</option>
              <option value="Regional Hub">Regional Hub</option>
            </select>
            <select
              value={privacy}
              onChange={(e) => setPrivacy(e.target.value as 'public' | 'private')}
              className="px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
            >
              <option value="public">Public Community</option>
              <option value="private">Private Community</option>
            </select>
          </div>
          <textarea
            rows={2}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the community mission..."
            className="w-full p-3 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
          />
          <textarea
            rows={3}
            value={rulesText}
            onChange={(e) => setRulesText(e.target.value)}
            placeholder="Community rules (one per line)"
            className="w-full p-3 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-xs"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold"
          >
            Publish Community
          </button>
        </form>
      )}

      {communities.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-10 text-center space-y-2">
          <Users className="w-8 h-8 text-[#64748B] mx-auto" />
          <p className="text-sm font-semibold">No communities created yet</p>
          <p className="text-xs text-[#64748B]">Create the first skill or creator community above.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {communities.map((cm) => {
            const joined = joinedIds.has(cm.id);
            return (
              <div
                key={cm.id}
                className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#64748B]">
                    <span>{cm.category}</span>
                    <span className="inline-flex items-center gap-1">
                      {cm.privacy === 'private' ? (
                        <Lock className="w-3 h-3" />
                      ) : (
                        <Globe className="w-3 h-3" />
                      )}
                      {cm.privacy}
                    </span>
                  </div>
                  <h3 className="text-base font-bold">{cm.name}</h3>
                  <p className="text-xs text-[#64748B] line-clamp-2">{cm.description}</p>
                  {cm.rules?.length > 0 && (
                    <ul className="text-[11px] text-[#64748B] list-disc pl-4 space-y-0.5 pt-1">
                      {cm.rules.slice(0, 3).map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#E7ECF3] dark:border-slate-800">
                  <span className="text-xs font-mono-num text-[#64748B]">
                    {cm.membersCount} members
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        if (!user) return openAuthModal('login');
                        await apiRequest('/api/reports', {
                          method: 'POST',
                          requireAuth: true,
                          body: {
                            targetType: 'community',
                            targetId: cm.id,
                            reason: 'Community review requested',
                          },
                        });
                        showToast('Community reported for moderation.', 'info');
                      }}
                      className="p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626]"
                      title="Report community"
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleJoin(cm)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
                        joined
                          ? 'bg-[#F5F7FB] dark:bg-slate-800 text-[#172033] dark:text-slate-200'
                          : 'bg-[#2563EB] text-white'
                      }`}
                    >
                      {joined ? (
                        <>
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Leave</span>
                        </>
                      ) : (
                        <>
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Join</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
