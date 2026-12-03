import React, { useEffect, useState } from 'react';
import { Search, Briefcase, Users, Newspaper, Building2 } from 'lucide-react';
import { useEarnify } from '../context/EarnifyContext';
import { apiRequest } from '../services/api';
import { formatBDT, formatRelativeTime } from '../utils/format';
import { VerifiedBadge } from '../components/VerifiedBadge';
import type { CommunityItem, PostItem, TaskItem, UserProfilePublic } from '../types';

export const ExplorePage: React.FC = () => {
  const { searchQuery, setSearchQuery, navigate, language } = useEarnify();
  const [debounced, setDebounced] = useState(searchQuery);
  const [tab, setTab] = useState<'all' | 'tasks' | 'posts' | 'creators' | 'communities'>('all');
  const [sortOrder, setSortOrder] = useState<'recent' | 'popular'>('recent');
  const [loading, setLoading] = useState(true);

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [creators, setCreators] = useState<UserProfilePublic[]>([]);
  const [communities, setCommunities] = useState<CommunityItem[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(searchQuery.trim().toLowerCase()), 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    let active = true;
    async function loadExplore() {
      setLoading(true);
      try {
        const pub = await apiRequest('/api/public/feed');
        if (!active) return;
        setTasks(pub.tasks || []);
        setPosts(pub.posts || []);
        setCreators(pub.creators || []);
        setCommunities(pub.communities || []);
      } catch {
        // ignore
      } finally {
        if (active) setLoading(false);
      }
    }
    loadExplore();
    return () => {
      active = false;
    };
  }, []);

  const matches = (text: string) => !debounced || text.toLowerCase().includes(debounced);

  const filteredTasks = tasks
    .filter(
      (item) =>
        matches(item.title) ||
        matches(item.category) ||
        matches(item.businessName) ||
        matches(item.requiredSkills.join(' '))
    )
    .sort((a, b) =>
      sortOrder === 'popular' ? b.paymentPerTaskMinor - a.paymentPerTaskMinor : 0
    );

  const filteredPosts = posts
    .filter(
      (item) =>
        !item.isHidden &&
        (matches(item.content) ||
          matches(item.authorName) ||
          matches(item.hashtags.join(' ')))
    )
    .sort((a, b) => (sortOrder === 'popular' ? b.totalReactions - a.totalReactions : 0));

  const filteredCreators = creators
    .filter(
      (c) =>
        matches(c.fullName) ||
        matches(c.username) ||
        matches(c.skills.join(' ')) ||
        matches(c.district)
    )
    .sort((a, b) => (sortOrder === 'popular' ? b.followersCount - a.followersCount : 0));

  const filteredCommunities = communities.filter(
    (cm) => matches(cm.name) || matches(cm.category) || matches(cm.description)
  );

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold">Explore EARNIFY</h1>
            <p className="text-xs text-[#64748B]">
              Discover public creators, hashtags, verified tasks, businesses, and communities
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'recent' | 'popular')}
              className="px-3 py-1.5 rounded-xl border border-[#E7ECF3] dark:border-slate-700 bg-[#F5F7FB] dark:bg-slate-800 text-xs font-medium"
            >
              <option value="recent">Most Recent</option>
              <option value="popular">Top Reward / Popular</option>
            </select>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by keyword, #hashtag, @username, skill, or district..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 w-fit max-w-full overflow-x-auto">
          {(['all', 'tasks', 'posts', 'creators', 'communities'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize whitespace-nowrap transition-colors ${
                tab === k
                  ? 'bg-white dark:bg-slate-900 text-[#172033] dark:text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#172033] dark:hover:text-white'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-white dark:bg-slate-900 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {(tab === 'all' || tab === 'tasks') && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#2563EB]" />
                  <span>
                    Open Tasks (<span className="font-mono-num">{filteredTasks.length}</span>)
                  </span>
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('tasks')}
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Open Marketplace
                </button>
              </div>
              {filteredTasks.length === 0 ? (
                <p className="text-xs text-[#64748B] bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-xl p-5">
                  No matching tasks found.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredTasks.slice(0, tab === 'all' ? 4 : 20).map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => navigate('task-details', task.id)}
                      className="text-left bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5 hover:border-[#2563EB]/50 transition-colors space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs text-[#64748B]">
                        <span>{task.category} · {task.businessName}</span>
                        <span className="font-mono-num font-bold text-[#16A34A]">
                          {formatBDT(task.paymentPerTaskMinor, language)}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold">{task.title}</h3>
                      <p className="text-xs text-[#64748B] line-clamp-2">{task.description}</p>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {(tab === 'all' || tab === 'creators') && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Users className="w-4 h-4 text-[#7C3AED]" />
                <span>
                  Creators & Professionals (<span className="font-mono-num">{filteredCreators.length}</span>)
                </span>
              </h2>
              {filteredCreators.length === 0 ? (
                <p className="text-xs text-[#64748B] bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-xl p-5">
                  No matching public creator profiles found yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredCreators.slice(0, tab === 'all' ? 6 : 20).map((creator) => (
                    <div
                      key={creator.uid}
                      className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-4 flex items-center gap-3"
                    >
                      <img
                        src={creator.photoURL || '/assets/aistudio/images__1__eafe3a32.jpeg'}
                        alt={creator.fullName}
                        className="w-11 h-11 rounded-full object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold flex items-center gap-1 min-w-0">
                          <span className="truncate">{creator.fullName}</span>
                          {creator.isVerifiedBadge && <VerifiedBadge size="sm" />}
                        </p>
                        <p className="text-xs text-[#64748B] truncate">
                          @{creator.username} · {creator.district}
                        </p>
                        <p className="text-[11px] text-[#64748B] font-mono-num mt-0.5">
                          {creator.followersCount} followers · {creator.postsCount} posts
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {(tab === 'all' || tab === 'posts') && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <Newspaper className="w-4 h-4 text-[#06B6D4]" />
                  <span>
                    Public Posts (<span className="font-mono-num">{filteredPosts.length}</span>)
                  </span>
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('feed')}
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Open Social Feed
                </button>
              </div>
              {filteredPosts.length === 0 ? (
                <p className="text-xs text-[#64748B] bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-xl p-5">
                  No matching public posts found.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredPosts.slice(0, tab === 'all' ? 4 : 20).map((post) => (
                    <div
                      key={post.id}
                      className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs text-[#64748B]">
                        <span className="font-semibold text-[#172033] dark:text-slate-200">
                          {post.authorName} (@{post.authorUsername})
                        </span>
                        <span className="font-mono-num">
                          {formatRelativeTime(post.createdAt, language)}
                        </span>
                      </div>
                      <p className="text-sm line-clamp-3">{post.content}</p>
                      <div className="text-xs text-[#64748B] font-mono-num">
                        {post.totalReactions} reactions · {post.commentsCount} comments
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {(tab === 'all' || tab === 'communities') && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#16A34A]" />
                  <span>
                    Communities (<span className="font-mono-num">{filteredCommunities.length}</span>)
                  </span>
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('communities')}
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Browse Communities
                </button>
              </div>
              {filteredCommunities.length === 0 ? (
                <p className="text-xs text-[#64748B] bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-xl p-5">
                  No matching communities found.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {filteredCommunities.map((cm) => (
                    <div
                      key={cm.id}
                      className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-4 space-y-1.5"
                    >
                      <p className="text-xs text-[#64748B]">
                        {cm.category} · {cm.privacy}
                      </p>
                      <h3 className="text-sm font-bold">{cm.name}</h3>
                      <p className="text-xs text-[#64748B] line-clamp-2">{cm.description}</p>
                      <p className="text-[11px] font-mono-num text-[#2563EB]">
                        {cm.membersCount} members
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
};
