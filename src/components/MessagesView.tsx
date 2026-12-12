import { useEffect, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import type { DeveloperProfile, DirectMessage, MessageThread } from '../types/miningwebs.ts';
import { Avatar, VerifiedIcon, formatRelativeTime } from './Avatar.tsx';
import { authFetch } from '../lib/firebase.ts';

interface MessagesViewProps {
  currentUser: DeveloperProfile | null;
  developers: DeveloperProfile[];
  initialPartnerId?: number | null;
  onRequireAuth: () => void;
  onToast: (msg: string) => void;
}

export function MessagesView({
  currentUser,
  developers,
  initialPartnerId = null,
  onRequireAuth,
  onToast,
}: MessagesViewProps) {
  const [threads, setThreads] = useState<MessageThread[]>([]);
  const [selectedPartnerId, setSelectedPartnerId] = useState<number | null>(initialPartnerId);
  const [messagesList, setMessagesList] = useState<DirectMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loadingThreads, setLoadingThreads] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (initialPartnerId) {
      setSelectedPartnerId(initialPartnerId);
    }
  }, [initialPartnerId]);

  useEffect(() => {
    if (!currentUser) return;
    setLoadingThreads(true);
    authFetch('/api/messages/threads')
      .then((r) => r.json())
      .then((data) => {
        setThreads(data.threads || []);
        if (!selectedPartnerId && data.threads?.length > 0) {
          setSelectedPartnerId(data.threads[0].partner.id);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingThreads(false));
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser || !selectedPartnerId) {
      setMessagesList([]);
      return;
    }
    authFetch(`/api/messages/${selectedPartnerId}`)
      .then((r) => r.json())
      .then((data) => setMessagesList(data.messages || []))
      .catch(() => {});
  }, [currentUser, selectedPartnerId]);

  if (!currentUser) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
        <MessageSquare className="w-7 h-7 mx-auto text-slate-400" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          Direct Developer Messaging
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          Sign in with Google to exchange private technical notes, discuss freelance Zoho engagements, and coordinate with recruiters.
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

  const otherDevs = developers.filter((d) => d.id !== currentUser.id);
  const selectedPartner =
    threads.find((t) => t.partner.id === selectedPartnerId)?.partner ||
    otherDevs.find((d) => d.id === selectedPartnerId) ||
    null;

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPartnerId || !draft.trim()) return;
    setSending(true);
    try {
      const res = await authFetch('/api/messages', {
        method: 'POST',
        body: JSON.stringify({ recipientId: selectedPartnerId, content: draft.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send message');
      setMessagesList((prev) => [...prev, data.message]);
      setDraft('');
      // Refresh thread summary
      const threadsRes = await authFetch('/api/messages/threads');
      if (threadsRes.ok) {
        const td = await threadsRes.json();
        setThreads(td.threads || []);
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Message failed to send.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Direct Messages</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Private conversations stored securely in PostgreSQL.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden min-h-[520px]">
        {/* Left threads + directory list */}
        <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto max-h-[560px]">
          <div className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Conversations
          </div>
          {loadingThreads ? (
            <div className="p-4 text-xs text-slate-500">Loading...</div>
          ) : (
            <>
              {threads.map((t) => {
                const active = selectedPartnerId === t.partner.id;
                return (
                  <button
                    key={t.partner.id}
                    type="button"
                    onClick={() => setSelectedPartnerId(t.partner.id)}
                    className={`w-full px-4 py-3 flex items-start gap-3 text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-50/70 dark:bg-blue-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <Avatar src={t.partner.avatarUrl} name={t.partner.fullName} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {t.partner.fullName}
                        </span>
                        <span className="text-[11px] text-slate-400 shrink-0">
                          {formatRelativeTime(t.lastMessageAt)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {t.lastMessage}
                      </p>
                    </div>
                  </button>
                );
              })}

              <div className="px-4 py-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/60 dark:bg-slate-950/40">
                Start New Chat
              </div>
              {otherDevs
                .filter((d) => !threads.some((t) => t.partner.id === d.id))
                .map((dev) => (
                  <button
                    key={dev.id}
                    type="button"
                    onClick={() => setSelectedPartnerId(dev.id)}
                    className={`w-full px-4 py-3 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                      selectedPartnerId === dev.id
                        ? 'bg-blue-50/70 dark:bg-blue-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <Avatar src={dev.avatarUrl} name={dev.fullName} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate flex items-center gap-1">
                        <span className="truncate">{dev.fullName}</span>
                        {dev.isVerified && <VerifiedIcon className="w-3.5 h-3.5" />}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        @{dev.username}
                      </div>
                    </div>
                  </button>
                ))}
            </>
          )}
        </div>

        {/* Right active thread */}
        <div className="md:col-span-8 flex flex-col justify-between">
          {selectedPartner ? (
            <>
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
                <Avatar src={selectedPartner.avatarUrl} name={selectedPartner.fullName} size="sm" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    {selectedPartner.fullName}
                    {selectedPartner.isVerified && <VerifiedIcon className="w-4 h-4" />}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {selectedPartner.headline}
                  </div>
                </div>
              </div>

              <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[380px]">
                {messagesList.length === 0 ? (
                  <div className="text-center py-12 text-xs text-slate-500">
                    No messages yet. Say hello to {selectedPartner.fullName}.
                  </div>
                ) : (
                  messagesList.map((m) => {
                    const isMine = m.senderId === currentUser.id;
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                            isMine
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {m.content}
                        </div>
                        <span className="text-[11px] text-slate-400 mt-1">
                          {formatRelativeTime(m.createdAt)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={handleSend}
                className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={2000}
                  placeholder={`Message ${selectedPartner.fullName}...`}
                  className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Send className="w-4 h-4" />
                  Send
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-10 text-sm text-slate-500">
              Select a developer on the left to start messaging.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
