import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  Bell,
  Bookmark,
  Briefcase,
  CheckCheck,
  Compass,
  Crown,
  Home,
  LogOut,
  MessageSquare,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { apiFetch, auth, authFetch, logOut, signInWithGoogle } from './lib/firebase.ts';
import type {
  CommunityItem,
  DeveloperProfile,
  JobItem,
  NotificationItem,
  PostItem,
  SkillItem,
  StoryItem,
} from './types/miningwebs.ts';
import { Avatar, VerifiedIcon, formatRelativeTime } from './components/Avatar.tsx';
import { StoriesBar } from './components/StoriesBar.tsx';
import { PostComposer } from './components/PostComposer.tsx';
import { PostCard } from './components/PostCard.tsx';
import { CommunitiesView } from './components/CommunitiesView.tsx';
import { JobsView } from './components/JobsView.tsx';
import { MessagesView } from './components/MessagesView.tsx';
import { ProfileView } from './components/ProfileView.tsx';
import { AdminView } from './components/AdminView.tsx';
import { MembershipModal } from './components/MembershipModal.tsx';

type NavSection =
  | 'feed'
  | 'explore'
  | 'communities'
  | 'jobs'
  | 'bookmarks'
  | 'notifications'
  | 'messages'
  | 'profile'
  | 'admin';

