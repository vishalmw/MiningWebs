import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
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
import {
  apiFetch,
  authFetch,
  consumeAuthCallbackError,
  signOutAccount,
  subscribeAuth,
  type AuthSessionUser,
} from './lib/auth.ts';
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
import { AuthModal } from './components/AuthModal.tsx';
import {
  HeroAndCapabilitiesSection,
  ProjectInquiryAndFooter,
} from './components/LandingPage.tsx';
import { LegalModal, type LegalDocType } from './components/LegalModal.tsx';

type SectionAnchor = 'overview' | 'feed' | 'communities' | 'jobs' | 'developers' | 'messages';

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

async function readJsonSafe<T = Record<string, unknown>>(res: Response): Promise<T | null> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return null;
  }
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.localStorage.getItem('mw-theme') !== 'light';
  });

  const [activeAnchor, setActiveAnchor] = useState<SectionAnchor>('overview');
  const [feedTab, setFeedTab] = useState<'for-you' | 'following' | 'trending' | 'bookmarks'>(
    'for-you',
  );
  const [activeCommunity, setActiveCommunity] = useState<CommunityItem | null>(null);
  const [activeTag, setActiveTag] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [devSearchQuery, setDevSearchQuery] = useState<string>('');
  const [messagePartnerId, setMessagePartnerId] = useState<number | null>(null);

  const [sessionUser, setSessionUser] = useState<AuthSessionUser | null>(null);
  const [currentUser, setCurrentUser] = useState<DeveloperProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);

  // Overlays / Modals (keep everything on one single scrollable page!)
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [composerModalOpen, setComposerModalOpen] = useState<boolean>(false);
  const [membershipOpen, setMembershipOpen] = useState<boolean>(false);
  const [notificationsOpen, setNotificationsOpen] = useState<boolean>(false);
  const [adminOpen, setAdminOpen] = useState<boolean>(false);
  const [profileModalUsername, setProfileModalUsername] = useState<string | null>(null);
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);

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

  // Track active section while scrolling the single page
  useEffect(() => {
    const ids: SectionAnchor[] = ['overview', 'feed', 'communities', 'jobs', 'developers', 'messages'];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveAnchor(visible[0].target.id as SectionAnchor);
        }
      },
      { rootMargin: '-20% 0px -55% 0px', threshold: [0.1, 0.25, 0.5] },
    );

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const scrollToSection = useCallback((sectionId: string, options?: { tag?: string }) => {
    if (options?.tag) {
      setActiveTag(options.tag);
      setActiveCommunity(null);
      setFeedTab('for-you');
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (
      ['overview', 'feed', 'communities', 'jobs', 'developers', 'messages'].includes(sectionId)
    ) {
      setActiveAnchor(sectionId as SectionAnchor);
    }
  }, []);

  // Auth subscription (Supabase Auth — Google OAuth & Email/Password)
  useEffect(() => {
    const callbackError = consumeAuthCallbackError();
    if (callbackError) {
      setErrorBanner(callbackError);
    }

    const unsub = subscribeAuth(async (user) => {
      setSessionUser(user);
      if (!user) {
        setCurrentUser(null);
        setNotificationsList([]);
        setAuthLoading(false);
        return;
      }
      try {
        const res = await authFetch('/api/me');
        const data = await readJsonSafe<{ user?: DeveloperProfile }>(res);
        if (res.ok && data?.user) {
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
        const d = await readJsonSafe<{ stories?: StoryItem[] }>(storiesRes);
        if (d) setStories(d.stories || []);
      }
      if (commRes.ok) {
        const d = await readJsonSafe<{ communities?: CommunityItem[] }>(commRes);
        if (d) setCommunities(d.communities || []);
      }
      if (jobsRes.ok) {
        const d = await readJsonSafe<{ jobs?: JobItem[] }>(jobsRes);
        if (d) setJobs(d.jobs || []);
      }
      if (usersRes.ok) {
        const d = await readJsonSafe<{ users?: DeveloperProfile[] }>(usersRes);
        if (d) setDevelopers(d.users || []);
      }
      if (skillsRes.ok) {
        const d = await readJsonSafe<{ skills?: SkillItem[] }>(skillsRes);
        if (d) setSkillsList(d.skills || []);
      }
    } catch {
      setErrorBanner('Unable to load community data. Please refresh in a moment.');
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      loadWorkspaceData();
    }
  }, [authLoading, sessionUser, loadWorkspaceData]);

  // Load notifications when authenticated
  const loadNotifications = useCallback(async () => {
    if (!currentUser) return;
    try {
      const res = await authFetch('/api/notifications');
      if (res.ok) {
        const d = await readJsonSafe<{ notifications?: NotificationItem[] }>(res);
        if (d) setNotificationsList(d.notifications || []);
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
    setLoadingPosts(true);
    setErrorBanner('');
    try {
      const params = new URLSearchParams();
      params.set('tab', feedTab);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      if (activeTag) params.set('tag', activeTag);
      if (activeCommunity) {
        params.set('communityId', String(activeCommunity.id));
      }
      const res = await apiFetch(`/api/feed?${params.toString()}`);
      const data = await readJsonSafe<{ posts?: PostItem[]; error?: string }>(res);
      if (!data) {
        throw new Error(
          'API server did not return JSON. Verify Vercel deployment and Supabase DATABASE_URL.',
        );
      }
      if (!res.ok) throw new Error(data.error || 'Could not load feed');
      setPosts(data.posts || []);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to load posts.');
    } finally {
      setLoadingPosts(false);
    }
  }, [feedTab, searchQuery, activeTag, activeCommunity, sessionUser]);

  useEffect(() => {
    if (!authLoading) {
      loadFeed();
    }
  }, [authLoading, loadFeed]);

  async function handleSignOut() {
    await signOutAccount();
    setCurrentUser(null);
    setAdminOpen(false);
    setNotificationsOpen(false);
    showToast('Signed out.');
  }

  async function handleQuickFollow(dev: DeveloperProfile) {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const res = await authFetch(`/api/users/${dev.id}/follow`, { method: 'POST' });
      const data = await readJsonSafe<{ following?: boolean; error?: string }>(res);
      if (!res.ok || !data) throw new Error(data?.error || 'Follow failed');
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
    const term = devSearchQuery.trim().toLowerCase();
    if (!term) return true;
    return (
      d.fullName.toLowerCase().includes(term) ||
      d.username.toLowerCase().includes(term) ||
      d.headline.toLowerCase().includes(term) ||
      d.skills.some((s) => s.toLowerCase().includes(term))
    );
  });

  const topNavItems: { id: SectionAnchor; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'feed', label: 'Feed' },
    { id: 'communities', label: 'Communities' },
    { id: 'jobs', label: 'Jobs' },
    { id: 'messages', label: 'Messages' },
  ];

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-[#0A0A0B] text-zinc-950 dark:text-zinc-100 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-[#0A0A0B]/95 backdrop-blur border-b border-zinc-200 dark:border-zinc-800/90">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => scrollToSection('overview')}
            className="font-display text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Miningwebs.com
          </button>

          {/* Zone 2: 5 clean single-line anchor links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {topNavItems.map((item) => {
              const active = activeAnchor === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'border-amber-500 dark:border-yellow-300 text-zinc-950 dark:text-yellow-300'
                      : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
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
                className="px-4 py-2 text-xs font-semibold text-zinc-950 bg-yellow-300 hover:bg-yellow-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                New Post
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-4 py-2 text-xs font-semibold text-zinc-950 bg-yellow-300 hover:bg-yellow-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Global Error Banner */}
      {errorBanner && (
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-2">
            <span>{errorBanner}</span>
            <button
              type="button"
              onClick={() => setErrorBanner('')}
              className="text-red-500 hover:text-red-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* SINGLE CONTINUOUS PAGE MAIN FLOW */}
      <main className="flex-1">
        {/* 1. HERO + STATS + CAPABILITIES BENTO */}
        <HeroAndCapabilitiesSection
          currentUser={currentUser}
          developersCount={developers.length}
          postsCount={posts.length}
          communitiesCount={communities.length}
          jobsCount={jobs.length}
          onScrollTo={scrollToSection}
          onOpenAuth={() => setAuthModalOpen(true)}
          onToast={showToast}
        />

        {/* Signed-in Account Utility Bar (below hero, keeps header strictly 3-zone) */}
        {currentUser && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-6">
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] px-4 py-3 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar src={currentUser.avatarUrl} name={currentUser.fullName} size="sm" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zinc-950 dark:text-zinc-100 truncate">
                    Signed in as {currentUser.fullName} (@{currentUser.username})
                  </div>
                  <div className="text-[11px] text-zinc-500 truncate">{currentUser.headline}</div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setProfileModalUsername(currentUser.username)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:border-yellow-400 dark:hover:border-yellow-300 cursor-pointer whitespace-nowrap"
                >
                  <UserIcon className="w-3.5 h-3.5" />
                  My Profile
                </button>
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:border-yellow-400 dark:hover:border-yellow-300 cursor-pointer whitespace-nowrap"
                >
                  <Bell className="w-3.5 h-3.5" />
                  Notifications{unreadNotifCount > 0 ? ` (${unreadNotifCount})` : ''}
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setAdminOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:border-yellow-400 dark:hover:border-yellow-300 cursor-pointer whitespace-nowrap"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Admin
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDarkMode((d) => !d)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:border-yellow-400 dark:hover:border-yellow-300 cursor-pointer whitespace-nowrap"
                >
                  {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  {darkMode ? 'Light' : 'Black'}
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. DEVELOPER FEED & CODE STREAM SECTION */}
        <section
          id="feed"
          className="scroll-mt-16 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16 border-t border-zinc-200 dark:border-zinc-900"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-zinc-200 dark:border-zinc-800 mb-8">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-amber-700 dark:text-yellow-300">
                Live Developer Stream
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                Code Snippets, CRM Architecture &amp; Engineering Feed
              </h2>
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search posts, Deluge, CRM, APIs..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-800 bg-white dark:bg-[#121215] text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-yellow-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
            {/* Main Feed Column */}
            <div className="xl:col-span-8 space-y-6 min-w-0">
              {activeCommunity ? (
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-200 dark:border-zinc-800">
                  <div>
                    <div className="text-xs text-amber-700 dark:text-yellow-300 font-medium">
                      Filtered Community · {activeCommunity.category}
                    </div>
                    <h3 className="text-xl font-bold text-zinc-950 dark:text-zinc-50 mt-0.5">
                      {activeCommunity.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveCommunity(null)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
                  >
                    <X className="w-3.5 h-3.5" />
                    Show All Posts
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
                  onOpenProfile={(username) => setProfileModalUsername(username)}
                />
              )}

              <PostComposer
                currentUser={currentUser}
                communities={communities}
                defaultCommunityId={activeCommunity?.id ?? null}
                onRequireAuth={() => setAuthModalOpen(true)}
                onPostCreated={(post) => {
                  setPosts((prev) => [post, ...prev]);
                  showToast('Post published to Miningwebs.com.');
                }}
              />

              {/* Feed Tabs & Active Filters */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-[#121215] border border-zinc-200 dark:border-zinc-800">
                  {(
                    [
                      { id: 'for-you', label: 'For You' },
                      { id: 'following', label: 'Following' },
                      { id: 'trending', label: 'Trending' },
                      { id: 'bookmarks', label: 'Saved' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        if ((t.id === 'following' || t.id === 'bookmarks') && !currentUser) {
                          setAuthModalOpen(true);
                          return;
                        }
                        setFeedTab(t.id);
                      }}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        feedTab === t.id
                          ? 'bg-yellow-300 text-zinc-950'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {(activeTag || searchQuery.trim()) && (
                  <div className="flex items-center gap-2 text-xs">
                    {activeTag && (
                      <button
                        type="button"
                        onClick={() => setActiveTag('')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-yellow-300/20 text-amber-800 dark:text-yellow-300 font-medium cursor-pointer"
                      >
                        #{activeTag} <X className="w-3 h-3" />
                      </button>
                    )}
                    {searchQuery.trim() && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-medium cursor-pointer"
                      >
                        Search: {searchQuery.trim()} <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {loadingPosts ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-36 rounded-xl bg-zinc-200/70 dark:bg-zinc-900 animate-pulse"
                    />
                  ))}
                </div>
              ) : posts.length === 0 ? (
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-10 text-center space-y-2">
                  <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                    No posts match the current filter.
                  </p>
                  <p className="text-xs text-zinc-500">
                    Clear your tag or search filter, or publish a new post above.
                  </p>
                </div>
              ) : (
                <div>
                  {posts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      currentUser={currentUser}
                      onRequireAuth={() => setAuthModalOpen(true)}
                      onOpenProfile={(username) => setProfileModalUsername(username)}
                      onSelectTag={(tag) => setActiveTag(tag)}
                      onPostUpdated={(id, patch) => {
                        if (feedTab === 'bookmarks' && patch.bookmarkedByMe === false) {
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
                  ))}
                </div>
              )}
            </div>

            {/* Right Context Rail for Feed */}
            <aside className="xl:col-span-4 space-y-7 xl:border-l border-zinc-200 dark:border-zinc-800 xl:pl-8">
              {/* Trending Topics */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                  Trending Topics
                </h3>
                <div className="flex flex-wrap gap-x-3.5 gap-y-2 text-xs">
                  {TRENDING_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setActiveTag(activeTag === tag ? '' : tag)}
                      className={`cursor-pointer transition-colors ${
                        activeTag === tag
                          ? 'text-amber-700 dark:text-yellow-300 font-semibold underline'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-amber-700 dark:hover:text-yellow-300'
                      }`}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Active Communities Quick Jump */}
              <div className="space-y-3 pt-5 border-t border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                    Top Communities
                  </h3>
                  <button
                    type="button"
                    onClick={() => scrollToSection('communities')}
                    className="text-xs text-amber-700 dark:text-yellow-300 hover:underline cursor-pointer"
                  >
                    See all
                  </button>
                </div>
                <div className="space-y-3">
                  {communities.slice(0, 4).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setActiveCommunity(c);
                        setFeedTab('for-you');
                      }}
                      className="block w-full text-left group cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 group-hover:text-amber-700 dark:group-hover:text-yellow-300 truncate">
                        {c.name}
                      </div>
                      <div className="text-[11px] text-zinc-500 tabular-nums">
                        {c.memberCount} members · {c.postCount} posts
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Membership & Theme Quick Controls */}
              <div className="space-y-3 pt-5 border-t border-zinc-200 dark:border-zinc-800">
                <div className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                  Miningwebs.com Pro &amp; Recruiter
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  Featured CRM &amp; SaaS developer portfolios, Deluge blueprint packs, and verified hiring tools from
                  ₹199/month.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setMembershipOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-yellow-300 hover:underline cursor-pointer"
                  >
                    <Crown className="w-3.5 h-3.5" />
                    Compare plans
                  </button>
                  <span className="text-zinc-500" aria-hidden="true">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => setDarkMode((d) => !d)}
                    className="text-xs text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-200 cursor-pointer"
                  >
                    {darkMode ? 'Light mode' : 'Black & Yellow mode'}
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </section>

        {/* 3. COMMUNITIES SECTION */}
        <section
          id="communities"
          className="scroll-mt-16 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16 border-t border-zinc-200 dark:border-zinc-900"
        >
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
              setFeedTab('for-you');
              scrollToSection('feed');
            }}
            onToast={showToast}
          />
        </section>

        {/* 4. JOBS & FREELANCE BOARD SECTION */}
        <section
          id="jobs"
          className="scroll-mt-16 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16 border-t border-zinc-200 dark:border-zinc-900"
        >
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
            onOpenProfile={(username) => setProfileModalUsername(username)}
            onToast={showToast}
          />
        </section>

        {/* 5. VERIFIED DEVELOPERS DIRECTORY SECTION */}
        <section
          id="developers"
          className="scroll-mt-16 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16 border-t border-zinc-200 dark:border-zinc-900"
        >
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-5">
              <div>
                <div className="text-xs font-medium text-amber-700 dark:text-yellow-300">
                  Developer Directory
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 dark:text-zinc-50 mt-1">
                  Verified Coders, CRM Architects &amp; SaaS Builders
                </h2>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={devSearchQuery}
                  onChange={(e) => setDevSearchQuery(e.target.value)}
                  placeholder="Search name, @handle, skill..."
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-800 bg-white dark:bg-[#121215] text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-yellow-300"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredDevelopers.map((dev) => (
                <div
                  key={dev.id}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => setProfileModalUsername(dev.username)}
                      className="cursor-pointer shrink-0"
                    >
                      <Avatar src={dev.avatarUrl} name={dev.fullName} size="lg" />
                    </button>
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setProfileModalUsername(dev.username)}
                          className="text-base font-bold text-zinc-950 dark:text-zinc-50 hover:text-amber-700 dark:hover:text-yellow-300 cursor-pointer"
                        >
                          {dev.fullName}
                        </button>
                        {dev.isVerified && <VerifiedIcon className="w-4 h-4" />}
                        <span className="text-xs text-zinc-500">@{dev.username}</span>
                      </div>
                      <p className="text-sm text-zinc-700 dark:text-zinc-300">{dev.headline}</p>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center flex-wrap gap-1.5">
                        {dev.location && <span>{dev.location}</span>}
                        {dev.location && <span aria-hidden="true">·</span>}
                        <span className="tabular-nums">{dev.followerCount} followers</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{dev.postCount} posts</span>
                      </div>
                      {dev.skills.length > 0 && (
                        <div className="text-xs text-zinc-500 dark:text-zinc-400 pt-1">
                          {dev.skills.join(' · ')}
                        </div>
                      )}
                    </div>
                  </div>

                  {(!currentUser || currentUser.id !== dev.id) && (
                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-200 dark:border-zinc-800/80">
                      <button
                        type="button"
                        onClick={() => {
                          if (!currentUser) {
                            setAuthModalOpen(true);
                            return;
                          }
                          setMessagePartnerId(dev.id);
                          scrollToSection('messages');
                        }}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:border-yellow-400 dark:hover:border-yellow-300 cursor-pointer whitespace-nowrap"
                      >
                        Message
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickFollow(dev)}
                        className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                          dev.isFollowing
                            ? 'border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200'
                            : 'bg-yellow-300 hover:bg-yellow-200 text-zinc-950'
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
        </section>

        {/* 6. DIRECT MESSAGES SECTION */}
        <section
          id="messages"
          className="scroll-mt-16 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16 border-t border-zinc-200 dark:border-zinc-900"
        >
          <MessagesView
            currentUser={currentUser}
            developers={developers}
            initialPartnerId={messagePartnerId}
            onRequireAuth={() => setAuthModalOpen(true)}
            onToast={showToast}
          />
        </section>

        {/* 7. PROJECT INQUIRY + QUIET FOOTER WITH PRIVACY & TERMS POLICIES */}
        <ProjectInquiryAndFooter
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onScrollTo={scrollToSection}
          onOpenAuth={() => setAuthModalOpen(true)}
          onOpenMembership={() => setMembershipOpen(true)}
          onOpenLegal={(doc) => setLegalDoc(doc)}
          onToast={showToast}
        />
      </main>

      {/* Compact Mobile Bottom Navigation (<= 56px, smooth-scrolls single page) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white dark:bg-[#0A0A0B] border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-around px-2"
      >
        {(
          [
            { id: 'overview', label: 'Home', icon: Home },
            { id: 'feed', label: 'Feed', icon: Compass },
            { id: 'communities', label: 'Hubs', icon: Users },
            { id: 'jobs', label: 'Jobs', icon: Briefcase },
            { id: 'messages', label: 'Chat', icon: MessageSquare },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = activeAnchor === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 text-[11px] font-medium cursor-pointer ${
                active ? 'text-amber-700 dark:text-yellow-300' : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* MODAL OVERLAYS (keep entire site single-page without route jumps) */}
      {authModalOpen && (
        <AuthModal
          onClose={() => setAuthModalOpen(false)}
          onSuccess={(msg) => showToast(msg)}
        />
      )}

      {composerModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto"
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
                setComposerModalOpen(false);
                scrollToSection('feed');
                showToast('Post published to Miningwebs.com.');
              }}
              onClose={() => setComposerModalOpen(false)}
            />
          </div>
        </div>
      )}

      {profileModalUsername && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setProfileModalUsername(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 p-6 relative"
          >
            <button
              type="button"
              onClick={() => setProfileModalUsername(null)}
              aria-label="Close developer profile"
              className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-yellow-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <ProfileView
              username={profileModalUsername}
              currentUser={currentUser}
              availableSkills={skillsList}
              onRequireAuth={() => {
                setProfileModalUsername(null);
                setAuthModalOpen(true);
              }}
              onUserUpdated={(updated) => {
                setCurrentUser(updated);
                setProfileModalUsername(updated.username);
                loadWorkspaceData();
              }}
              onOpenProfile={(u) => setProfileModalUsername(u)}
              onOpenMessagesWith={(partnerId) => {
                setProfileModalUsername(null);
                setMessagePartnerId(partnerId);
                scrollToSection('messages');
              }}
              onSelectTag={(tag) => {
                setProfileModalUsername(null);
                scrollToSection('feed', { tag });
              }}
              onToast={showToast}
            />
          </div>
        </div>
      )}

      {notificationsOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setNotificationsOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[80vh] flex flex-col rounded-2xl bg-white dark:bg-[#121215] border border-zinc-200 dark:border-zinc-800 overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-100">Notifications</h2>
              <div className="flex items-center gap-3">
                {unreadNotifCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkNotificationsRead}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-yellow-300 hover:underline cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(false)}
                  aria-label="Close notifications"
                  className="p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-zinc-200 dark:divide-zinc-800">
              {notificationsList.length === 0 ? (
                <div className="p-8 text-center text-xs text-zinc-500">
                  You are all caught up. Activity from peers will appear here.
                </div>
              ) : (
                notificationsList.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 flex items-start gap-3 ${
                      n.isRead ? '' : 'bg-yellow-300/10'
                    }`}
                  >
                    <Avatar
                      src={n.actor?.avatarUrl}
                      name={n.actor?.fullName || 'Miningwebs.com'}
                      size="sm"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-zinc-800 dark:text-zinc-200">{n.message}</p>
                      <div className="text-[11px] text-zinc-500 mt-1">
                        {formatRelativeTime(n.createdAt)}
                        {!n.isRead && ' · Unread'}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {adminOpen && isAdmin && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setAdminOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[88vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 p-6 relative"
          >
            <button
              type="button"
              onClick={() => setAdminOpen(false)}
              aria-label="Close admin console"
              className="absolute top-4 right-4 p-2 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-yellow-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <AdminView
              currentUser={currentUser}
              onRequireAuth={() => setAuthModalOpen(true)}
              onOpenProfile={(u) => {
                setAdminOpen(false);
                setProfileModalUsername(u);
              }}
              onToast={showToast}
            />
          </div>
        </div>
      )}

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

      {legalDoc && (
        <LegalModal
          activeDoc={legalDoc}
          onChangeDoc={(doc) => setLegalDoc(doc)}
          onClose={() => setLegalDoc(null)}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-16 lg:bottom-6 right-4 sm:right-6 z-50 rounded-lg bg-yellow-300 text-zinc-950 px-4 py-2.5 text-xs font-semibold shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
