import { useState } from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import type {
  CommunityItem,
  DeveloperProfile,
  JobItem,
  PostItem,
} from '../types/miningwebs.ts';
import type { LegalDocType } from './LegalModal.tsx';

const HERO_STUDIO_IMAGE = '/src/assets/images/hero_miningwebs_studio_1797104554544.jpg';
const BENTO_CRM_IMAGE = '/src/assets/images/bento_crm_saas_workspace_1797104554228.jpg';

const SAMPLE_CRM_CODE = `// Zoho CRM + SaaS Webhook Idempotent Sync (Deluge / TypeScript)
async function syncDealToLedger(dealId: string, payload: DealPayload) {
  const key = \`crm-deal-\${dealId}-\${payload.stage}\`;
  const existing = await db.query('SELECT id FROM sync_log WHERE key = $1', [key]);
  if (existing.rowCount) return { status: 'deduplicated' };

  await zohoBooks.createInvoice({ customerId: payload.accountId, amount: payload.amount });
  await db.query('INSERT INTO sync_log (key) VALUES ($1)', [key]);
  return { status: 'synced' };
}`;

interface HeroAndCapabilitiesProps {
  currentUser: DeveloperProfile | null;
  developersCount: number;
  postsCount: number;
  communitiesCount: number;
  jobsCount: number;
  onScrollTo: (sectionId: string, options?: { tag?: string }) => void;
  onOpenAuth: () => void;
  onToast: (msg: string) => void;
}

