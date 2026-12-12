import { useEffect, useState } from 'react';
import {
  Briefcase,
  Edit3,
  ExternalLink,
  Github,
  Linkedin,
  MapPin,
  MessageSquare,
  X,
} from 'lucide-react';
import type { DeveloperProfile, PostItem, SkillItem } from '../types/miningwebs.ts';
import { Avatar, ResilientImage, VerifiedIcon } from './Avatar.tsx';
import { PostCard } from './PostCard.tsx';
import { apiFetch, authFetch } from '../lib/firebase.ts';

interface ProfileViewProps {
  username: string;
  currentUser: DeveloperProfile | null;
  availableSkills: SkillItem[];
  onRequireAuth: () => void;
  onUserUpdated: (user: DeveloperProfile) => void;
  onOpenProfile: (username: string) => void;
  onOpenMessagesWith: (partnerId: number) => void;
  onSelectTag: (tag: string) => void;
  onToast: (msg: string) => void;
}

export function ProfileView({
  username,
  currentUser,
  availableSkills,
  onRequireAuth,
  onUserUpdated,
  onOpenProfile,
  onOpenMessagesWith,
  onSelectTag,
  onToast,
}: ProfileViewProps) {
  const [profile, setProfile] = useState<DeveloperProfile | null>(null);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);

  // Edit form fields
  const [fullName, setFullName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [experienceYears, setExperienceYears] = useState(0);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    apiFetch(`/api/users/${encodeURIComponent(username)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.profile) {
          setProfile(data.profile);
          setPosts(data.posts || []);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [username]);

  const isOwnProfile = Boolean(currentUser && profile && currentUser.id === profile.id);

  function openEditModal() {
    if (!profile) return;
    setFullName(profile.fullName);
    setEditUsername(profile.username);
    setHeadline(profile.headline);
    setBio(profile.bio);
    setLocation(profile.location);
    setWebsiteUrl(profile.websiteUrl);
    setGithubUrl(profile.githubUrl);
    setLinkedinUrl(profile.linkedinUrl);
    setExperienceYears(profile.experienceYears);
    setSelectedSkills(profile.skills);
    setError('');
    setEditOpen(true);
  }

  function toggleSkill(name: string) {
    setSelectedSkills((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : prev.length < 12 ? [...prev, name] : prev,
    );
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await authFetch('/api/users/me', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          username: editUsername,
          headline,
          bio,
          location,
          websiteUrl,
          githubUrl,
          linkedinUrl,
          experienceYears: Number(experienceYears) || 0,
          skills: selectedSkills,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save profile');
      setProfile(data.user);
      onUserUpdated(data.user);
      setEditOpen(false);
      onToast('Developer profile updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleFollow() {
    if (!profile) return;
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    try {
      const res = await authFetch(`/api/users/${profile.id}/follow`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Follow failed');
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              isFollowing: Boolean(data.following),
              followerCount: Math.max(0, prev.followerCount + (data.following ? 1 : -1)),
            }
          : prev,
      );
      onToast(data.following ? `Following ${profile.fullName}.` : `Unfollowed ${profile.fullName}.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Action failed');
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-44 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        <div className="h-24 rounded-xl bg-slate-100 dark:bg-slate-900 animate-pulse" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
          Developer profile not found.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Banner + Identity */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="h-44 w-full overflow-hidden border-b border-slate-200 dark:border-slate-800">
          <ResilientImage
            src={profile.coverUrl || '/src/assets/images/cover_developer_studio_1797096943097.jpg'}
            alt={`${profile.fullName} cover`}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-14 mb-4">
            <Avatar
              src={profile.avatarUrl}
              name={profile.fullName}
              size="xl"
              className="ring-4 ring-white dark:ring-slate-900"
            />

            <div className="flex items-center gap-2 pt-2 sm:pt-0">
              {isOwnProfile ? (
                <button
                  type="button"
                  onClick={openEditModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit Profile & Skills
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (!currentUser) {
                        onRequireAuth();
                        return;
                      }
                      onOpenMessagesWith(profile.id);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Message
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleFollow}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      profile.isFollowing
                        ? 'border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {profile.isFollowing ? 'Following' : 'Follow'}
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                  {profile.fullName}
                </h1>
                {profile.isVerified && <VerifiedIcon className="w-5 h-5" />}
                <span className="text-sm text-slate-500 dark:text-slate-400">
                  @{profile.username}
                </span>
              </div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mt-1">
                {profile.headline}
              </p>
            </div>

            {profile.bio && (
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
                {profile.bio}
              </p>
            )}

            {/* Unboxed metadata row */}
            <div className="flex items-center flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400 pt-1">
              {profile.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {profile.location}
                </span>
              )}
              {profile.experienceYears > 0 && (
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Briefcase className="w-3.5 h-3.5" />
                  {profile.experienceYears} yrs experience
                </span>
              )}
              {profile.githubUrl && (
                <a
                  href={profile.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline"
                >
                  <Github className="w-3.5 h-3.5" />
                  GitHub
                </a>
              )}
              {profile.linkedinUrl && (
                <a
                  href={profile.linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline"
                >
                  <Linkedin className="w-3.5 h-3.5" />
                  LinkedIn
                </a>
              )}
              {profile.websiteUrl && (
                <a
                  href={profile.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Website
                </a>
              )}
            </div>

            {/* Tabular metrics + skills */}
            <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-6 text-xs">
                <div>
                  <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {profile.followerCount}
                  </span>{' '}
                  <span className="text-slate-500">Followers</span>
                </div>
                <div>
                  <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {profile.followingCount}
                  </span>{' '}
                  <span className="text-slate-500">Following</span>
                </div>
                <div>
                  <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {profile.postCount}
                  </span>{' '}
                  <span className="text-slate-500">Posts</span>
                </div>
              </div>

              {profile.skills.length > 0 && (
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  <span className="text-slate-400 mr-1.5">Skills:</span>
                  {profile.skills.join(' · ')}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Authored Posts */}
      <div>
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 pb-3 border-b border-slate-200 dark:border-slate-800">
          Published Posts ({posts.length})
        </h2>
        {posts.length === 0 ? (
          <p className="py-8 text-sm text-slate-500">No published posts yet.</p>
        ) : (
          posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUser={currentUser}
              onRequireAuth={onRequireAuth}
              onOpenProfile={onOpenProfile}
              onSelectTag={onSelectTag}
              onPostUpdated={(id, patch) =>
                setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)))
              }
              onPostDeleted={(id) => setPosts((prev) => prev.filter((p) => p.id !== id))}
              onToast={onToast}
            />
          ))
        )}
      </div>

      {/* Edit Profile Modal */}
      {editOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setEditOpen(false)}
        >
          <form
            onSubmit={handleSaveProfile}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 my-8"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Edit Developer Profile
              </h3>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && <div className="text-xs text-red-600">{error}</div>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Full Name
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Username
                </label>
                <input
                  required
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Professional Headline
              </label>
              <input
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g. Zoho CRM & Deluge Architect · React & Node.js"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Bio
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Location
                </label>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Years of Experience
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  GitHub URL
                </label>
                <input
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  LinkedIn URL
                </label>
                <input
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Website
                </label>
                <input
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                Select Developer Skills ({selectedSkills.length}/12)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {availableSkills.map((sk) => {
                  const active = selectedSkills.includes(sk.name);
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => toggleSkill(sk.name)}
                      className={`px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-blue-600 border-blue-600 text-white font-medium'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {sk.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
