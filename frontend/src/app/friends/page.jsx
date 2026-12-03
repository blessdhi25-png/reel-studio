'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFeedSync } from '../../hooks/useFeedSync';
import SyncIndicator from '../../components/SyncIndicator';
import { api } from '../../lib/api';
import { LoadingSpinner } from '../../components/LoadingScreen';

const TABS = [
  { value: 'following', label: 'Following' },
  { value: 'mutual', label: 'Mutual Friends' },
  { value: 'suggested', label: 'Suggested' },
];

function abbreviate(n) {
  const num = Number(n) || 0;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

function HeartIcon({ filled }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
      <path d="M12 21s-7.5-4.9-10-9.3C.4 8 2 4.5 5.6 4c2.1-.3 4 .8 5.4 2.7C12.4 4.8 14.3 3.7 16.4 4c3.6.5 5.2 4 3.6 7.7C17.5 16.1 12 21 12 21Z" />
    </svg>
  );
}
function CommentIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 11.5a8.4 8.4 0 0 1-8.9 8.4A9 9 0 0 1 4 18l-2 1 1-3.4A8.4 8.4 0 1 1 21 11.5Z" />
    </svg>
  );
}
function ShareIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
      <path d="M8.6 10.5 15.4 6.5M8.6 13.5 15.4 17.5" />
    </svg>
  );
}
function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function FriendVideoCard({ video, onToast }) {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(Number(video.likeCount) || 0);

  async function toggleLike(e) {
    e.preventDefault();
    if (!localStorage.getItem('token')) {
      window.location.href = '/login';
      return;
    }
    setLiked((prev) => !prev);
    setLikeCount((c) => (liked ? c - 1 : c + 1));
    try {
      liked ? await api.unlikeVideo(video.id) : await api.likeVideo(video.id);
    } catch {
      setLiked((prev) => !prev);
      setLikeCount((c) => (liked ? c + 1 : c - 1));
    }
  }

  function share(e) {
    e.preventDefault();
    navigator.clipboard
      .writeText(`${window.location.origin}/?video=${video.id}`)
      .then(() => onToast('Link copied'))
      .catch(() => onToast('Could not copy link'));
  }

  return (
    <a
      href={`/?video=${video.id}`}
      className="flex gap-4 bg-white border border-neutral-200 shadow-sm dark:shadow-none dark:bg-zinc-900/80 dark:border-zinc-800 rounded-2xl p-4 hover:border-neutral-300 dark:hover:border-zinc-700 transition-all"
    >
      <span className="w-20 h-28 shrink-0 rounded-xl overflow-hidden bg-neutral-200 dark:bg-neutral-200 dark:bg-zinc-800 relative">
        {video.thumbnailUrl ? (
          <img src={video.thumbnailUrl} alt="" className="w-full h-full object-cover" />
        ) : video.videoUrl ? (
          <video src={video.videoUrl} muted playsInline preload="metadata" className="w-full h-full object-cover" />
        ) : null}
      </span>

      <div className="min-w-0 flex-1 flex flex-col">
        <div className="flex items-center gap-2 mb-1">
          <span className="w-6 h-6 rounded-full overflow-hidden bg-neutral-200 dark:bg-neutral-200 dark:bg-zinc-800 shrink-0 flex items-center justify-center font-display text-[10px] text-amber-600 dark:text-amber-400">
            {video.user?.avatarUrl ? (
              <img src={video.user.avatarUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              video.user?.username?.[0]?.toUpperCase()
            )}
          </span>
          <span className="font-body text-xs font-semibold text-neutral-800 dark:text-neutral-200 truncate">@{video.user?.username}</span>
        </div>
        <p className="font-body text-sm font-semibold text-black dark:text-white line-clamp-2 flex-1">{video.caption || '(no caption)'}</p>

        <div className="flex items-center gap-4 mt-2">
          <button onClick={toggleLike} className={`flex items-center gap-1 text-xs font-semibold ${liked ? 'text-amber-600 dark:text-amber-400' : 'text-neutral-800 dark:text-neutral-200'}`}>
            <HeartIcon filled={liked} /> {abbreviate(likeCount)}
          </button>
          <span className="flex items-center gap-1 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
            <CommentIcon /> {abbreviate(video.commentCount)}
          </span>
          <button onClick={share} className="flex items-center gap-1 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:text-black dark:hover:text-white">
            <ShareIcon /> Share
          </button>
        </div>
      </div>
    </a>
  );
}

function SuggestedCard({ person, following, onToggleFollow }) {
  return (
    <div className="bg-white border border-neutral-200 shadow-sm dark:shadow-none dark:bg-zinc-900/80 dark:border-zinc-800 rounded-2xl p-5 flex flex-col items-center text-center hover:border-neutral-300 dark:hover:border-zinc-700 transition-all">
      <a href={`/profile/${person.id}`} className="w-16 h-16 rounded-full overflow-hidden bg-neutral-200 dark:bg-zinc-800 flex items-center justify-center font-display text-xl text-amber-600 dark:text-amber-400 mb-3">
        {person.avatarUrl ? (
          <img src={person.avatarUrl} alt="" className="w-full h-full object-cover" />
        ) : (
          person.username?.[0]?.toUpperCase()
        )}
      </a>
      <a href={`/profile/${person.id}`} className="font-body text-sm font-extrabold text-black dark:text-white truncate max-w-full">
        @{person.username}
      </a>
      {person.bio && <p className="font-body text-xs font-semibold text-neutral-800 dark:text-neutral-200 mt-1 line-clamp-2">{person.bio}</p>}
      <p className="font-mono text-[10px] font-semibold text-neutral-800 dark:text-neutral-200 uppercase tracking-widest mt-2">
        {person.mutualCount > 0
          ? `Followed by @${person.mutualSample}${person.mutualCount > 1 ? ` + ${person.mutualCount - 1} others` : ''}`
          : `${abbreviate(person._count?.followers)} followers`}
      </p>
      <button
        onClick={() => onToggleFollow(person.id)}
        className={
          following
            ? 'w-full mt-4 bg-neutral-200 hover:bg-neutral-300 text-neutral-800 border border-neutral-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-300 dark:border-zinc-700 font-semibold py-2 px-4 rounded-xl transition-all'
            : 'w-full mt-4 bg-amber-500 hover:bg-amber-400 text-black font-bold py-2 px-4 rounded-xl transition-all'
        }
      >
        {following ? 'Following' : 'Follow'}
      </button>
    </div>
  );
}

function SuggestedGrid({ people, followingIds, onToggleFollow, heading }) {
  if (people.length === 0) return null;
  return (
    <div className="bg-white border border-neutral-200 dark:bg-zinc-900/70 dark:border-zinc-800 rounded-3xl p-8 text-center shadow-xl dark:shadow-2xl space-y-6">
      <div>
        <p className="text-3xl mb-2">🌐</p>
        <h2 className="font-extrabold tracking-tight text-lg uppercase text-black dark:text-white">{heading}</h2>
        <p className="font-body font-semibold text-neutral-800 dark:text-neutral-200 text-sm mt-1">
          Follow a few creators to start seeing their videos here.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-left">
        {people.map((p) => (
          <SuggestedCard
            key={p.id}
            person={p}
            following={followingIds.has(p.id)}
            onToggleFollow={onToggleFollow}
          />
        ))}
      </div>
    </div>
  );
}

export default function FriendsPage() {
  const [tab, setTab] = useState('following'); // defaults here, not 'mutual' — more likely to have content on a first visit
  const [me, setMe] = useState(null);
  const [followingList, setFollowingList] = useState([]);
  const [followerIds, setFollowerIds] = useState(new Set());
  const [suggested, setSuggested] = useState([]);
  const [followingFeed, setFollowingFeed] = useState([]);
  const [onlineIds, setOnlineIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [followBusy, setFollowBusy] = useState(new Set());

  function flashToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  }

  useEffect(() => {
    const stored = localStorage.getItem('user');
    try {
      if (stored) setMe(JSON.parse(stored));
    } catch {
      // corrupt cached profile: treat as signed-out rather than crashing the page
    }
  }, []);

  const [syncedAt, setSyncedAt] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const firstLoadRef = useRef(true);

  // Loads friends/activity data. `silent` refreshes swap the data in place — no loading blocker, no scroll
  // reset — and are used by the periodic sync below.
  const loadAll = useCallback((silent = false) => {
    if (!me) return Promise.resolve();
    if (silent) setSyncing(true); else setLoading(true);
    return Promise.all([
      api.getFollowing(me.id).catch(() => []),
      api.getFollowers(me.id).catch(() => []),
      api.getSuggestedUsers(12).catch(() => []),
      api.getFeed(null, null, null, null, true).catch(() => ({ videos: [] })),
    ]).then(([following, followers, sug, feed]) => {
      setFollowingList(following);
      setFollowerIds(new Set(followers.map((u) => u.id)));
      setSuggested(sug);
      setFollowingFeed(feed.videos || []);
      setLoading(false);
      setSyncing(false);
      setSyncedAt(Date.now());

      const traySampleIds = following.slice(0, 20).map((u) => u.id);
      if (traySampleIds.length) {
        api.getOnlineStatus(traySampleIds).then((r) => setOnlineIds(new Set(r.onlineIds))).catch(() => {});
      }
    }).catch(() => { setLoading(false); setSyncing(false); });
  }, [me]);

  useEffect(() => { loadAll(false); }, [loadAll]);

  // Every 60s while the tab is visible and online (and on focus / coming back online).
  useFeedSync({ enabled: !!me && !loading, check: () => loadAll(true), intervalMs: 60000 });

  const followingIdSet = useMemo(() => new Set(followingList.map((u) => u.id)), [followingList]);
  const mutualFriends = useMemo(
    () => followingList.filter((u) => followerIds.has(u.id)),
    [followingList, followerIds]
  );
  const mutualIdSet = useMemo(() => new Set(mutualFriends.map((u) => u.id)), [mutualFriends]);

  const trayPeople = mutualFriends.length > 0 ? mutualFriends : followingList;

  async function handleToggleFollow(userId) {
    if (followBusy.has(userId)) return;
    const isFollowing = followingIdSet.has(userId);
    setFollowBusy((prev) => new Set(prev).add(userId));
    try {
      if (isFollowing) {
        await api.unfollowUser(userId);
        setFollowingList((prev) => prev.filter((u) => u.id !== userId));
      } else {
        await api.followUser(userId);
        const person = suggested.find((p) => p.id === userId);
        setFollowingList((prev) => [...prev, { id: userId, username: person?.username, avatarUrl: person?.avatarUrl }]);
      }
    } catch (err) {
      flashToast(err.message);
    } finally {
      setFollowBusy((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    }
  }

  const feedForTab =
    tab === 'mutual' ? followingFeed.filter((v) => mutualIdSet.has(v.userId)) : followingFeed;

  return (
    <main className="min-h-screen pb-36">
      <div className="grid grid-cols-1 gap-8 max-w-6xl mx-auto p-6 md:p-8 lg:max-w-5xl lg:grid-cols-[1fr_360px] lg:gap-8 lg:py-6">
        {/* ── Header ── */}
        <div className="lg:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-extrabold tracking-tight text-lg uppercase text-black dark:text-white">Friends &amp; Activity Hub</h1>
            <SyncIndicator at={syncedAt} syncing={syncing} className="mt-1" />
            <div className="bg-neutral-100 border border-neutral-200 dark:bg-zinc-900 dark:border-zinc-800 rounded-xl p-1 flex gap-1 w-fit mt-4">
              {TABS.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setTab(t.value)}
                  className={`font-sans text-xs uppercase tracking-wider px-3 py-2 rounded-lg transition-colors ${
                    tab === t.value ? 'bg-amber-500 text-black font-extrabold' : 'font-bold text-zinc-900 dark:text-zinc-100 hover:text-black dark:hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <a
            href="/"
            className="font-extrabold text-sm px-4 py-2 bg-neutral-200 dark:bg-neutral-800 text-black dark:text-white hover:bg-neutral-300 dark:hover:bg-neutral-700 rounded-full transition-all active:scale-95 self-start"
          >
            ← Back to feed
          </a>
        </div>

        {/* ── Left: tray + content ── */}
        <div className="space-y-6 lg:min-w-0">
          {/* Active friends tray */}
          <div className="flex gap-4 overflow-x-auto pb-4 lg:flex-wrap lg:overflow-visible lg:gap-x-6 lg:gap-y-5 lg:p-5 lg:pb-5 lg:rounded-2xl lg:border lg:border-neutral-200 dark:lg:border-zinc-800 lg:bg-white dark:lg:bg-zinc-900/70 lg:shadow-sm" style={{ scrollbarWidth: 'none' }}>
            <a href="/upload" className="flex flex-col items-center gap-1.5 shrink-0">
              <span className="relative w-16 h-16 rounded-full border-2 border-neutral-300 dark:border-zinc-700 p-0.5">
                <span className="w-full h-full rounded-full bg-neutral-200 dark:bg-zinc-800 flex items-center justify-center overflow-hidden font-display text-lg text-neutral-800 dark:text-zinc-400">
                  {me?.avatarUrl ? <img src={me.avatarUrl} alt="" className="w-full h-full object-cover" /> : 'Y'}
                </span>
                <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-amber-500 text-black flex items-center justify-center text-xs font-bold border-2 border-white dark:border-zinc-950">
                  +
                </span>
              </span>
              <span className="font-mono text-[10px] font-semibold text-neutral-800 dark:text-neutral-200 uppercase tracking-widest">Your story</span>
            </a>

            {trayPeople.slice(0, 15).map((p) => (
              <a key={p.id} href={`/profile/${p.id}`} className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer">
                <span className="w-16 h-16 rounded-full border-2 border-amber-500 p-0.5 relative">
                  <span className="w-full h-full rounded-full overflow-hidden bg-neutral-200 dark:bg-zinc-800 flex items-center justify-center font-display text-lg text-amber-600 dark:text-amber-400">
                    {p.avatarUrl ? <img src={p.avatarUrl} alt="" className="w-full h-full object-cover" /> : p.username?.[0]?.toUpperCase()}
                  </span>
                  {onlineIds.has(p.id) && (
                    <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-white dark:border-zinc-950" />
                  )}
                </span>
                <span className="font-mono text-[10px] font-semibold text-neutral-800 dark:text-neutral-200 uppercase tracking-widest group-hover:text-black dark:group-hover:text-white truncate max-w-[4.5rem]">
                  @{p.username}
                </span>
              </a>
            ))}
          </div>

          {/* Content */}
          {loading && <LoadingSpinner label="Loading…" />}

          {!loading && tab === 'suggested' && (
            <SuggestedGrid
              people={suggested.slice(0, 6)}
              followingIds={followingIdSet}
              onToggleFollow={handleToggleFollow}
              heading="Find Friends & Discover Creators"
            />
          )}

          {!loading && tab !== 'suggested' && (
            feedForTab.length > 0 ? (
              <div className="space-y-3">
                {feedForTab.map((v) => (
                  <FriendVideoCard key={v.id} video={v} onToast={flashToast} />
                ))}
              </div>
            ) : (
              <SuggestedGrid
                people={suggested.slice(0, 6)}
                followingIds={followingIdSet}
                onToggleFollow={handleToggleFollow}
                heading="Find Friends & Discover Creators"
              />
            )
          )}
        </div>

        {/* ── Right sidebar ── */}
        <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          <div className="bg-white border border-neutral-200 shadow-sm dark:shadow-none dark:bg-zinc-900/70 dark:border-zinc-800 rounded-2xl p-4">
            <p className="font-extrabold tracking-tight text-lg uppercase text-black dark:text-white mb-3">People You May Know</p>
            {suggested.length === 0 && <p className="font-body text-xs font-semibold text-neutral-800 dark:text-neutral-200">Nothing to show yet.</p>}
            <div className="space-y-3">
              {suggested.slice(6, 12).map((p) => (
                <div key={p.id} className="flex items-center gap-3">
                  <a href={`/profile/${p.id}`} className="w-9 h-9 rounded-full overflow-hidden bg-neutral-200 dark:bg-neutral-200 dark:bg-zinc-800 shrink-0 flex items-center justify-center font-display text-xs text-amber-600 dark:text-amber-400">
                    {p.avatarUrl ? <img src={p.avatarUrl} alt="" className="w-full h-full object-cover" /> : p.username?.[0]?.toUpperCase()}
                  </a>
                  <div className="min-w-0 flex-1">
                    <a href={`/profile/${p.id}`} className="font-body text-xs font-extrabold text-black dark:text-white truncate block">
                      @{p.username}
                    </a>
                    {p.mutualCount > 0 && (
                      <p className="font-mono text-[10px] font-semibold text-neutral-800 dark:text-neutral-200 truncate">{p.mutualCount} mutual</p>
                    )}
                  </div>
                  <button
                    onClick={() => handleToggleFollow(p.id)}
                    className="font-mono text-[10px] uppercase tracking-widest px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/40 font-bold shrink-0"
                  >
                    Follow
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Real, functional alternative to a fake "contact sync" — searches actual accounts */}
          <a
            href="/search"
            className="bg-neutral-100 border border-neutral-200 dark:bg-zinc-800/50 dark:border-zinc-700/60 p-4 rounded-2xl flex items-center justify-between hover:border-neutral-300 dark:hover:border-zinc-600 transition-colors"
          >
            <div>
              <p className="font-body text-base font-extrabold text-zinc-900 dark:text-white">Find people</p>
              <p className="font-sans text-xs font-bold text-zinc-700 dark:text-zinc-200 uppercase tracking-wide mt-0.5">
                Search creators &amp; captions
              </p>
            </div>
            <span className="text-neutral-800 dark:text-neutral-200"><SearchIcon /></span>
          </a>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-zinc-900 text-white font-body text-xs px-4 py-2 rounded-xl border border-zinc-800 z-40 shadow-xl">
          {toast}
        </div>
      )}
    </main>
  );
}
