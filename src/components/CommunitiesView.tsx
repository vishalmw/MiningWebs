import { useState } from 'react';
import { ArrowRight, Plus, Users, X } from 'lucide-react';
import type { CommunityItem, DeveloperProfile } from '../types/miningwebs.ts';
import { ResilientImage } from './Avatar.tsx';
import { authFetch } from '../lib/firebase.ts';

interface CommunitiesViewProps {
  communities: CommunityItem[];
  currentUser: DeveloperProfile | null;
  onRequireAuth: () => void;
  onCommunityCreated: (c: CommunityItem) => void;
  onToggleJoin: (communityId: number, joined: boolean) => void;
  onOpenCommunityFeed: (community: CommunityItem) => void;
  onToast: (msg: string) => void;
}

const CATEGORIES = ['All', 'Zoho Ecosystem', 'Backend & APIs', 'Full-Stack', 'AI & Cloud'];

export function CommunitiesView({
  communities,
  currentUser,
  onRequireAuth,
  onCommunityCreated,
  onToggleJoin,
  onOpenCommunityFeed,
  onToast,
}: CommunitiesViewProps) {
  const [category, setCategory] = useState('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [newCategory, setNewCategory] = useState('Zoho Ecosystem');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const filtered =
    category === 'All' ? communities : communities.filter((c) => c.category === category);

  async function handleJoinToggle(c: CommunityItem) {
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    try {
      const res = await authFetch(`/api/communities/${c.id}/join`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update membership');
      onToggleJoin(c.id, Boolean(data.joined));
      onToast(data.joined ? `Joined ${c.name}.` : `Left ${c.name}.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Action failed.');
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await authFetch('/api/communities', {
        method: 'POST',
        body: JSON.stringify({ name: name.trim(), description: description.trim(), category: newCategory }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create community');
      onCommunityCreated(data.community);
      setName('');
      setDescription('');
      setCreateOpen(false);
      onToast(`Created community "${data.community.name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Creation failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Developer Communities
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Focused technical hubs for Zoho Deluge, Creator widgets, ERP integrations, and modern web engineering.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!currentUser) {
              onRequireAuth();
              return;
            }
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Community
        </button>
      </div>

      {/* Category filter tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              category === cat
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
          <Users className="w-6 h-6 mx-auto text-slate-400" />
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            No communities in this category yet.
          </p>
          <p className="text-xs text-slate-500">Create one to start sharing patterns with peers.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="h-32 w-full overflow-hidden border-b border-slate-200 dark:border-slate-800">
                  <ResilientImage
                    src={c.coverUrl}
                    alt={c.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 space-y-2">
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <span>{c.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{c.memberCount} members</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{c.postCount} posts</span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {c.name}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {c.description}
                  </p>
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onOpenCommunityFeed(c)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
                >
                  Open Discussions
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleJoinToggle(c)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    c.isMember
                      ? 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90'
                  }`}
                >
                  {c.isMember ? 'Joined' : 'Join'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {createOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          onClick={() => setCreateOpen(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Create Community
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && <div className="text-xs text-red-600 dark:text-red-400">{error}</div>}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Community Name
              </label>
              <input
                required
                minLength={3}
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Zoho Catalyst Serverless"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Description
              </label>
              <textarea
                required
                minLength={10}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What topics, scripts, or workflows will members discuss here?"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Creating...' : 'Create Community'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
