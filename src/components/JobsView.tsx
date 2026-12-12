import { useState } from 'react';
import { Briefcase, CheckCircle2, Plus, Search, X } from 'lucide-react';
import type { DeveloperProfile, JobItem } from '../types/miningwebs.ts';
import { formatRelativeTime } from './Avatar.tsx';
import { authFetch } from '../lib/firebase.ts';

interface JobsViewProps {
  jobs: JobItem[];
  currentUser: DeveloperProfile | null;
  onRequireAuth: () => void;
  onJobCreated: (job: JobItem) => void;
  onJobApplied: (jobId: number) => void;
  onOpenProfile: (username: string) => void;
  onToast: (msg: string) => void;
}

const JOB_TYPES = ['All', 'Full-time', 'Contract', 'Freelance', 'Remote'];

export function JobsView({
  jobs,
  currentUser,
  onRequireAuth,
  onJobCreated,
  onJobApplied,
  onOpenProfile,
  onToast,
}: JobsViewProps) {
  const [filterType, setFilterType] = useState('All');
  const [search, setSearch] = useState('');
  const [postOpen, setPostOpen] = useState(false);
  const [applyingJob, setApplyingJob] = useState<JobItem | null>(null);
  const [coverNote, setCoverNote] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // New job form state
  const [companyName, setCompanyName] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [skillsRequired, setSkillsRequired] = useState('Zoho CRM, Deluge, REST APIs');
  const [location, setLocation] = useState('Bengaluru / Remote');
  const [employmentType, setEmploymentType] = useState<'Full-time' | 'Contract' | 'Freelance' | 'Remote'>('Full-time');
  const [salaryRange, setSalaryRange] = useState('');

  const visibleJobs = jobs.filter((j) => {
    const matchesType = filterType === 'All' || j.employmentType === filterType;
    const term = search.trim().toLowerCase();
    const matchesSearch =
      !term ||
      j.title.toLowerCase().includes(term) ||
      j.companyName.toLowerCase().includes(term) ||
      j.location.toLowerCase().includes(term) ||
      j.skillsRequired.some((s) => s.toLowerCase().includes(term));
    return matchesType && matchesSearch;
  });

  async function handlePublishJob(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await authFetch('/api/jobs', {
        method: 'POST',
        body: JSON.stringify({
          companyName,
          title,
          description,
          skillsRequired,
          location,
          employmentType,
          salaryRange,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not post job');
      onJobCreated(data.job);
      setPostOpen(false);
      setCompanyName('');
      setTitle('');
      setDescription('');
      setSalaryRange('');
      onToast('Job opportunity published.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish job');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    if (!applyingJob || !currentUser) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await authFetch(`/api/jobs/${applyingJob.id}/apply`, {
        method: 'POST',
        body: JSON.stringify({ coverNote, portfolioUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Application failed');
      onJobApplied(applyingJob.id);
      setApplyingJob(null);
      setCoverNote('');
      setPortfolioUrl('');
      onToast(`Application sent to ${applyingJob.companyName}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not apply');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Developer Jobs & Contracts
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Curated Zoho CRM, Creator, Deluge, and full-stack software engineering roles from verified teams.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!currentUser) {
              onRequireAuth();
              return;
            }
            setPostOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Post Job
        </button>
      </div>

      {/* Filter bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {JOB_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilterType(type)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap shrink-0 ${
                filterType === type
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by role, skill, city..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {visibleJobs.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
          <Briefcase className="w-6 h-6 mx-auto text-slate-400" />
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            No matching opportunities found.
          </p>
          <p className="text-xs text-slate-500">Try clearing filters or posting a new role.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
          {visibleJobs.map((job) => (
            <div key={job.id} className="py-5 flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex items-center flex-wrap gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {job.companyName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{job.employmentType}</span>
                  <span aria-hidden="true">·</span>
                  <span>{job.location}</span>
                  {job.salaryRange && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {job.salaryRange}
                      </span>
                    </>
                  )}
                </div>

                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                  {job.title}
                </h2>

                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
                  {job.description}
                </p>

                <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pt-1">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Skills: {job.skillsRequired.join(' / ')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Posted by{' '}
                    <button
                      type="button"
                      onClick={() => onOpenProfile(job.posterUsername)}
                      className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      {job.posterName}
                    </button>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{formatRelativeTime(job.createdAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{job.applicationCount} applicants</span>
                </div>
              </div>

              <div className="shrink-0 flex items-center">
                {job.hasApplied ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    Applied
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!currentUser) {
                        onRequireAuth();
                        return;
                      }
                      setError('');
                      setPortfolioUrl(currentUser.githubUrl || currentUser.websiteUrl || '');
                      setApplyingJob(job);
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    Apply Now
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Post Job Modal */}
      {postOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setPostOpen(false)}
        >
          <form
            onSubmit={handlePublishJob}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Publish Developer Role
              </h3>
              <button
                type="button"
                onClick={() => setPostOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && <div className="text-xs text-red-600">{error}</div>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Company Name
                </label>
                <input
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Employment Type
                </label>
                <select
                  value={employmentType}
                  onChange={(e) => setEmploymentType(e.target.value as typeof employmentType)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="Full-time">Full-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Freelance">Freelance</option>
                  <option value="Remote">Remote</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Role Title
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Zoho Creator & Deluge Engineer"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Location
                </label>
                <input
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Compensation Range
                </label>
                <input
                  value={salaryRange}
                  onChange={(e) => setSalaryRange(e.target.value)}
                  placeholder="e.g. ₹18L – ₹26L / yr"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Required Skills (comma-separated)
              </label>
              <input
                required
                value={skillsRequired}
                onChange={(e) => setSkillsRequired(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Role Description
              </label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPostOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                {submitting ? 'Publishing...' : 'Publish Job'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Apply Modal */}
      {applyingJob && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          onClick={() => setApplyingJob(null)}
        >
          <form
            onSubmit={handleApply}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Apply for {applyingJob.title}
                </h3>
                <p className="text-xs text-slate-500">{applyingJob.companyName}</p>
              </div>
              <button
                type="button"
                onClick={() => setApplyingJob(null)}
                className="p-1 text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && <div className="text-xs text-red-600">{error}</div>}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Cover Note
              </label>
              <textarea
                required
                minLength={5}
                rows={4}
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
                placeholder="Summarize relevant Zoho or engineering systems you have shipped..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                GitHub / Portfolio URL
              </label>
              <input
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://github.com/yourhandle"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setApplyingJob(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Send Application'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
