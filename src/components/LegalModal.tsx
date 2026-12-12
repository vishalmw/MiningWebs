import { useEffect } from 'react';
import { X } from 'lucide-react';

export type LegalDocType = 'privacy' | 'terms';

interface LegalModalProps {
  activeDoc: LegalDocType;
  onChangeDoc: (doc: LegalDocType) => void;
  onClose: () => void;
}

export function LegalModal({ activeDoc, onChangeDoc, onClose }: LegalModalProps) {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={activeDoc === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
              Miningwebs.com · Effective December 2026
            </div>
            <h2 className="text-xl font-bold text-zinc-950 dark:text-zinc-50">
              {activeDoc === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => onChangeDoc('privacy')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activeDoc === 'privacy'
                    ? 'bg-yellow-300 text-zinc-950'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
                }`}
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => onChangeDoc('terms')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activeDoc === 'terms'
                    ? 'bg-yellow-300 text-zinc-950'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
                }`}
              >
                Terms Policy
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close legal policy"
              className="p-2 rounded-lg text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
          {activeDoc === 'privacy' ? (
            <>
              <p>
                Miningwebs.com (&ldquo;MiningWebs&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;) operates a developer
                community, CRM and SaaS engineering platform, and jobs &amp; freelance network. This Privacy Policy
                explains what personal information we collect, how we use and protect it, and the rights available to
                every registered developer, freelancer, and hiring team.
              </p>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-100">
                  1. Information We Collect
                </h3>
                <p>
                  When you register via Email/Password or Google Sign-In through Supabase Authentication, we store your
                  name, email address, avatar URL, and unique authentication identifier. When you complete your
                  Miningwebs.com profile or participate on the platform, we also store the developer bio, technical
                  skills, portfolio links, code snippets, posts, comments, job applications, direct messages, and
                  project inquiries you voluntarily submit.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-100">
                  2. How We Use Your Data
                </h3>
                <p>
                  We use your information strictly to authenticate your session, display your public developer profile
                  and community contributions, deliver notifications and direct messages, connect candidates and
                  freelancers with hiring teams on the Jobs Board, prevent spam or abuse, and improve platform
                  reliability. We do not sell personal data or developer contact lists to third-party data brokers.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-100">
                  3. Authentication, Storage &amp; Security
                </h3>
                <p>
                  User authentication tokens are managed using Supabase Auth with PKCE OAuth protection, and application
                  data is stored in encrypted PostgreSQL infrastructure. We use browser local storage solely to persist
                  your authentication session and light/dark appearance preference.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-100">
                  4. Public Content vs. Private Messages
                </h3>
                <p>
                  Developer profiles, community discussions, code snippets, and public job postings are visible to
                  visitors and members of Miningwebs.com. Direct messages, saved bookmarks, and job application cover
                  notes are accessible only to authorized participants and platform moderators when investigating abuse
                  reports.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-100">
                  5. Your Rights &amp; Contact
                </h3>
                <p>
                  You may update your profile details, delete your published posts, or request full account and data
                  deletion at any time by contacting{' '}
                  <a
                    href="mailto:vishal07252@gmail.com"
                    className="text-amber-700 dark:text-yellow-300 underline"
                  >
                    vishal07252@gmail.com
                  </a>
                  . We respond to privacy requests within 14 business days.
                </p>
              </section>
            </>
          ) : (
            <>
              <p>
                Welcome to Miningwebs.com. By accessing or using our website, developer feed, CRM and SaaS communities,
                or jobs and freelance marketplace, you agree to be bound by these Terms of Service (&ldquo;Term
                Policy&rdquo;).
              </p>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-100">
                  1. Eligibility &amp; Accounts
                </h3>
                <p>
                  You are responsible for maintaining the confidentiality of your login credentials and all activity
                  conducted under your Miningwebs.com account. Impersonating another engineer, company, or Zoho partner
                  organization is strictly prohibited and may result in immediate account suspension.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-100">
                  2. Developer Content &amp; Code Snippets
                </h3>
                <p>
                  You retain ownership of all articles, CRM architectures, Deluge scripts, and code snippets you publish
                  on Miningwebs.com. By posting publicly, you grant Miningwebs.com a non-exclusive license to host,
                  format, and display your content on the platform. Never post confidential client API keys, OAuth
                  secrets, production credentials, or proprietary source code without authorization.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-100">
                  3. Jobs, Freelance Projects &amp; SaaS Engagements
                </h3>
                <p>
                  Miningwebs.com provides a venue for employers, agencies, and freelance developers to connect on
                  full-time roles, CRM implementations, and SaaS contracts. Unless explicitly agreed in a separate
                  written contract, Miningwebs.com is not a party to employment agreements, freelance milestones,
                  invoicing, or tax obligations negotiated between members.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-100">
                  4. Acceptable Use &amp; Moderation
                </h3>
                <p>
                  Members must not distribute malware, scrape member emails, post fraudulent job listings, harass other
                  developers, or bypass rate limits. Moderators may hide reported content or suspend accounts that
                  violate community standards.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-100">
                  5. Limitation of Liability &amp; Contact
                </h3>
                <p>
                  Code snippets and technical guidance shared on Miningwebs.com are provided &ldquo;as is&rdquo; without
                  warranty of any kind. Always test scripts in a sandbox environment before deploying to production CRM
                  or database systems. For legal or policy questions, contact{' '}
                  <a
                    href="mailto:vishal07252@gmail.com"
                    className="text-amber-700 dark:text-yellow-300 underline"
                  >
                    vishal07252@gmail.com
                  </a>
                  .
                </p>
              </section>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4 bg-zinc-50 dark:bg-[#0C0C0E]">
          <span className="text-xs text-zinc-500">Miningwebs.com Legal Documentation</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-yellow-300 hover:bg-yellow-200 text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
