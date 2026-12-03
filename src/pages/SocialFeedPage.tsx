import React, { useEffect, useState } from 'react';
import {
  Image as ImageIcon,
  Video,
  Link2,
  Send,
  Bookmark,
  Flag,
  MessageCircle,
  Share2,
  Trash2,
  Edit3,
  Plus,
  X,
  UserPlus,
  UserCheck,
  Heart,
} from 'lucide-react';
import { uploadEarnifyMedia } from '../firebase/storage';
import { useEarnify } from '../context/EarnifyContext';
import { apiRequest } from '../services/api';
import { formatRelativeTime, isSafeHttpUrl } from '../utils/format';
import { MediaBox } from '../components/MediaBox';
import { VerifiedBadge } from '../components/VerifiedBadge';
import type {
  CommentItem,
  PostItem,
  PostPrivacy,
  PostType,
  ReactionType,
  StoryItem,
} from '../types';

const REACTIONS: { key: ReactionType; label: string; emoji: string }[] = [
  { key: 'like', label: 'Like', emoji: '👍' },
  { key: 'love', label: 'Love', emoji: '❤️' },
  { key: 'haha', label: 'Haha', emoji: '😄' },
  { key: 'wow', label: 'Wow', emoji: '😮' },
  { key: 'sad', label: 'Sad', emoji: '😢' },
  { key: 'support', label: 'Support', emoji: '🤝' },
];

