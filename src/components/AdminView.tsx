import { useEffect, useState } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import type { AdminOverview, DeveloperProfile } from '../types/miningwebs.ts';
import { Avatar, VerifiedIcon, formatRelativeTime } from './Avatar.tsx';
import { authFetch } from '../lib/firebase.ts';

interface AdminViewProps {
  currentUser: DeveloperProfile | null;
  onRequireAuth: () => void;
  onOpenProfile: (username: string) => void;
  onToast: (msg: string) => void;
}

export function AdminView({
  currentUser,
  onRequireAuth,
  onOpenProfile,
  onToast,
}: AdminViewProps) {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'users' | 'reports'>('users');
  const [userSearch, setUserSearch] = useState('');

  async function loadOverview() {
    setLoading(true);
    setError('');
    try {
      const res = await authFetch('/api/admin/overview');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Admin access required.');
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin overview.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (currentUser) {
      loadOverview();
    } else {
      setLoading(false);
    }
  }, [currentUser]);

  if (!currentUser) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
        <ShieldCheck className="w-7 h-7 mx-auto text-slate-400" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          Platform Administration
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Sign in with an administrator account to manage verified developers, moderation reports, and analytics.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  if (loading) {
    return <div className="py-12 text-sm text-slate-500">Loading administration dashboard...</div>;
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 space-y-2">
        <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 text-sm font-semibold">
          <ShieldAlert className="w-5 h-5" />
          Restricted Area
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {error || 'Admin or moderator permissions are required to view this panel.'}
        </p>
      </div>
    );
  }

  async function toggleVerify(user: DeveloperProfile) {
    try {
      const res = await authFetch(`/api/admin/users/${user.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isVerified: !user.isVerified }),
      });
      if (!res.ok) throw new Error('Update failed');
      onToast(user.isVerified ? `Removed verification for @${user.username}.` : `Verified @${user.username}.`);
      loadOverview();
    } catch {
      onToast('Could not update verification status.');
    }
  }

  async function toggleSuspend(user: DeveloperProfile) {
    const nextStatus = user.status === 'active' ? 'suspended' : 'active';
    try {
      const res = await authFetch(`/api/admin/users/${user.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error('Update failed');
      onToast(`Account @${user.username} marked ${nextStatus}.`);
      loadOverview();
    } catch {
      onToast('Could not update account status.');
    }
  }

  async function handleReportAction(reportId: number, action: 'hide_post' | 'dismiss') {
    try {
      const res = await authFetch(`/api/admin/reports/${reportId}`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error('Moderation update failed');
      onToast(action === 'hide_post' ? 'Post hidden and report resolved.' : 'Report dismissed.');
      loadOverview();
    } catch {
      onToast('Could not process report.');
    }
  }

  const filteredUsers = data.users.filter((u) => {
    const term = userSearch.trim().toLowerCase();
    if (!term) return true;
    return (
      u.fullName.toLowerCase().includes(term) ||
      u.username.toLowerCase().includes(term) ||
      u.role.toLowerCase().includes(term)
    );
  });

  const statItems = [
    { label: 'Registered Users', value: data.metrics.totalUsers },
    { label: 'Verified Developers', value: data.metrics.verifiedUsers },
    { label: 'Published Posts', value: data.metrics.totalPosts },
    { label: 'Communities', value: data.metrics.totalCommunities },
    { label: 'Open Jobs', value: data.metrics.totalJobs },
    { label: 'Open Reports', value: data.metrics.openReports },
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Admin & Moderation Console
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Live platform metrics, developer verification, and content moderation queue.
        </p>
      </div>

      {/* Flat structured metrics strip (zero nested card sandwiches) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {statItems.map((s) => (
          <div key={s.label} className="bg-white dark:bg-slate-900 p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">{s.label}</div>
            <div className="text-2xl font-bold text-slate-900 dark:text-slate-50 mt-1 font-mono tabular-nums">
              {s.value}
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
              tab === 'users'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            User Management ({data.users.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('reports')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
              tab === 'reports'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Moderation Queue ({data.reports.length})
          </button>
        </div>

        {tab === 'users' && (
          <input
            type="text"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            placeholder="Search username or role..."
            className="w-full sm:w-60 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
          />
        )}
      </div>

      {tab === 'users' ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-medium">Developer</th>
                <th className="py-3 px-4 font-medium">Role</th>
                <th className="py-3 px-4 font-medium">Plan</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Posts</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => onOpenProfile(u.username)}
                      className="flex items-center gap-2.5 text-left cursor-pointer"
                    >
                      <Avatar src={u.avatarUrl} name={u.fullName} size="xs" />
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1">
                          {u.fullName}
                          {u.isVerified && <VerifiedIcon className="w-3.5 h-3.5" />}
                        </div>
                        <div className="text-slate-500">@{u.username}</div>
                      </div>
                    </button>
                  </td>
                  <td className="py-3 px-4 capitalize text-slate-700 dark:text-slate-300">{u.role}</td>
                  <td className="py-3 px-4 capitalize text-slate-700 dark:text-slate-300">{u.plan}</td>
                  <td className="py-3 px-4">
                    <span
                      className={
                        u.status === 'active'
                          ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                          : 'text-red-600 dark:text-red-400 font-medium'
                      }
                    >
                      {u.status === 'active' ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {u.postCount}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => toggleVerify(u)}
                      className="text-blue-600 dark:text-blue-400 hover:underline font-medium cursor-pointer"
                    >
                      {u.isVerified ? 'Unverify' : 'Verify'}
                    </button>
                    {u.id !== currentUser.id && (
                      <button
                        type="button"
                        onClick={() => toggleSuspend(u)}
                        className="text-slate-600 dark:text-slate-300 hover:text-red-600 font-medium cursor-pointer"
                      >
                        {u.status === 'active' ? 'Suspend' : 'Restore'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
          {data.reports.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Moderation queue is clear. No reported posts pending review.
            </div>
          ) : (
            data.reports.map((r) => (
              <div key={r.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1.5 flex-1">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Reported by @{r.reporterUsername} · {formatRelativeTime(r.createdAt)} · Status:{' '}
                    <span className="font-semibold capitalize text-slate-800 dark:text-slate-200">
                      {r.status}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {r.reason}
                  </div>
                  {r.details && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">{r.details}</p>
                  )}
                  <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-3 mt-2">
                    <span className="font-semibold">@{r.postAuthorUsername}:</span> {r.postContent}
                  </div>
                </div>
                {r.status === 'open' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleReportAction(r.id, 'dismiss')}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      Dismiss
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReportAction(r.id, 'hide_post')}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white cursor-pointer whitespace-nowrap"
                    >
                      Hide Post
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
