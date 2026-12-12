import { useRef, useState } from 'react';
import { Code2, FileText, HelpCircle, Image as ImageIcon, MessageSquareText, X } from 'lucide-react';
import type { CommunityItem, DeveloperProfile, PostItem } from '../types/miningwebs.ts';
import { Avatar } from './Avatar.tsx';
import { authFetch } from '../lib/firebase.ts';

interface PostComposerProps {
  currentUser: DeveloperProfile | null;
  communities: CommunityItem[];
  defaultCommunityId?: number | null;
  onRequireAuth: () => void;
  onPostCreated: (post: PostItem) => void;
  compact?: boolean;
  onClose?: () => void;
}

const POST_TYPES = [
  { id: 'text', label: 'Update', icon: MessageSquareText },
  { id: 'code', label: 'Code Snippet', icon: Code2 },
  { id: 'article', label: 'Article', icon: FileText },
  { id: 'question', label: 'Question', icon: HelpCircle },
] as const;

const LANGUAGES = ['deluge', 'typescript', 'javascript', 'sql', 'python', 'bash', 'json'];

export function PostComposer({
  currentUser,
  communities,
  defaultCommunityId = null,
  onRequireAuth,
  onPostCreated,
  onClose,
}: PostComposerProps) {
  const [postType, setPostType] = useState<'text' | 'code' | 'article' | 'image' | 'question'>('text');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [codeSnippet, setCodeSnippet] = useState('');
  const [codeLanguage, setCodeLanguage] = useState('deluge');
  const [tags, setTags] = useState('');
  const [communityId, setCommunityId] = useState<string>(defaultCommunityId ? String(defaultCommunityId) : '');
  const [mediaUrl, setMediaUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      setError('Image must be under 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMediaUrl(reader.result);
        setError('');
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (!content.trim()) {
      setError('Write a technical update, insight, or question before publishing.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const effectiveType = mediaUrl && postType === 'text' ? 'image' : postType;
      const res = await authFetch('/api/posts', {
        method: 'POST',
        body: JSON.stringify({
          postType: effectiveType,
          title: title.trim(),
          content: content.trim(),
          codeSnippet: postType === 'code' ? codeSnippet : '',
          codeLanguage: postType === 'code' ? codeLanguage : '',
          mediaUrl,
          tags: tags.trim(),
          communityId: communityId ? Number(communityId) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not publish post');
      if (data.post) {
        onPostCreated(data.post);
      }
      setTitle('');
      setContent('');
      setCodeSnippet('');
      setTags('');
      setMediaUrl('');
      setPostType('text');
      onClose?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish post');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
    >
      <div className="flex items-start gap-3">
        <Avatar
          src={currentUser?.avatarUrl}
          name={currentUser?.fullName || 'Guest Developer'}
          size="sm"
        />
        <div className="flex-1 min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {POST_TYPES.map((pt) => {
                const Icon = pt.icon;
                const active = postType === pt.id;
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => setPostType(pt.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {pt.label}
                  </button>
                );
              })}
            </div>

            {onClose && (
              <button
                type="button"
                aria-label="Close composer"
                onClick={onClose}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {(postType === 'article' || postType === 'code' || postType === 'question') && (
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              placeholder={
                postType === 'question'
                  ? 'Question headline (e.g. Best way to handle Zoho CRM API pagination?)'
                  : 'Headline or title'
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          )}

          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={5000}
            placeholder={
              currentUser
                ? 'Share a Zoho Deluge pattern, engineering takeaway, or architecture note...'
                : 'Sign in with Google to share posts, Deluge scripts, and technical insights...'
            }
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
          />

          {postType === 'code' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Code Snippet
                </span>
                <select
                  value={codeLanguage}
                  onChange={(e) => setCodeLanguage(e.target.value)}
                  className="text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-slate-700 dark:text-slate-200 font-mono"
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={5}
                value={codeSnippet}
                onChange={(e) => setCodeSnippet(e.target.value)}
                placeholder="// Paste Deluge, TypeScript, SQL, or Python snippet"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-950 text-slate-100 px-3.5 py-2.5 text-xs font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          )}

          {mediaUrl && (
            <div className="relative rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800">
              <img src={mediaUrl} alt="Attached preview" className="w-full max-h-60 object-cover" />
              <button
                type="button"
                onClick={() => setMediaUrl('')}
                className="absolute top-2 right-2 p-1.5 rounded-lg bg-slate-900/80 text-white hover:bg-slate-900 cursor-pointer"
                aria-label="Remove image"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Tags (comma-separated: zohocrm, deluge, react)"
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <select
              value={communityId}
              onChange={(e) => setCommunityId(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="">Post to Public Feed</option>
              {communities.map((c) => (
                <option key={c.id} value={c.id}>
                  Community: {c.name}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <div className="text-xs text-red-600 dark:text-red-400">{error}</div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <ImageIcon className="w-4 h-4" />
                Attach Image
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              {submitting ? 'Publishing...' : currentUser ? 'Publish Post' : 'Sign in to Post'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