export const SocialFeedPage: React.FC = () => {
  const { user, userDoc, language, openAuthModal, showToast, refreshState } = useEarnify();

  const [stories, setStories] = useState<StoryItem[]>([]);
  const [activeStory, setActiveStory] = useState<StoryItem | null>(null);
  const [storyUploadOpen, setStoryUploadOpen] = useState(false);
  const [storyCaption, setStoryCaption] = useState('');
  const [storyFile, setStoryFile] = useState<File | null>(null);
  const [storyBusy, setStoryBusy] = useState(false);

  const [feedMode, setFeedMode] = useState<'explore' | 'following' | 'trending' | 'saved'>('explore');
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);

  const [myReactions, setMyReactions] = useState<Record<string, ReactionType>>({});
  const [savedPostIds, setSavedPostIds] = useState<Set<string>>(new Set());
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());

  const [composerType, setComposerType] = useState<PostType>('text');
  const [content, setContent] = useState('');
  const [privacy, setPrivacy] = useState<PostPrivacy>('public');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [publishing, setPublishing] = useState(false);

  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentsMap, setCommentsMap] = useState<Record<string, CommentItem[]>>({});
  const [commentDraft, setCommentDraft] = useState('');
  const [replyParentId, setReplyParentId] = useState<string | null>(null);

  const fetchFeed = async () => {
    setLoadingPosts(true);
    try {
      const pub = await apiRequest('/api/public/feed');
      setStories(pub.stories || []);
      let loaded: PostItem[] = pub.posts || [];
      if (feedMode === 'trending') {
        loaded = [...loaded].sort((a, b) => (b.totalReactions || 0) - (a.totalReactions || 0));
      }
      setPosts(loaded);

      if (user) {
        const me = await apiRequest('/api/me/state', { requireAuth: true });
        setFollowingIds(new Set(me.followingIds || []));
        setSavedPostIds(new Set(me.savedPostIds || []));
        setMyReactions(me.myReactions || {});
      }
    } catch {
      // ignore
    } finally {
      setLoadingPosts(false);
    }
  };

  useEffect(() => {
    fetchFeed();
  }, [user, feedMode]);

  const handleCreateStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userDoc) return openAuthModal('login');
    setStoryBusy(true);
    try {
      let mediaUrl = '/src/assets/images/community_dhaka_hub_1796290127077.jpg';
      let mediaType: 'image' | 'video' = 'image';
      if (storyFile) {
        mediaType = storyFile.type.startsWith('video') ? 'video' : 'image';
        try {
          mediaUrl = await uploadEarnifyMedia(storyFile, 'stories', user.uid, setUploadProgress);
        } catch {
          mediaUrl = URL.createObjectURL(storyFile);
        }
      }
      await apiRequest('/api/stories', {
        method: 'POST',
        requireAuth: true,
        body: { mediaUrl, mediaType, caption: storyCaption },
      });
      setStoryUploadOpen(false);
      setStoryCaption('');
      setStoryFile(null);
      setUploadProgress(null);
      showToast('24-hour story published.', 'success');
      fetchFeed();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Story upload failed.', 'error');
    } finally {
      setStoryBusy(false);
    }
  };

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userDoc) return openAuthModal('login');
    if (!content.trim() && mediaFiles.length === 0 && !linkUrl.trim()) {
      showToast('Write something or attach media before publishing.', 'error');
      return;
    }
    if (composerType === 'link' && !isSafeHttpUrl(linkUrl)) {
      showToast('Enter a valid http:// or https:// link URL.', 'error');
      return;
    }
    setPublishing(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of mediaFiles.slice(0, 4)) {
        try {
          const url = await uploadEarnifyMedia(file, 'posts', user.uid, setUploadProgress);
          uploadedUrls.push(url);
        } catch {
          // Skip storage failure cleanly if Firebase Storage rules not published
        }
      }

      const resolvedType: PostType =
        uploadedUrls.length > 1
          ? 'multi_image'
          : uploadedUrls.length === 1
            ? mediaFiles[0]?.type.startsWith('video')
              ? 'video'
              : 'image'
            : composerType === 'link' && linkUrl
              ? 'link'
              : 'text';

      const postRes = await apiRequest<{ monetizationRewardMinor?: number }>('/api/posts', {
        method: 'POST',
        requireAuth: true,
        body: {
          type: resolvedType,
          content,
          mediaUrls: uploadedUrls,
          linkUrl,
          linkTitle,
          privacy,
        },
      });

      setContent('');
      setMediaFiles([]);
      setLinkUrl('');
      setLinkTitle('');
      setUploadProgress(null);
      setComposerType('text');
      showToast(
        postRes.monetizationRewardMinor && postRes.monetizationRewardMinor > 0
          ? `Post published! +৳${(postRes.monetizationRewardMinor / 100).toFixed(2)} Monetization earned into Wallet.`
          : 'Post published to EARNIFY feed.',
        'success'
      );
      await Promise.all([refreshState(), fetchFeed()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to publish post.', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const handleReact = async (post: PostItem, type: ReactionType) => {
    if (!user) return openAuthModal('login');
    try {
      const res = await apiRequest(`/api/posts/${post.id}/react`, {
        method: 'POST',
        requireAuth: true,
        body: { type },
      });
      setPosts((prev) => prev.map((p) => (p.id === post.id ? res.post : p)));
      setMyReactions((prev) => {
        const next = { ...prev };
        if (res.activeReaction) next[post.id] = res.activeReaction;
        else delete next[post.id];
        return next;
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Reaction failed.', 'error');
    }
  };

  const toggleSavePost = async (postId: string) => {
    if (!user) return openAuthModal('login');
    try {
      const res = await apiRequest(`/api/posts/${postId}/save`, {
        method: 'POST',
        requireAuth: true,
      });
      setSavedPostIds((prev) => {
        const next = new Set(prev);
        if (res.saved) next.add(postId);
        else next.delete(postId);
        return next;
      });
      showToast(res.saved ? 'Post saved.' : 'Removed from saved posts.', res.saved ? 'success' : 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    }
  };

  const toggleFollow = async (targetUid: string, targetName: string) => {
    if (!user) return openAuthModal('login');
    if (targetUid === user.uid) return;
    try {
      const res = await apiRequest(`/api/users/${targetUid}/follow`, {
        method: 'POST',
        requireAuth: true,
      });
      setFollowingIds((prev) => {
        const next = new Set(prev);
        if (res.following) next.add(targetUid);
        else next.delete(targetUid);
        return next;
      });
      if (res.following) showToast(`Following ${targetName}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Follow action failed.', 'error');
    }
  };

  const loadComments = async (postId: string) => {
    if (openCommentsPostId === postId) {
      setOpenCommentsPostId(null);
      return;
    }
    setOpenCommentsPostId(postId);
    try {
      const res = await apiRequest(`/api/posts/${postId}/comments`);
      setCommentsMap((prev) => ({ ...prev, [postId]: res.comments || [] }));
    } catch {
      // ignore
    }
  };

  const handleAddComment = async (post: PostItem) => {
    if (!user) return openAuthModal('login');
    if (!commentDraft.trim()) return;
    try {
      const res = await apiRequest(`/api/posts/${post.id}/comments`, {
        method: 'POST',
        requireAuth: true,
        body: { content: commentDraft, parentCommentId: replyParentId },
      });
      setCommentsMap((prev) => ({
        ...prev,
        [post.id]: [...(prev[post.id] || []), res.comment],
      }));
      setPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, commentsCount: p.commentsCount + 1 } : p))
      );
      setCommentDraft('');
      setReplyParentId(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Comment failed.', 'error');
    }
  };

  const handleReport = async (targetType: 'post' | 'story' | 'comment', targetId: string) => {
    if (!user) return openAuthModal('login');
    try {
      await apiRequest('/api/reports', {
        method: 'POST',
        requireAuth: true,
        body: { targetType, targetId, reason: 'Policy or spam concern reported by member' },
      });
      showToast('Report submitted to EARNIFY moderation team.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Report failed.', 'error');
    }
  };

  const handleSaveEdit = async (postId: string) => {
    if (!editContent.trim()) return;
    try {
      const res = await apiRequest(`/api/posts/${postId}/edit`, {
        method: 'POST',
        requireAuth: true,
        body: { content: editContent },
      });
      setPosts((prev) => prev.map((p) => (p.id === postId ? res.post : p)));
      setEditingPostId(null);
      showToast('Post updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await apiRequest(`/api/posts/${postId}`, {
        method: 'DELETE',
        requireAuth: true,
      });
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      showToast('Post deleted.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const displayedPosts = posts.filter((p) => {
    if (feedMode === 'following') return followingIds.has(p.authorId) || p.authorId === user?.uid;
    if (feedMode === 'saved') return savedPostIds.has(p.id);
    return true;
  });

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold">
            <span className="font-mono-num">24</span>-Hour Stories
          </h2>
          <button
            type="button"
            onClick={() => (user ? setStoryUploadOpen(true) : openAuthModal('login'))}
            className="text-xs font-semibold text-[#2563EB] inline-flex items-center gap-1 hover:underline"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Story</span>
          </button>
        </div>
        <div className="flex items-center gap-3 overflow-x-auto pb-1">
          {stories.length === 0 ? (
            <p className="text-xs text-[#64748B] py-2">
              No active stories right now. Share a photo or MP4 clip that expires in{' '}
              <span className="font-mono-num">24</span> hours.
            </p>
          ) : (
            stories.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setActiveStory(st)}
                className="flex flex-col items-center gap-1.5 shrink-0 w-18 group"
              >
                <div className="w-14 h-14 rounded-2xl p-0.5 bg-gradient-to-tr from-[#2563EB] to-[#7C3AED]">
                  <img
                    src={st.authorPhotoURL || '/assets/aistudio/images__1__eafe3a32.jpeg'}
                    alt={st.authorName}
                    className="w-full h-full rounded-[14px] object-cover border-2 border-white dark:border-slate-900"
                  />
                </div>
                <span className="text-[11px] text-[#64748B] truncate w-full text-center group-hover:text-[#2563EB]">
                  {st.authorName.split(' ')[0]}
                </span>
              </button>
            ))
          )}
        </div>
      </section>

      <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <form onSubmit={handlePublishPost} className="space-y-3">
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              user
                ? 'Share original creative work, updates, or #hashtags with EARNIFY...'
                : 'Sign in to publish posts, photos, and videos on EARNIFY...'
            }
            className="w-full p-3 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />

          {composerType === 'link' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://example.com"
                className="px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-xs"
              />
              <input
                type="text"
                value={linkTitle}
                onChange={(e) => setLinkTitle(e.target.value)}
                placeholder="Link title"
                className="px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-xs"
              />
            </div>
          )}

          {mediaFiles.length > 0 && (
            <div className="flex flex-wrap gap-2 text-xs text-[#64748B]">
              {mediaFiles.map((f, idx) => (
                <span key={idx} className="px-2.5 py-1 rounded-lg bg-[#F5F7FB] dark:bg-slate-800">
                  {f.name}
                </span>
              ))}
            </div>
          )}

          {uploadProgress !== null && (
            <div className="w-full bg-[#E7ECF3] dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[#2563EB] h-full transition-all"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <label className="px-3 py-1.5 rounded-xl border border-[#E7ECF3] dark:border-slate-700 text-xs font-medium cursor-pointer hover:bg-[#F5F7FB] dark:hover:bg-slate-800 inline-flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>Photos</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    setMediaFiles(files.slice(0, 4));
                    setComposerType(files.length > 1 ? 'multi_image' : 'image');
                  }}
                />
              </label>

              <label className="px-3 py-1.5 rounded-xl border border-[#E7ECF3] dark:border-slate-700 text-xs font-medium cursor-pointer hover:bg-[#F5F7FB] dark:hover:bg-slate-800 inline-flex items-center gap-1.5">
                <Video className="w-3.5 h-3.5 text-[#7C3AED]" />
                <span>MP4 Video</span>
                <input
                  type="file"
                  accept="video/mp4"
                  className="hidden"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    setMediaFiles(files.slice(0, 1));
                    setComposerType('video');
                  }}
                />
              </label>

              <button
                type="button"
                onClick={() => setComposerType(composerType === 'link' ? 'text' : 'link')}
                className="px-3 py-1.5 rounded-xl border border-[#E7ECF3] dark:border-slate-700 text-xs font-medium hover:bg-[#F5F7FB] dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
              >
                <Link2 className="w-3.5 h-3.5 text-[#06B6D4]" />
                <span>Link</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={privacy}
                onChange={(e) => setPrivacy(e.target.value as PostPrivacy)}
                className="px-2.5 py-1.5 rounded-xl border border-[#E7ECF3] dark:border-slate-700 bg-[#F5F7FB] dark:bg-slate-800 text-xs"
              >
                <option value="public">Public</option>
                <option value="followers">Followers</option>
              </select>

              <button
                type="submit"
                disabled={publishing}
                className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{publishing ? 'Publishing...' : 'Publish'}</span>
              </button>
            </div>
          </div>
        </form>
      </section>

      <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 w-fit">
        {(['explore', 'following', 'trending', 'saved'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setFeedMode(m)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
              feedMode === m
                ? 'bg-[#2563EB] text-white'
                : 'text-[#64748B] hover:text-[#172033] dark:hover:text-white'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {loadingPosts && posts.length === 0 ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-white dark:bg-slate-900 animate-pulse" />
          ))}
        </div>
      ) : displayedPosts.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-semibold">No posts in this feed yet</p>
          <p className="text-xs text-[#64748B]">
            Be the first creator to publish original insights, design work, or community updates.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {displayedPosts.map((post) => {
            const isOwner = user?.uid === post.authorId;
            const currentReaction = myReactions[post.id];
            const isSaved = savedPostIds.has(post.id);
            const isFollowing = followingIds.has(post.authorId);

            return (
              <article
                key={post.id}
                className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={post.authorPhotoURL || '/assets/aistudio/images__1__eafe3a32.jpeg'}
                      alt={post.authorName}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold">{post.authorName}</span>
                        {post.authorVerified && <VerifiedBadge size="sm" />}
                      </div>
                      <p className="text-xs text-[#64748B]">
                        @{post.authorUsername} ·{' '}
                        <span className="font-mono-num">
                          {formatRelativeTime(post.createdAt, language)}
                        </span>{' '}
                        · {post.privacy}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {!isOwner && user && (
                      <button
                        type="button"
                        onClick={() => toggleFollow(post.authorId, post.authorName)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 ${
                          isFollowing
                            ? 'bg-[#F5F7FB] dark:bg-slate-800 text-[#64748B]'
                            : 'bg-[#2563EB]/10 text-[#2563EB]'
                        }`}
                      >
                        {isFollowing ? (
                          <>
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Following</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Follow</span>
                          </>
                        )}
                      </button>
                    )}

                    {isOwner && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPostId(post.id);
                            setEditContent(post.content);
                          }}
                          className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F5F7FB] dark:hover:bg-slate-800"
                          title="Edit post"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post.id)}
                          className="p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-[#F5F7FB] dark:hover:bg-slate-800"
                          title="Delete post"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {editingPostId === post.id ? (
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="w-full p-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(post.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPostId(null)}
                        className="px-3 py-1.5 rounded-lg text-xs text-[#64748B]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{post.content}</p>
                )}

                {post.hashtags?.length > 0 && (
                  <p className="text-xs text-[#2563EB]">{post.hashtags.join(' ')}</p>
                )}

                {post.type === 'link' && post.linkUrl && isSafeHttpUrl(post.linkUrl) && (
                  <a
                    href={post.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-3 rounded-xl border border-[#E7ECF3] dark:border-slate-800 bg-[#F5F7FB] dark:bg-slate-800/60 hover:border-[#2563EB]"
                  >
                    <p className="text-xs font-bold">{post.linkTitle || post.linkUrl}</p>
                    <p className="text-[11px] text-[#64748B] truncate">{post.linkUrl}</p>
                  </a>
                )}

                {post.mediaUrls?.length > 0 && (
                  <div
                    className={`grid gap-2 ${
                      post.mediaUrls.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
                    }`}
                  >
                    {post.mediaUrls.map((url, idx) =>
                      post.type === 'video' ? (
                        <video
                          key={idx}
                          src={url}
                          controls
                          className="w-full max-h-80 rounded-xl bg-black"
                        />
                      ) : (
                        <MediaBox
                          key={idx}
                          src={url}
                          alt={`Post media ${idx + 1}`}
                          className="w-full max-h-80 rounded-xl"
                        />
                      )
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E7ECF3] dark:border-slate-800">
                  <div className="flex items-center gap-1 flex-wrap">
                    {REACTIONS.map((r) => (
                      <button
                        key={r.key}
                        type="button"
                        onClick={() => handleReact(post, r.key)}
                        className={`px-2 py-1 rounded-lg text-xs transition-colors ${
                          currentReaction === r.key
                            ? 'bg-[#2563EB]/15 text-[#2563EB] font-semibold'
                            : 'hover:bg-[#F5F7FB] dark:hover:bg-slate-800 text-[#64748B]'
                        }`}
                        title={r.label}
                      >
                        <span>{r.emoji}</span>{' '}
                        <span className="font-mono-num">
                          {post.reactionCounts?.[r.key] || 0}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1 text-xs text-[#64748B]">
                    <button
                      type="button"
                      onClick={() => loadComments(post.id)}
                      className="px-2.5 py-1.5 rounded-lg hover:bg-[#F5F7FB] dark:hover:bg-slate-800 inline-flex items-center gap-1"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span className="font-mono-num">{post.commentsCount}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSavePost(post.id)}
                      className={`p-1.5 rounded-lg hover:bg-[#F5F7FB] dark:hover:bg-slate-800 ${
                        isSaved ? 'text-[#2563EB]' : ''
                      }`}
                      title="Save post"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(window.location.href);
                        showToast('Post link copied.', 'info');
                      }}
                      className="p-1.5 rounded-lg hover:bg-[#F5F7FB] dark:hover:bg-slate-800"
                      title="Share post"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReport('post', post.id)}
                      className="p-1.5 rounded-lg hover:bg-[#F5F7FB] dark:hover:bg-slate-800 hover:text-[#DC2626]"
                      title="Report post"
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {openCommentsPostId === post.id && (
                  <div className="pt-3 border-t border-[#E7ECF3] dark:border-slate-800 space-y-3">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={commentDraft}
                        onChange={(e) => setCommentDraft(e.target.value)}
                        placeholder={
                          replyParentId ? 'Write a reply...' : 'Write a thoughtful comment...'
                        }
                        className="flex-1 px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddComment(post)}
                        className="px-3.5 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold"
                      >
                        Post
                      </button>
                    </div>

                    <div className="space-y-2">
                      {(commentsMap[post.id] || []).map((c) => (
                        <div
                          key={c.id}
                          className={`p-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800/70 text-xs space-y-1 ${
                            c.parentCommentId ? 'ml-6' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold">
                              {c.authorName} (@{c.authorUsername})
                            </span>
                            <div className="flex items-center gap-2 text-[#64748B]">
                              <button
                                type="button"
                                onClick={() => setReplyParentId(c.id)}
                                className="hover:text-[#2563EB]"
                              >
                                Reply
                              </button>
                              <button
                                type="button"
                                onClick={() => handleReport('comment', c.id)}
                                className="hover:text-[#DC2626]"
                              >
                                Report
                              </button>
                            </div>
                          </div>
                          <p>{c.content}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {storyUploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleCreateStory}
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">
                Upload <span className="font-mono-num">24</span>-Hour Story
              </h3>
              <button type="button" onClick={() => setStoryUploadOpen(false)}>
                <X className="w-4 h-4 text-[#64748B]" />
              </button>
            </div>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,video/mp4"
              onChange={(e) => setStoryFile(e.target.files?.[0] || null)}
              className="text-xs w-full"
            />
            <input
              type="text"
              value={storyCaption}
              onChange={(e) => setStoryCaption(e.target.value)}
              placeholder="Short caption..."
              className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
            />
            <button
              type="submit"
              disabled={storyBusy}
              className="w-full py-2.5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold"
            >
              {storyBusy ? 'Uploading...' : 'Publish Story'}
            </button>
          </form>
        </div>
      )}

      {activeStory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-[#E7ECF3] dark:border-slate-800">
            <div className="p-3 flex items-center justify-between border-b border-[#E7ECF3] dark:border-slate-800">
              <div>
                <p className="text-xs font-bold">{activeStory.authorName}</p>
                <p className="text-[11px] text-[#64748B]">@{activeStory.authorUsername}</p>
              </div>
              <div className="flex items-center gap-2">
                {user?.uid === activeStory.authorId && (
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/stories/${activeStory.id}`, {
                        method: 'DELETE',
                        requireAuth: true,
                      });
                      setActiveStory(null);
                      fetchFeed();
                      showToast('Story deleted.', 'info');
                    }}
                    className="p-1.5 text-[#DC2626]"
                    title="Delete Story"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleReport('story', activeStory.id)}
                  className="p-1.5 text-[#64748B]"
                  title="Report Story"
                >
                  <Flag className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveStory(null)}
                  className="p-1.5 text-[#64748B]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="bg-black flex items-center justify-center max-h-[65vh]">
              {activeStory.mediaType === 'video' ? (
                <video src={activeStory.mediaUrl} controls autoPlay className="max-h-[65vh] w-full" />
              ) : (
                <img
                  src={activeStory.mediaUrl}
                  alt={activeStory.caption || activeStory.authorName}
                  className="max-h-[65vh] w-full object-contain"
                />
              )}
            </div>
            <div className="p-3 flex items-center justify-between">
              <p className="text-xs">{activeStory.caption}</p>
              <button
                type="button"
                onClick={async () => {
                  const res = await apiRequest(`/api/stories/${activeStory.id}/react`, {
                    method: 'POST',
                    requireAuth: true,
                  });
                  setActiveStory(res.story);
                }}
                className="inline-flex items-center gap-1 text-xs text-[#DC2626] font-mono-num"
              >
                <Heart className="w-4 h-4" />
                <span>{activeStory.reactionCount || 0}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
