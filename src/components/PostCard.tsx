import { useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Flag,
  Heart,
  MessageSquare,
  Send,
  Share2,
  Trash2,
} from 'lucide-react';
import type { CommentItem, DeveloperProfile, PostItem } from '../types/miningwebs.ts';
import { Avatar, ResilientImage, VerifiedIcon, formatRelativeTime } from './Avatar.tsx';
import { apiFetch, authFetch } from '../lib/firebase.ts';

interface PostCardProps {
  post: PostItem;
  currentUser: DeveloperProfile | null;
  onRequireAuth: () => void;
  onOpenProfile: (username: string) => void;
  onSelectTag: (tag: string) => void;
  onPostUpdated: (postId: number, patch: Partial<PostItem>) => void;
  onPostDeleted: (postId: number) => void;
  onToast: (message: string) => void;
}

const POST_TYPE_LABEL: Record<string, string> = {
  text: 'Update',
  code: 'Code Snippet',
  article: 'Technical Article',
  image: 'Media',
  question: 'Discussion',
};

export function PostCard({
  post,
  currentUser,
  onRequireAuth,
  onOpenProfile,
  onSelectTag,
  onPostUpdated,
  onPostDeleted,
  onToast,
}: PostCardProps) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentsList, setCommentsList] = useState<CommentItem[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Spam or promotional noise');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  const canDelete =
    currentUser &&
    (currentUser.id === post.userId || currentUser.role === 'admin' || currentUser.role === 'moderator');

  async function handleLike() {
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    const nextLiked = !post.likedByMe;
    onPostUpdated(post.id, {
      likedByMe: nextLiked,
      likeCount: Math.max(0, post.likeCount + (nextLiked ? 1 : -1)),
    });
    try {
      const res = await authFetch(`/api/posts/${post.id}/like`, { method: 'POST' });
      if (!res.ok) throw new Error('Like failed');
    } catch {
      onPostUpdated(post.id, { likedByMe: post.likedByMe, likeCount: post.likeCount });
    }
  }

  async function handleBookmark() {
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    const nextBookmarked = !post.bookmarkedByMe;
    onPostUpdated(post.id, { bookmarkedByMe: nextBookmarked });
    try {
      const res = await authFetch(`/api/posts/${post.id}/bookmark`, { method: 'POST' });
      if (!res.ok) throw new Error('Bookmark failed');
      onToast(nextBookmarked ? 'Saved to bookmarks.' : 'Removed from bookmarks.');
    } catch {
      onPostUpdated(post.id, { bookmarkedByMe: post.bookmarkedByMe });
    }
  }

  async function handleToggleComments() {
    const nextOpen = !commentsOpen;
    setCommentsOpen(nextOpen);
    if (nextOpen && commentsList.length === 0) {
      setLoadingComments(true);
      try {
        const res = await apiFetch(`/api/posts/${post.id}/comments`);
        const data = await res.json();
        if (res.ok) setCommentsList(data.comments || []);
      } finally {
        setLoadingComments(false);
      }
    }
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (!newComment.trim()) return;
    setPostingComment(true);
    try {
      const res = await authFetch(`/api/posts/${post.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content: newComment.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Comment failed');
      setCommentsList((prev) => [...prev, data.comment]);
      onPostUpdated(post.id, { commentCount: post.commentCount + 1 });
      setNewComment('');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not post comment.');
    } finally {
      setPostingComment(false);
    }
  }

  async function handleDelete() {
    try {
      const res = await authFetch(`/api/posts/${post.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      onPostDeleted(post.id);
      onToast('Post removed.');
    } catch {
      onToast('Could not remove post.');
    }
  }

  async function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    setSubmittingReport(true);
    try {
      const res = await authFetch(`/api/posts/${post.id}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason: reportReason, details: reportDetails }),
      });
      if (!res.ok) throw new Error('Report failed');
      setReportOpen(false);
      setReportDetails('');
      onToast('Report submitted to moderation queue.');
    } catch {
      onToast('Could not submit report.');
    } finally {
      setSubmittingReport(false);
    }
  }

  function handleCopyCode() {
    navigator.clipboard?.writeText(post.codeSnippet);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  }

  function handleShare() {
    const shareText = `${post.title || post.content.slice(0, 80)} — by @${post.author.username} on MiningWebs`;
    navigator.clipboard?.writeText(`${window.location.origin}/#post-${post.id}`);
    onToast(`Link copied: ${shareText.slice(0, 60)}`);
  }

  return (
    <article
      id={`post-${post.id}`}
      className="py-6 border-b border-slate-200 dark:border-slate-800 last:border-b-0"
    >
      {/* Author & clean unboxed metadata row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onOpenProfile(post.author.username)}
            className="cursor-pointer shrink-0"
          >
            <Avatar src={post.author.avatarUrl} name={post.author.fullName} size="md" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => onOpenProfile(post.author.username)}
                className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:underline cursor-pointer truncate"
              >
                {post.author.fullName}
              </button>
              {post.author.isVerified && <VerifiedIcon className="w-4 h-4" />}
              <span className="text-xs text-slate-500 dark:text-slate-400">
                @{post.author.username}
              </span>
            </div>
            <div className="flex items-center flex-wrap gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              <span>{POST_TYPE_LABEL[post.postType] ?? 'Post'}</span>
              <span aria-hidden="true">·</span>
              <span>{formatRelativeTime(post.createdAt)}</span>
              {post.communityName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-700 dark:text-slate-300 font-medium">
                    {post.communityName}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            title="Report post"
            aria-label="Report post"
            onClick={() => {
              if (!currentUser) {
                onRequireAuth();
                return;
              }
              setReportOpen((v) => !v);
            }}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Flag className="w-4 h-4" />
          </button>
          {canDelete && (
            <button
              type="button"
              title="Delete post"
              aria-label="Delete post"
              onClick={handleDelete}
              className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Post body */}
      <div className="mt-3.5 space-y-3">
        {post.title && (
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-50 leading-snug text-balance">
            {post.title}
          </h3>
        )}

        <p className="text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
          {post.content}
        </p>

        {post.codeSnippet && (
          <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950">
            <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 text-xs text-slate-400">
              <span className="font-mono">{post.codeLanguage || 'code'}</span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedCode ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="p-4 text-xs font-mono text-slate-100 overflow-x-auto leading-relaxed">
              <code>{post.codeSnippet}</code>
            </pre>
          </div>
        )}

        {post.mediaUrl && (
          <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
            <ResilientImage
              src={post.mediaUrl}
              alt={post.title || `Media shared by ${post.author.fullName}`}
              className="w-full max-h-[420px] object-cover"
            />
          </div>
        )}

        {post.tags.length > 0 && (
          <div className="flex items-center flex-wrap gap-x-3 gap-y-1 pt-1 text-xs text-blue-700 dark:text-blue-400">
            {post.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectTag(tag)}
                className="hover:underline cursor-pointer"
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Report inline panel */}
      {reportOpen && (
        <form
          onSubmit={handleSubmitReport}
          className="mt-4 p-4 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/20 space-y-3"
        >
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            Report content for moderation review
          </div>
          <select
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-slate-200"
          >
            <option>Spam or promotional noise</option>
            <option>Misleading technical advice or malicious code</option>
            <option>Harassment or unprofessional conduct</option>
            <option>Plagiarized content</option>
          </select>
          <input
            type="text"
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            placeholder="Optional context for moderators..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-slate-200"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingReport}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg cursor-pointer whitespace-nowrap"
            >
              {submittingReport ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      )}

      {/* Action bar */}
      <div className="mt-4 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handleLike}
            className={`inline-flex items-center gap-1.5 py-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              post.likedByMe
                ? 'text-rose-600 dark:text-rose-400 font-semibold'
                : 'hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Heart className={`w-4 h-4 ${post.likedByMe ? 'fill-current' : ''}`} />
            <span className="tabular-nums">{post.likeCount}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleComments}
            className="inline-flex items-center gap-1.5 py-1.5 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <MessageSquare className="w-4 h-4" />
            <span className="tabular-nums">{post.commentCount}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 py-1.5 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Share2 className="w-4 h-4" />
            <span>Share</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleBookmark}
          aria-label={post.bookmarkedByMe ? 'Remove bookmark' : 'Bookmark post'}
          className={`inline-flex items-center gap-1.5 py-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            post.bookmarkedByMe
              ? 'text-blue-600 dark:text-blue-400 font-semibold'
              : 'hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <Bookmark className={`w-4 h-4 ${post.bookmarkedByMe ? 'fill-current' : ''}`} />
          <span>{post.bookmarkedByMe ? 'Saved' : 'Save'}</span>
        </button>
      </div>

      {/* Expandable Comments Section */}
      {commentsOpen && (
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
          {loadingComments ? (
            <div className="text-xs text-slate-500">Loading discussion...</div>
          ) : commentsList.length === 0 ? (
            <div className="text-xs text-slate-500">
              No comments yet. Start the technical discussion below.
            </div>
          ) : (
            <div className="space-y-3">
              {commentsList.map((c) => (
                <div key={c.id} className="flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(c.author.username)}
                    className="cursor-pointer shrink-0"
                  >
                    <Avatar src={c.author.avatarUrl} name={c.author.fullName} size="xs" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => onOpenProfile(c.author.username)}
                        className="font-semibold text-slate-900 dark:text-slate-100 hover:underline cursor-pointer"
                      >
                        {c.author.fullName}
                      </button>
                      {c.author.isVerified && <VerifiedIcon className="w-3.5 h-3.5" />}
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {formatRelativeTime(c.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">
                      {c.content}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleAddComment} className="flex items-center gap-2">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              maxLength={1500}
              placeholder={
                currentUser ? 'Add a technical reply...' : 'Sign in with Google to comment...'
              }
              className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              disabled={postingComment || !newComment.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              Reply
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