const TRENDING_TAGS = [
  'zohocrm',
  'deluge',
  'zohocreator',
  'zohobooks',
  'react',
  'typescript',
  'postgresql',
  'webhooks',
];

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('mw-theme') === 'dark';
  });

  const [section, setSection] = useState<NavSection>('feed');
  const [feedTab, setFeedTab] = useState<'for-you' | 'following' | 'trending'>('for-you');
  const [activeCommunity, setActiveCommunity] = useState<CommunityItem | null>(null);
  const [activeTag, setActiveTag] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedProfileUsername, setSelectedProfileUsername] = useState<string>('arjun_zoho');
  const [messagePartnerId, setMessagePartnerId] = useState<number | null>(null);

  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<DeveloperProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [composerModalOpen, setComposerModalOpen] = useState<boolean>(false);
  const [membershipOpen, setMembershipOpen] = useState<boolean>(false);

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [loadingPosts, setLoadingPosts] = useState<boolean>(true);
  const [stories, setStories] = useState<StoryItem[]>([]);
  const [communities, setCommunities] = useState<CommunityItem[]>([]);
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [developers, setDevelopers] = useState<DeveloperProfile[]>([]);
  const [skillsList, setSkillsList] = useState<SkillItem[]>([]);
  const [notificationsList, setNotificationsList] = useState<NotificationItem[]>([]);

  const [errorBanner, setErrorBanner] = useState<string>('');
  const [toast, setToast] = useState<string>('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      window.localStorage.setItem('mw-theme', 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem('mw-theme', 'light');
    }
  }, [darkMode]);

  // Firebase auth subscription
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      if (!user) {
        setCurrentUser(null);
        setNotificationsList([]);
        setAuthLoading(false);
        return;
      }
      try {
        const res = await authFetch('/api/me');
        const data = await res.json();
        if (res.ok && data.user) {
          setCurrentUser(data.user);
        }
      } catch (err) {
        console.error('Failed to sync app profile:', err);
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, []);

  // Load core data (stories, communities, jobs, developers, skills)
  const loadWorkspaceData = useCallback(async () => {
    try {
      const [storiesRes, commRes, jobsRes, usersRes, skillsRes] = await Promise.all([
        apiFetch('/api/stories'),
        apiFetch('/api/communities'),
        apiFetch('/api/jobs'),
        apiFetch('/api/users'),
        apiFetch('/api/skills'),
      ]);

      if (storiesRes.ok) {
        const d = await storiesRes.json();
        setStories(d.stories || []);
      }
      if (commRes.ok) {
        const d = await commRes.json();
        setCommunities(d.communities || []);
      }
      if (jobsRes.ok) {
        const d = await jobsRes.json();
        setJobs(d.jobs || []);
      }
      if (usersRes.ok) {
        const d = await usersRes.json();
        setDevelopers(d.users || []);
      }
      if (skillsRes.ok) {
        const d = await skillsRes.json();
        setSkillsList(d.skills || []);
      }
    } catch {
      setErrorBanner('Unable to load community data. Please refresh in a moment.');
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      loadWorkspaceData();
    }
  }, [authLoading, fbUser, loadWorkspaceData]);

  // Load notifications when authenticated
  const loadNotifications = useCallback(async () => {
    if (!currentUser) return;
    try {
      const res = await authFetch('/api/notifications');
      if (res.ok) {
        const d = await res.json();
        setNotificationsList(d.notifications || []);
      }
    } catch {
      // Ignore transient errors
    }
  }, [currentUser]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // Load feed posts when filters change
  const loadFeed = useCallback(async () => {
    if (section !== 'feed' && section !== 'bookmarks') return;
    setLoadingPosts(true);
    setErrorBanner('');
    try {
      const params = new URLSearchParams();
      params.set('tab', section === 'bookmarks' ? 'bookmarks' : feedTab);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      if (activeTag) params.set('tag', activeTag);
      if (activeCommunity && section === 'feed') {
        params.set('communityId', String(activeCommunity.id));
      }
      const res = await apiFetch(`/api/feed?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load feed');
      setPosts(data.posts || []);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to load posts.');
    } finally {
      setLoadingPosts(false);
    }
  }, [section, feedTab, searchQuery, activeTag, activeCommunity, fbUser]);

  useEffect(() => {
    if (!authLoading) {
      loadFeed();
    }
  }, [authLoading, loadFeed]);

  async function handleGoogleSignIn() {
    try {
      await signInWithGoogle();
      setAuthModalOpen(false);
      showToast('Signed in to MiningWebs.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled or failed.';
      if (!msg.includes('popup-closed')) {
        showToast(msg);
      }
    }
  }

  async function handleSignOut() {
    await logOut();
    setCurrentUser(null);
    if (section === 'admin' || section === 'bookmarks' || section === 'notifications') {
      setSection('feed');
    }
    showToast('Signed out.');
  }

  function handleOpenProfile(username: string) {
    setSelectedProfileUsername(username);
    setSection('profile');
  }

  async function handleQuickFollow(dev: DeveloperProfile) {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const res = await authFetch(`/api/users/${dev.id}/follow`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Follow failed');
      setDevelopers((prev) =>
        prev.map((d) =>
          d.id === dev.id
            ? {
                ...d,
                isFollowing: Boolean(data.following),
                followerCount: Math.max(0, d.followerCount + (data.following ? 1 : -1)),
              }
            : d,
        ),
      );
      showToast(data.following ? `Following ${dev.fullName}.` : `Unfollowed ${dev.fullName}.`);
    } catch {
      showToast('Could not update follow status.');
    }
  }

  async function handleMarkNotificationsRead() {
    if (!currentUser) return;
    try {
      await authFetch('/api/notifications/read-all', { method: 'POST' });
      setNotificationsList((prev) => prev.map((n) => ({ ...n, isRead: true })));
      showToast('All notifications marked as read.');
    } catch {
      showToast('Could not update notifications.');
    }
  }

  const unreadNotifCount = notificationsList.filter((n) => !n.isRead).length;
  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'moderator';

  const filteredDevelopers = developers.filter((d) => {
    const term = searchQuery.trim().toLowerCase();
    if (!term) return true;
    return (
      d.fullName.toLowerCase().includes(term) ||
      d.username.toLowerCase().includes(term) ||
      d.headline.toLowerCase().includes(term) ||
      d.skills.some((s) => s.toLowerCase().includes(term))
    );
  });

  const topNavItems: { id: NavSection; label: string }[] = [
    { id: 'feed', label: 'Feed' },
    { id: 'explore', label: 'Explore' },
    { id: 'communities', label: 'Communities' },
    { id: 'jobs', label: 'Jobs' },
    { id: 'messages', label: 'Messages' },
  ];

  const railNavItems: {
    id: NavSection;
    label: string;
    icon: typeof Home;
    count?: number;
    adminOnly?: boolean;
  }[] = [
    { id: 'feed', label: 'Feed', icon: Home },
    { id: 'explore', label: 'Explore Developers', icon: Compass },
    { id: 'communities', label: 'Communities', icon: Users },
    { id: 'jobs', label: 'Jobs Board', icon: Briefcase },
    { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark },
    { id: 'notifications', label: 'Notifications', icon: Bell, count: unreadNotifCount },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'profile', label: 'My Profile', icon: UserIcon },
    { id: 'admin', label: 'Admin Console', icon: ShieldCheck, adminOnly: true },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveCommunity(null);
              setActiveTag('');
              setSection('feed');
            }}
            className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            MiningWebs
          </button>

          {/* Zone 2: 5 clean single-line text navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {topNavItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'feed') setActiveCommunity(null);
                    setSection(item.id);
                  }}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'border-blue-600 text-slate-900 dark:text-slate-50'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            {currentUser ? (
              <button
                type="button"
                onClick={() => setComposerModalOpen(true)}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                New Post
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Sign in with Google
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main 1440px Three-Column Workspace Canvas */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 flex gap-8 pb-20 lg:pb-10">
        {/* Left Navigation Sidebar */}
        <aside className="hidden lg:flex flex-col justify-between w-56 xl:w-60 shrink-0 py-6 sticky top-14 h-[calc(100vh-3.5rem)] border-r border-slate-200 dark:border-slate-800 pr-5">
          <div className="space-y-1">
            {railNavItems
              .filter((item) => !item.adminOnly || isAdmin)
              .map((item) => {
                const Icon = item.icon;
                const active =
                  section === item.id &&
                  (item.id !== 'profile' ||
                    (currentUser && selectedProfileUsername === currentUser.username));
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'profile') {
                        if (!currentUser) {
                          setAuthModalOpen(true);
                          return;
                        }
                        setSelectedProfileUsername(currentUser.username);
                      }
                      if (item.id === 'feed') setActiveCommunity(null);
                      setSection(item.id);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.count === 'number' && item.count > 0 && (
                      <span className="text-xs font-mono tabular-nums font-semibold">
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}

            <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800 space-y-1">
              <button
                type="button"
                onClick={() => setMembershipOpen(true)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
              >
                <Crown className="w-4 h-4 shrink-0" />
                <span>Membership Plans</span>
              </button>

              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
              >
                {darkMode ? <Sun className="w-4 h-4 shrink-0" /> : <Moon className="w-4 h-4 shrink-0" />}
                <span>{darkMode ? 'Light Theme' : 'Dark Theme'}</span>
              </button>
            </div>
          </div>

          {/* Account footer */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            {currentUser ? (
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenProfile(currentUser.username)}
                  className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                >
                  <Avatar src={currentUser.avatarUrl} name={currentUser.fullName} size="sm" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {currentUser.fullName}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      @{currentUser.username}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  title="Sign out"
                  aria-label="Sign out"
                  onClick={handleSignOut}
                  className="p-2 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer shrink-0"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Join Zoho developers and software engineers sharing scripts, architecture, and jobs.
                </p>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  className="w-full py-2 px-3 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 cursor-pointer"
                >
                  Continue with Google
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* Main Center Viewport */}
        <main className="flex-1 min-w-0 py-6">
          {errorBanner && (
            <div className="mb-5 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-2">
              <span>{errorBanner}</span>
              <button
                type="button"
                onClick={() => setErrorBanner('')}
                className="text-red-500 hover:text-red-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* FEED VIEW */}
          {section === 'feed' && (
            <div className="space-y-6">
              {activeCommunity ? (
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Community Feed · {activeCommunity.category}
                    </div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50 mt-0.5">
                      {activeCommunity.name}
                    </h1>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                      {activeCommunity.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveCommunity(null)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                  >
                    <X className="w-3.5 h-3.5" />
                    Back to All Posts
                  </button>
                </div>
              ) : (
                <StoriesBar
                  stories={stories}
                  currentUser={currentUser}
                  onRequireAuth={() => setAuthModalOpen(true)}
                  onStoryCreated={(story) => {
                    setStories((prev) => [story, ...prev]);
                    showToast('24-hour developer story published.');
                  }}
                  onOpenProfile={handleOpenProfile}
                />
              )}

              <PostComposer
                currentUser={currentUser}
                communities={communities}
                defaultCommunityId={activeCommunity?.id ?? null}
                onRequireAuth={() => setAuthModalOpen(true)}
                onPostCreated={(post) => {
                  setPosts((prev) => [post, ...prev]);
                  showToast('Post published to MiningWebs.');
                }}
              />

              {/* Feed Category Tabs & Active Filter Indicator */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                  {(
                    [
                      { id: 'for-you', label: 'For You' },
                      { id: 'following', label: 'Following' },
                      { id: 'trending', label: 'Trending' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        if (t.id === 'following' && !currentUser) {
                          setAuthModalOpen(true);
                          return;
                        }
                        setFeedTab(t.id);
                      }}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        feedTab === t.id
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {(activeTag || searchQuery.trim()) && (
                  <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                    {activeTag && (
                      <button
                        type="button"
                        onClick={() => setActiveTag('')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-medium cursor-pointer"
                      >
                        #{activeTag} <X className="w-3 h-3" />
                      </button>
                    )}
                    {searchQuery.trim() && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium cursor-pointer"
                      >
                        Search: {searchQuery.trim()} <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Feed Stream */}
              {loadingPosts ? (
                <div className="space-y-6 pt-2">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-36 rounded-xl bg-slate-200/60 dark:bg-slate-900 animate-pulse"
                    />
                  ))}
                </div>
              ) : posts.length === 0 ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {feedTab === 'following'
                      ? 'Follow developers to build your personalized Following stream.'
                      : 'No posts match the current filter.'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {feedTab === 'following'
                      ? 'Discover verified Zoho and full-stack engineers in Explore Developers.'
                      : 'Clear your tag or search filter, or publish the first post.'}
                  </p>
                  {feedTab === 'following' && (
                    <button
                      type="button"
                      onClick={() => setSection('explore')}
                      className="mt-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                    >
                      Explore Developers
                    </button>
                  )}
                </div>
              ) : (
                <div>
                  {posts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      currentUser={currentUser}
                      onRequireAuth={() => setAuthModalOpen(true)}
                      onOpenProfile={handleOpenProfile}
                      onSelectTag={(tag) => {
                        setActiveTag(tag);
                        setSection('feed');
                      }}
                      onPostUpdated={(id, patch) =>
                        setPosts((prev) =>
                          prev.map((p) => (p.id === id ? { ...p, ...patch } : p)),
                        )
                      }
                      onPostDeleted={(id) =>
                        setPosts((prev) => prev.filter((p) => p.id !== id))
                      }
                      onToast={showToast}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* EXPLORE DEVELOPERS VIEW */}
          {section === 'explore' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                    Explore Developers
                  </h1>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                    Connect with Zoho CRM architects, Deluge engineers, technical writers, and recruiters.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, @handle, skill..."
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800">
                {filteredDevelopers.map((dev) => (
                  <div
                    key={dev.id}
                    className="py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => handleOpenProfile(dev.username)}
                        className="cursor-pointer shrink-0"
                      >
                        <Avatar src={dev.avatarUrl} name={dev.fullName} size="lg" />
                      </button>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleOpenProfile(dev.username)}
                            className="text-base font-bold text-slate-900 dark:text-slate-50 hover:underline cursor-pointer"
                          >
                            {dev.fullName}
                          </button>
                          {dev.isVerified && <VerifiedIcon className="w-4 h-4" />}
                          <span className="text-xs text-slate-500">@{dev.username}</span>
                        </div>
                        <p className="text-sm text-slate-700 dark:text-slate-300">{dev.headline}</p>
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center flex-wrap gap-1.5">
                          {dev.location && <span>{dev.location}</span>}
                          {dev.location && <span aria-hidden="true">·</span>}
                          <span className="tabular-nums">{dev.followerCount} followers</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{dev.postCount} posts</span>
                        </div>
                        {dev.skills.length > 0 && (
                          <div className="text-xs text-slate-600 dark:text-slate-400 pt-1">
                            {dev.skills.join(' · ')}
                          </div>
                        )}
                      </div>
                    </div>

                    {(!currentUser || currentUser.id !== dev.id) && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (!currentUser) {
                              setAuthModalOpen(true);
                              return;
                            }
                            setMessagePartnerId(dev.id);
                            setSection('messages');
                          }}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                        >
                          Message
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickFollow(dev)}
                          className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                            dev.isFollowing
                              ? 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                              : 'bg-blue-600 hover:bg-blue-700 text-white'
                          }`}
                        >
                          {dev.isFollowing ? 'Following' : 'Follow'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* COMMUNITIES VIEW */}
          {section === 'communities' && (
            <CommunitiesView
              communities={communities}
              currentUser={currentUser}
              onRequireAuth={() => setAuthModalOpen(true)}
              onCommunityCreated={(c) => setCommunities((prev) => [c, ...prev])}
              onToggleJoin={(id, joined) =>
                setCommunities((prev) =>
                  prev.map((c) =>
                    c.id === id
                      ? {
                          ...c,
                          isMember: joined,
                          memberCount: Math.max(0, c.memberCount + (joined ? 1 : -1)),
                        }
                      : c,
                  ),
                )
              }
              onOpenCommunityFeed={(c) => {
                setActiveCommunity(c);
                setSection('feed');
              }}
              onToast={showToast}
            />
          )}

          {/* JOBS VIEW */}
          {section === 'jobs' && (
            <JobsView
              jobs={jobs}
              currentUser={currentUser}
              onRequireAuth={() => setAuthModalOpen(true)}
              onJobCreated={(j) => setJobs((prev) => [j, ...prev])}
              onJobApplied={(jobId) =>
                setJobs((prev) =>
                  prev.map((j) =>
                    j.id === jobId
                      ? { ...j, hasApplied: true, applicationCount: j.applicationCount + 1 }
                      : j,
                  ),
                )
              }
              onOpenProfile={handleOpenProfile}
              onToast={showToast}
            />
          )}

          {/* BOOKMARKS VIEW */}
          {section === 'bookmarks' && (
            <div className="space-y-6">
              <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
                <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  Saved Bookmarks
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Reference code snippets and architecture notes saved for later.
                </p>
              </div>
              {!currentUser ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Sign in with Google to access your saved posts and scripts.
                  </p>
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                  >
                    Sign in with Google
                  </button>
                </div>
              ) : loadingPosts ? (
                <div className="py-8 text-sm text-slate-500">Loading saved posts...</div>
              ) : posts.length === 0 ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    No bookmarks yet.
                  </p>
                  <p className="text-xs text-slate-500">
                    Click Save on any post in the feed to keep it in your reference library.
                  </p>
                </div>
              ) : (
                posts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    currentUser={currentUser}
                    onRequireAuth={() => setAuthModalOpen(true)}
                    onOpenProfile={handleOpenProfile}
                    onSelectTag={(tag) => {
                      setActiveTag(tag);
                      setSection('feed');
                    }}
                    onPostUpdated={(id, patch) => {
                      if (patch.bookmarkedByMe === false) {
                        setPosts((prev) => prev.filter((p) => p.id !== id));
                      } else {
                        setPosts((prev) =>
                          prev.map((p) => (p.id === id ? { ...p, ...patch } : p)),
                        );
                      }
                    }}
                    onPostDeleted={(id) =>
                      setPosts((prev) => prev.filter((p) => p.id !== id))
                    }
                    onToast={showToast}
                  />
                ))
              )}
            </div>
          )}

          {/* NOTIFICATIONS VIEW */}
          {section === 'notifications' && (
            <div className="space-y-5">
              <div className="flex items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                    Notifications
                  </h1>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                    Likes, technical replies, new followers, and job applications.
                  </p>
                </div>
                {currentUser && unreadNotifCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkNotificationsRead}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    <CheckCheck className="w-4 h-4" />
                    Mark all read
                  </button>
                )}
              </div>

              {!currentUser ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Sign in to view your notifications.
                  </p>
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                  >
                    Sign in with Google
                  </button>
                </div>
              ) : notificationsList.length === 0 ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
                  You are all caught up. Activity from peers will appear here.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800">
                  {notificationsList.map((n) => (
                    <div
                      key={n.id}
                      className={`py-4 px-3 flex items-start gap-3 ${
                        n.isRead ? '' : 'bg-blue-50/40 dark:bg-blue-950/20'
                      }`}
                    >
                      <Avatar
                        src={n.actor?.avatarUrl}
                        name={n.actor?.fullName || 'MiningWebs'}
                        size="sm"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-slate-800 dark:text-slate-200">{n.message}</p>
                        <div className="text-xs text-slate-500 mt-1">
                          {formatRelativeTime(n.createdAt)}
                          {!n.isRead && ' · Unread'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MESSAGES VIEW */}
          {section === 'messages' && (
            <MessagesView
              currentUser={currentUser}
              developers={developers}
              initialPartnerId={messagePartnerId}
              onRequireAuth={() => setAuthModalOpen(true)}
              onToast={showToast}
            />
          )}

          {/* PROFILE VIEW */}
          {section === 'profile' && (
            <ProfileView
              username={selectedProfileUsername}
              currentUser={currentUser}
              availableSkills={skillsList}
              onRequireAuth={() => setAuthModalOpen(true)}
              onUserUpdated={(updated) => {
                setCurrentUser(updated);
                setSelectedProfileUsername(updated.username);
                loadWorkspaceData();
              }}
              onOpenProfile={handleOpenProfile}
              onOpenMessagesWith={(partnerId) => {
                setMessagePartnerId(partnerId);
                setSection('messages');
              }}
              onSelectTag={(tag) => {
                setActiveTag(tag);
                setSection('feed');
              }}
              onToast={showToast}
            />
          )}

          {/* ADMIN VIEW */}
          {section === 'admin' && (
            <AdminView
              currentUser={currentUser}
              onRequireAuth={() => setAuthModalOpen(true)}
              onOpenProfile={handleOpenProfile}
              onToast={showToast}
            />
          )}
        </main>

        {/* Right Context Rail (Feed & Explore) */}
        {(section === 'feed' || section === 'explore') && (
          <aside className="hidden xl:block w-72 shrink-0 py-6 space-y-7 border-l border-slate-200 dark:border-slate-800 pl-6">
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search posts, Deluge, devs..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {/* Trending Topics */}
            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Trending Topics
              </h2>
              <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs">
                {TRENDING_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      setActiveTag(activeTag === tag ? '' : tag);
                      setSection('feed');
                    }}
                    className={`cursor-pointer transition-colors ${
                      activeTag === tag
                        ? 'text-blue-600 dark:text-blue-400 font-semibold underline'
                        : 'text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400'
                    }`}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Suggested Developers */}
            <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Zoho & Software Builders
                </h2>
                <button
                  type="button"
                  onClick={() => setSection('explore')}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  See all
                </button>
              </div>
              <div className="space-y-3.5">
                {developers
                  .filter((d) => !currentUser || d.id !== currentUser.id)
                  .slice(0, 4)
                  .map((dev) => (
                    <div key={dev.id} className="flex items-center justify-between gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleOpenProfile(dev.username)}
                        className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                      >
                        <Avatar src={dev.avatarUrl} name={dev.fullName} size="sm" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate flex items-center gap-1">
                            <span className="truncate">{dev.fullName}</span>
                            {dev.isVerified && <VerifiedIcon className="w-3.5 h-3.5" />}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            @{dev.username}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickFollow(dev)}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md cursor-pointer shrink-0 whitespace-nowrap ${
                          dev.isFollowing
                            ? 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                        }`}
                      >
                        {dev.isFollowing ? 'Following' : 'Follow'}
                      </button>
                    </div>
                  ))}
              </div>
            </div>

            {/* Active Communities */}
            <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Communities
                </h2>
                <button
                  type="button"
                  onClick={() => setSection('communities')}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Browse
                </button>
              </div>
              <div className="space-y-2.5">
                {communities.slice(0, 3).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setActiveCommunity(c);
                      setSection('feed');
                    }}
                    className="block w-full text-left group cursor-pointer"
                  >
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
                      {c.name}
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {c.memberCount} members · {c.postCount} posts
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Membership CTA */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                MiningWebs Pro Developer
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Featured portfolios, Deluge template marketplace, and analytics from ₹199/month.
              </p>
              <button
                type="button"
                onClick={() => setMembershipOpen(true)}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Compare plans
              </button>
            </div>
          </aside>
        )}
      </div>

      {/* Compact Mobile Bottom Navigation (<= 56px, well within 15% mobile sticky cap) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-around px-2"
      >
        {(
          [
            { id: 'feed', label: 'Feed', icon: Home },
            { id: 'explore', label: 'Explore', icon: Compass },
            { id: 'communities', label: 'Hubs', icon: Users },
            { id: 'jobs', label: 'Jobs', icon: Briefcase },
            { id: 'messages', label: 'Chat', icon: MessageSquare },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 text-[11px] font-medium cursor-pointer ${
                active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Sign-in Prompt Modal */}
      {authModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          onClick={() => setAuthModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Sign in to MiningWebs
              </h2>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Sign in with your Google account to publish posts and Deluge scripts, follow peers, apply for jobs, and send direct messages.
            </p>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
            >
              Continue with Google
            </button>
          </div>
        </div>
      )}

      {/* New Post Modal */}
      {composerModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setComposerModalOpen(false)}
        >
          <div className="w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <PostComposer
              currentUser={currentUser}
              communities={communities}
              defaultCommunityId={activeCommunity?.id ?? null}
              onRequireAuth={() => {
                setComposerModalOpen(false);
                setAuthModalOpen(true);
              }}
              onPostCreated={(post) => {
                setPosts((prev) => [post, ...prev]);
                setSection('feed');
                showToast('Post published to MiningWebs.');
              }}
              onClose={() => setComposerModalOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Membership Plans Modal */}
      {membershipOpen && (
        <MembershipModal
          currentUser={currentUser}
          onRequireAuth={() => {
            setMembershipOpen(false);
            setAuthModalOpen(true);
          }}
          onUserUpdated={(u) => setCurrentUser(u)}
          onClose={() => setMembershipOpen(false)}
          onToast={showToast}
        />
      )}

      {/* Subtle Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-16 lg:bottom-6 right-4 sm:right-6 z-50 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2.5 text-xs font-medium shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
