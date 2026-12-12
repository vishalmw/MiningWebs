import { useState } from 'react';
import { ChevronLeft, ChevronRight, Code2, Plus, X } from 'lucide-react';
import type { DeveloperProfile, StoryItem } from '../types/miningwebs.ts';
import { Avatar, ResilientImage, VerifiedIcon, formatRelativeTime } from './Avatar.tsx';
import { authFetch } from '../lib/firebase.ts';

interface StoriesBarProps {
  stories: StoryItem[];
  currentUser: DeveloperProfile | null;
  onRequireAuth: () => void;
  onStoryCreated: (story: StoryItem) => void;
  onOpenProfile: (username: string) => void;
}

const THEME_BG: Record<string, string> = {
  cobalt: 'bg-slate-900 text-slate-100',
  slate: 'bg-slate-800 text-slate-100',
  emerald: 'bg-emerald-950 text-emerald-50',
  amber: 'bg-stone-900 text-amber-50',
};

export function StoriesBar({
  stories,
  currentUser,
  onRequireAuth,
  onStoryCreated,
  onOpenProfile,
}: StoriesBarProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [caption, setCaption] = useState('');
  const [codeSnippet, setCodeSnippet] = useState('');
  const [accentTheme, setAccentTheme] = useState<'cobalt' | 'slate' | 'emerald' | 'amber'>('cobalt');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const activeStory = activeIndex !== null ? stories[activeIndex] ?? null : null;

  async function handlePublishStory(e: React.FormEvent) {
    e.preventDefault();
    if (!caption.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await authFetch('/api/stories', {
        method: 'POST',
        body: JSON.stringify({ caption: caption.trim(), codeSnippet: codeSnippet.trim(), accentTheme }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not publish story');
      onStoryCreated(data.story);
      setCaption('');
      setCodeSnippet('');
      setComposerOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish story');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <section aria-label="24-hour developer stories" className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Developer Stories
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            24-hour engineering updates
          </span>
        </div>

        <div className="flex items-stretch gap-3 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              if (!currentUser) {
                onRequireAuth();
                return;
              }
              setComposerOpen(true);
            }}
            className="w-36 shrink-0 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 flex flex-col items-start justify-between text-left hover:border-blue-500 dark:hover:border-blue-400 transition-colors cursor-pointer min-h-[116px]"
          >
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                Share Story
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Quick snippet or note
              </div>
            </div>
          </button>

          {stories.map((story, idx) => (
            <button
              key={story.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className="w-52 shrink-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex flex-col justify-between text-left hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer min-h-[116px]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Avatar src={story.author.avatarUrl} name={story.author.fullName} size="xs" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate flex items-center gap-1">
                    <span className="truncate">{story.author.fullName}</span>
                    {story.author.isVerified && <VerifiedIcon className="w-3.5 h-3.5" />}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {formatRelativeTime(story.createdAt)}
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-2 mt-2.5 leading-relaxed">
                {story.caption}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Story Viewer Modal */}
      {activeStory && activeIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className={`w-full max-w-lg rounded-2xl overflow-hidden border border-slate-700 ${THEME_BG[activeStory.accentTheme] ?? THEME_BG.slate}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <button
                type="button"
                onClick={() => {
                  setActiveIndex(null);
                  onOpenProfile(activeStory.author.username);
                }}
                className="flex items-center gap-3 text-left cursor-pointer"
              >
                <Avatar src={activeStory.author.avatarUrl} name={activeStory.author.fullName} size="sm" />
                <div>
                  <div className="text-sm font-semibold text-white flex items-center gap-1.5">
                    {activeStory.author.fullName}
                    {activeStory.author.isVerified && <VerifiedIcon className="w-3.5 h-3.5" />}
                  </div>
                  <div className="text-xs text-slate-300">
                    @{activeStory.author.username} · {formatRelativeTime(activeStory.createdAt)}
                  </div>
                </div>
              </button>
              <button
                type="button"
                aria-label="Close story"
                onClick={() => setActiveIndex(null)}
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {activeStory.mediaUrl && (
                <ResilientImage
                  src={activeStory.mediaUrl}
                  alt={activeStory.caption}
                  className="w-full h-56 object-cover rounded-xl"
                />
              )}
              <p className="text-base leading-relaxed text-white">{activeStory.caption}</p>
              {activeStory.codeSnippet && (
                <pre className="p-4 rounded-xl bg-black/40 border border-white/10 text-xs font-mono text-slate-100 overflow-x-auto leading-relaxed">
                  <code>{activeStory.codeSnippet}</code>
                </pre>
              )}
            </div>

            <div className="flex items-center justify-between px-5 py-3 border-t border-white/10 text-xs text-slate-300">
              <button
                type="button"
                disabled={activeIndex === 0}
                onClick={() => setActiveIndex(Math.max(0, activeIndex - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg hover:bg-white/10 disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              <span className="tabular-nums">
                {activeIndex + 1} / {stories.length}
              </span>
              <button
                type="button"
                disabled={activeIndex >= stories.length - 1}
                onClick={() => setActiveIndex(Math.min(stories.length - 1, activeIndex + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg hover:bg-white/10 disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Story Modal */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          onClick={() => setComposerOpen(false)}
        >
          <form
            onSubmit={handlePublishStory}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Publish 24-Hour Story
              </h3>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Update Caption
              </label>
              <textarea
                rows={3}
                required
                maxLength={400}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="What are you shipping, debugging, or learning today?"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                <Code2 className="w-3.5 h-3.5" /> Optional Code Snippet
              </label>
              <textarea
                rows={3}
                maxLength={800}
                value={codeSnippet}
                onChange={(e) => setCodeSnippet(e.target.value)}
                placeholder="select id, Deal_Name from Deals limit 50;"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Backdrop Theme
              </span>
              <div className="flex items-center gap-2">
                {(['cobalt', 'slate', 'emerald', 'amber'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setAccentTheme(t)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border capitalize cursor-pointer whitespace-nowrap ${
                      accentTheme === t
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {submitting ? 'Publishing...' : 'Publish Story'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