export function HeroAndCapabilitiesSection({
  currentUser,
  developersCount,
  postsCount,
  communitiesCount,
  jobsCount,
  onScrollTo,
  onOpenAuth,
  onToast,
}: HeroAndCapabilitiesProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [bentoImgFailed, setBentoImgFailed] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  function handleCopySample() {
    navigator.clipboard?.writeText(SAMPLE_CRM_CODE).catch(() => {});
    setCopiedCode(true);
    onToast('Code snippet copied to clipboard.');
    setTimeout(() => setCopiedCode(false), 2000);
  }

  return (
    <div id="overview" className="scroll-mt-16">
      {/* SECTION 1: HERO PROPOSITION (2-column balanced split) */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-8">
            <div className="space-y-6">
              <div className="flex items-center flex-wrap gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                <span className="text-amber-700 dark:text-yellow-300 font-semibold">Miningwebs.com</span>
                <span aria-hidden="true">·</span>
                <span>Coders</span>
                <span aria-hidden="true">·</span>
                <span>SaaS Solutions</span>
                <span aria-hidden="true">·</span>
                <span>CRM</span>
                <span aria-hidden="true">·</span>
                <span>Jobs &amp; Freelance</span>
              </div>

              <h1
                className="font-display font-bold tracking-tight text-zinc-950 dark:text-zinc-50 leading-[1.06]"
                style={{ fontSize: 'clamp(2.35rem, 4.1vw, 3.85rem)', textWrap: 'balance' }}
              >
                Where coders architect CRM systems, ship SaaS, and land high-impact roles.
              </h1>

              <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-[60ch]">
                Miningwebs.com brings software engineers, Zoho CRM &amp; Deluge specialists, SaaS builders, and hiring
                teams together on one continuous workspace for production code, freelance engagements, and full-time
                engineering careers.
              </p>
            </div>

            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => (currentUser ? onScrollTo('feed') : onOpenAuth())}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg bg-yellow-300 hover:bg-yellow-200 text-zinc-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>{currentUser ? 'Jump to Developer Feed' : 'Join Miningwebs.com'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onScrollTo('jobs')}
                  className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-semibold text-zinc-800 dark:text-zinc-200 hover:text-amber-700 dark:hover:text-yellow-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Browse Jobs &amp; Freelance</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-zinc-500 dark:text-zinc-500 pt-2 border-t border-zinc-200 dark:border-zinc-800/90">
                Built for Zoho CRM · Deluge · Zoho Creator · Zoho Books · React · TypeScript · Node.js · PostgreSQL
              </p>
            </div>
          </div>

          {/* Right Focal Carrier (16:9 Architectural Studio Photograph) */}
          <div className="lg:col-span-6 flex">
            <div className="w-full rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-900 relative min-h-[300px] lg:min-h-[420px]">
              {!heroImgFailed ? (
                <img
                  src={HERO_STUDIO_IMAGE}
                  alt="Software engineer building CRM workflows and SaaS code in a dark studio with warm yellow lighting"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full lg:h-full object-cover"
                />
              ) : (
                <div className="w-full h-full min-h-[340px] flex flex-col justify-end p-8 bg-gradient-to-br from-zinc-950 via-zinc-900 to-yellow-950/40">
                  <div className="text-xs font-mono text-yellow-300">Miningwebs.com Studio</div>
                  <div className="text-xl font-bold text-zinc-100 mt-1">
                    CRM Architecture &amp; SaaS Engineering Workspace
                  </div>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-6 py-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-200">
                  <span className="font-semibold text-yellow-300">All-in-One Developer Platform</span>
                  <span className="text-zinc-300">CRM Automation · SaaS Systems · Direct Hiring</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Live Platform Strip */}
        <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 border-y border-zinc-200 dark:border-zinc-800 divide-y lg:divide-y-0 lg:divide-x divide-zinc-200 dark:divide-zinc-800">
          {[
            {
              value: developersCount || 4,
              label: 'Verified Engineers & Architects',
              action: () => onScrollTo('developers'),
            },
            {
              value: postsCount || 4,
              label: 'Published Code & CRM Guides',
              action: () => onScrollTo('feed'),
            },
            {
              value: communitiesCount || 4,
              label: 'Technical Communities',
              action: () => onScrollTo('communities'),
            },
            {
              value: jobsCount || 3,
              label: 'Open Jobs & Freelance Briefs',
              action: () => onScrollTo('jobs'),
            },
          ].map((stat) => (
            <button
              key={stat.label}
              type="button"
              onClick={stat.action}
              className="py-6 px-4 sm:px-6 text-left hover:bg-zinc-100/70 dark:hover:bg-zinc-900/60 transition-colors cursor-pointer group"
            >
              <div className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-zinc-950 dark:text-yellow-300">
                {stat.value}
              </div>
              <div className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mt-1 group-hover:text-zinc-950 dark:group-hover:text-zinc-100 transition-colors">
                {stat.label}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* SECTION 2: CORE CAPABILITIES (Asymmetric Bento Grid — 01. to 04.) */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16 border-t border-zinc-200 dark:border-zinc-900">
        <div className="max-w-2xl space-y-3 mb-10">
          <div className="text-xs font-medium text-amber-700 dark:text-yellow-300">
            Platform Pillars
          </div>
          <h2
            className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
            style={{ textWrap: 'balance' }}
          >
            Built for practical engineering work—from CRM pipelines to SaaS scale.
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Scroll down to publish code, join communities, apply to freelance or full-time roles, and message peers—all
            without leaving the page.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 01. CRM & Zoho Architecture (Marquee col-span-2) */}
          <div className="lg:col-span-2 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] overflow-hidden grid grid-cols-1 md:grid-cols-12">
            <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="font-mono text-xs font-semibold text-amber-700 dark:text-yellow-300">
                  01. CRM &amp; Enterprise Automation
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50">
                  Zoho CRM, Deluge &amp; Multi-App Blueprints
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Solve complex COQL queries, Zoho Creator widgets, Zoho Books inventory ledgers, and bi-directional
                  ERP webhooks with architects deploying them in production.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onScrollTo('feed', { tag: 'zohocrm' })}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-950 dark:text-yellow-300 hover:underline cursor-pointer self-start whitespace-nowrap"
              >
                <span>Filter CRM Discussions</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="md:col-span-6 min-h-[230px] bg-zinc-900 border-t md:border-t-0 md:border-l border-zinc-200 dark:border-zinc-800">
              {!bentoImgFailed ? (
                <img
                  src={BENTO_CRM_IMAGE}
                  alt="SaaS CRM dashboard and system architecture notebook on dark concrete surface with light yellow lighting"
                  referrerPolicy="no-referrer"
                  onError={() => setBentoImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full min-h-[230px] flex items-center justify-center p-6 bg-zinc-950 text-xs font-mono text-yellow-300">
                  CRM &amp; SaaS Pipeline Architecture
                </div>
              )}
            </div>
          </div>

          {/* 02. SaaS Solutions */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="font-mono text-xs font-semibold text-amber-700 dark:text-yellow-300">
                02. SaaS Solutions
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50">
                Full-Stack Product &amp; API Engineering
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Design resilient multi-tenant databases, PostgreSQL schemas, React frontends, and OAuth integrations
                with focused developer communities.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onScrollTo('communities')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-950 dark:text-yellow-300 hover:underline cursor-pointer self-start whitespace-nowrap"
            >
              <span>Explore Communities</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* 03. Jobs & Freelance */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="font-mono text-xs font-semibold text-amber-700 dark:text-yellow-300">
                03. Jobs &amp; Freelance
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50">
                Direct Full-Time, Remote &amp; Contract Hiring
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Apply directly with your developer profile and portfolio—or publish a hiring brief for CRM specialists,
                freelance backend coders, and senior full-stack engineers.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onScrollTo('jobs')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-950 dark:text-yellow-300 hover:underline cursor-pointer self-start whitespace-nowrap"
            >
              <span>View Jobs &amp; Freelance</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* 04. Code Snippets & Technical Feed */}
          <div className="lg:col-span-2 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-5 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="font-mono text-xs font-semibold text-amber-700 dark:text-yellow-300">
                  04. Coder Knowledge Base
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50">
                  Copy-Ready Scripts &amp; Peer Code Reviews
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Publish runnable Deluge, TypeScript, SQL, and webhook handlers with syntax formatting, bookmarks, and
                  direct peer feedback.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onScrollTo('feed')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-950 dark:text-yellow-300 hover:underline cursor-pointer self-start whitespace-nowrap"
              >
                <span>Go to Live Feed</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="md:col-span-7 rounded-xl border border-zinc-800 bg-[#0A0A0B] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-zinc-800 flex items-center justify-between text-xs text-zinc-400">
                <span className="font-mono">crm-ledger-sync.ts</span>
                <button
                  type="button"
                  onClick={handleCopySample}
                  className="inline-flex items-center gap-1.5 text-yellow-300 hover:text-yellow-200 font-medium cursor-pointer whitespace-nowrap"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="p-4 text-xs font-mono text-zinc-200 overflow-x-auto leading-relaxed">
                <code>{SAMPLE_CRM_CODE}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

interface ProjectInquiryAndFooterProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onScrollTo: (sectionId: string, options?: { tag?: string }) => void;
  onOpenAuth: () => void;
  onOpenMembership: () => void;
  onOpenLegal: (doc: LegalDocType) => void;
  onToast: (msg: string) => void;
}

export function ProjectInquiryAndFooter({
  darkMode,
  onToggleDarkMode,
  onScrollTo,
  onOpenAuth,
  onOpenMembership,
  onOpenLegal,
  onToast,
}: ProjectInquiryAndFooterProps) {
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryEmail, setInquiryEmail] = useState('');
  const [inquiryTrack, setInquiryTrack] = useState('CRM Implementation');
  const [inquirySummary, setInquirySummary] = useState('');
  const [inquiryError, setInquiryError] = useState('');
  const [inquirySubmitted, setInquirySubmitted] = useState(false);

  function handleInquirySubmit(e: React.FormEvent) {
    e.preventDefault();
    setInquiryError('');
    const cleanName = inquiryName.trim();
    const cleanEmail = inquiryEmail.trim();
    const cleanSummary = inquirySummary.trim();

    if (cleanName.length < 2) {
      setInquiryError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setInquiryError('Please enter a valid work email address.');
      return;
    }
    if (cleanSummary.length < 15) {
      setInquiryError('Please share at least a short sentence about your CRM, SaaS, or hiring need.');
      return;
    }

    setInquirySubmitted(true);
    onToast('Project brief received. Our Miningwebs.com team will follow up shortly.');
  }

  return (
    <>
      {/* PROJECT / FREELANCE / HIRING INQUIRY */}
      <section
        id="contact"
        className="scroll-mt-16 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16 border-t border-zinc-200 dark:border-zinc-900"
      >
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="text-xs font-medium text-amber-700 dark:text-yellow-300">
              Start a Project or Hire Talent
            </div>
            <h2
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
              style={{ textWrap: 'balance' }}
            >
              Need a CRM architect, SaaS engineering partner, or freelance coder?
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Share your scope and technical stack. Connect directly with verified Zoho CRM consultants, Deluge
              engineers, and full-stack SaaS developers on Miningwebs.com.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-zinc-500 dark:text-zinc-400">
              <button
                type="button"
                onClick={onOpenMembership}
                className="font-semibold text-zinc-900 dark:text-yellow-300 hover:underline cursor-pointer"
              >
                View Membership &amp; Recruiter Plans →
              </button>
              <span aria-hidden="true">·</span>
              <a
                href="mailto:vishal07252@gmail.com"
                className="hover:text-zinc-900 dark:hover:text-zinc-200"
              >
                vishal07252@gmail.com
              </a>
            </div>
          </div>

          <div className="lg:col-span-7">
            {inquirySubmitted ? (
              <div className="rounded-xl border border-yellow-400/40 bg-yellow-50 dark:bg-yellow-300/10 p-6 space-y-3">
                <div className="text-base font-bold text-zinc-950 dark:text-yellow-300">
                  Inquiry submitted for {inquiryTrack}
                </div>
                <p className="text-sm text-zinc-700 dark:text-zinc-300">
                  Thank you, {inquiryName}. We recorded your project brief for {inquiryEmail}. You can also publish
                  this role directly to the Jobs Board above or message verified engineers right away.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onScrollTo('jobs')}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-yellow-300 hover:bg-yellow-200 text-zinc-950 cursor-pointer whitespace-nowrap"
                  >
                    Go to Jobs Board
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInquirySubmitted(false);
                      setInquiryName('');
                      setInquiryEmail('');
                      setInquirySummary('');
                    }}
                    className="px-4 py-2 text-xs font-semibold rounded-lg border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
                  >
                    Send Another Brief
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleInquirySubmit} className="space-y-4">
                {inquiryError && (
                  <div className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                    {inquiryError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={inquiryName}
                      onChange={(e) => setInquiryName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-yellow-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                      Work Email
                    </label>
                    <input
                      type="email"
                      required
                      value={inquiryEmail}
                      onChange={(e) => setInquiryEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-yellow-300"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Service or Hiring Track
                  </label>
                  <div className="flex flex-wrap gap-1.5 p-1 rounded-lg bg-zinc-100 dark:bg-[#0A0A0B] border border-zinc-200 dark:border-zinc-800">
                    {[
                      'CRM Implementation',
                      'SaaS Engineering',
                      'Hire Freelancer',
                      'Full-Time Role',
                    ].map((track) => (
                      <button
                        key={track}
                        type="button"
                        onClick={() => setInquiryTrack(track)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          inquiryTrack === track
                            ? 'bg-yellow-300 text-zinc-950'
                            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
                        }`}
                      >
                        {track}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Project or Role Summary
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={inquirySummary}
                    onChange={(e) => setInquirySummary(e.target.value)}
                    placeholder="Briefly describe your CRM workflow, SaaS architecture, timeline, or hiring requirements..."
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-yellow-300 resize-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-zinc-500">
                    Protected under our{' '}
                    <button
                      type="button"
                      onClick={() => onOpenLegal('privacy')}
                      className="underline hover:text-zinc-900 dark:hover:text-yellow-300 cursor-pointer"
                    >
                      Privacy Policy
                    </button>
                    .
                  </span>
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-yellow-300 hover:bg-yellow-200 text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Submit Project Brief
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* QUIET AUTHORITATIVE FOOTER WITH PRIVACY POLICY & TERMS POLICY */}
      <footer className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#070708] pb-16 lg:pb-0">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-zinc-200 dark:border-zinc-800/80">
            {/* Brand Info */}
            <div className="md:col-span-5 space-y-3">
              <div className="font-display text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                Miningwebs.com
              </div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-sm leading-relaxed">
                Single-page developer network for software coders, Zoho CRM &amp; Deluge architects, SaaS builders,
                freelancers, and hiring teams.
              </p>
              <div className="text-xs text-zinc-500 pt-1">
                Contact:{' '}
                <a
                  href="mailto:vishal07252@gmail.com"
                  className="text-zinc-800 dark:text-yellow-300 hover:underline"
                >
                  vishal07252@gmail.com
                </a>
              </div>
            </div>

            {/* Platform Sections */}
            <div className="md:col-span-2 space-y-3">
              <div className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                Sections
              </div>
              <ul className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollTo('overview')}
                    className="hover:text-zinc-950 dark:hover:text-yellow-300 cursor-pointer"
                  >
                    Overview
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollTo('feed')}
                    className="hover:text-zinc-950 dark:hover:text-yellow-300 cursor-pointer"
                  >
                    Developer Feed
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollTo('communities')}
                    className="hover:text-zinc-950 dark:hover:text-yellow-300 cursor-pointer"
                  >
                    Communities
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollTo('jobs')}
                    className="hover:text-zinc-950 dark:hover:text-yellow-300 cursor-pointer"
                  >
                    Jobs &amp; Freelance
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollTo('developers')}
                    className="hover:text-zinc-950 dark:hover:text-yellow-300 cursor-pointer"
                  >
                    Developers
                  </button>
                </li>
              </ul>
            </div>

            {/* Solutions Links */}
            <div className="md:col-span-2 space-y-3">
              <div className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                Solutions
              </div>
              <ul className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollTo('feed', { tag: 'zohocrm' })}
                    className="hover:text-zinc-950 dark:hover:text-yellow-300 cursor-pointer"
                  >
                    Zoho CRM &amp; Deluge
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollTo('feed', { tag: 'react' })}
                    className="hover:text-zinc-950 dark:hover:text-yellow-300 cursor-pointer"
                  >
                    SaaS Engineering
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollTo('messages')}
                    className="hover:text-zinc-950 dark:hover:text-yellow-300 cursor-pointer"
                  >
                    Direct Messages
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenMembership}
                    className="hover:text-zinc-950 dark:hover:text-yellow-300 cursor-pointer"
                  >
                    Membership Plans
                  </button>
                </li>
              </ul>
            </div>

            {/* Legal & Policies */}
            <div className="md:col-span-3 space-y-3">
              <div className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                Legal &amp; Policies
              </div>
              <ul className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('privacy')}
                    className="hover:text-zinc-950 dark:hover:text-yellow-300 cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('terms')}
                    className="hover:text-zinc-950 dark:hover:text-yellow-300 cursor-pointer"
                  >
                    Terms of Service (Term Policy)
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="hover:text-zinc-950 dark:hover:text-yellow-300 cursor-pointer"
                  >
                    Account Sign In
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onToggleDarkMode}
                    className="hover:text-zinc-950 dark:hover:text-yellow-300 cursor-pointer"
                  >
                    Switch to {darkMode ? 'Light' : 'Black & Yellow'} Theme
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500">
            <div>© {new Date().getFullYear()} Miningwebs.com. All rights reserved.</div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => onOpenLegal('privacy')}
                className="hover:text-zinc-950 dark:hover:text-yellow-300 cursor-pointer"
              >
                Privacy Policy
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onOpenLegal('terms')}
                className="hover:text-zinc-950 dark:hover:text-yellow-300 cursor-pointer"
              >
                Terms of Service
              </button>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
