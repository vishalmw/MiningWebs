import { useState } from 'react';
import { Check, X } from 'lucide-react';
import type { DeveloperProfile } from '../types/miningwebs.ts';
import { authFetch } from '../lib/firebase.ts';

interface MembershipModalProps {
  currentUser: DeveloperProfile | null;
  onRequireAuth: () => void;
  onUserUpdated: (user: DeveloperProfile) => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}

const PLANS = [
  {
    id: 'free' as const,
    name: 'Free',
    audience: 'For individual developers',
    price: '₹0',
    cadence: 'Forever free',
    limits: [
      'Public developer profile & skill portfolio',
      'Unlimited posts, code snippets & discussions',
      'Join Zoho & engineering communities',
      'Direct messaging & job applications',
    ],
  },
  {
    id: 'pro' as const,
    name: 'Pro Developer',
    audience: 'For Zoho consultants & creators',
    price: '₹199',
    cadence: 'per month',
    limits: [
      'Featured portfolio & pinned architecture case studies',
      'Profile engagement & reader analytics',
      'Sell Deluge scripts & Zoho Creator templates',
      'Priority placement in developer directory',
    ],
  },
  {
    id: 'business' as const,
    name: 'Business',
    audience: 'For hiring teams & Zoho partners',
    price: '₹999',
    cadence: 'per month',
    limits: [
      'Publish up to 10 featured job opportunities',
      'Direct recruiter search across verified developers',
      'Sponsored technical tutorials & product launches',
      'Dedicated team seat management',
    ],
  },
];

export function MembershipModal({
  currentUser,
  onRequireAuth,
  onUserUpdated,
  onClose,
  onToast,
}: MembershipModalProps) {
  const [savingPlan, setSavingPlan] = useState<string | null>(null);

  async function selectPlan(planId: 'free' | 'pro' | 'business') {
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    setSavingPlan(planId);
    try {
      const res = await authFetch('/api/users/me', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: currentUser.fullName,
          username: currentUser.username,
          headline: currentUser.headline,
          bio: currentUser.bio,
          location: currentUser.location,
          websiteUrl: currentUser.websiteUrl,
          githubUrl: currentUser.githubUrl,
          linkedinUrl: currentUser.linkedinUrl,
          experienceYears: currentUser.experienceYears,
          plan: planId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not switch plan');
      onUserUpdated(data.user);
      onToast(`Membership updated to ${planId.toUpperCase()} tier.`);
      onClose();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Plan update failed.');
    } finally {
      setSavingPlan(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 md:p-8 space-y-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              MiningWebs Membership Plans
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Transparent tiers for independent Zoho developers, technical writers, and hiring teams.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close membership modal"
            className="p-2 text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PLANS.map((plan) => {
            const isCurrent = currentUser?.plan === plan.id;
            const isPrimary = plan.id === 'pro';
            return (
              <div
                key={plan.id}
                className={`rounded-xl border p-5 flex flex-col justify-between ${
                  isPrimary
                    ? 'border-blue-600 dark:border-blue-500 bg-blue-50/30 dark:bg-blue-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40'
                }`}
              >
                <div className="space-y-4">
                  <div>
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {plan.audience}
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {plan.name}
                    </h3>
                  </div>

                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                      {plan.price}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">{plan.cadence}</span>
                  </div>

                  <ul className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                    {plan.limits.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed"
                      >
                        <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrent || savingPlan === plan.id}
                  onClick={() => selectPlan(plan.id)}
                  className={`mt-6 w-full py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isCurrent
                      ? 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 cursor-default'
                      : isPrimary
                        ? 'bg-blue-600 hover:bg-blue-700 text-white'
                        : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90'
                  }`}
                >
                  {isCurrent
                    ? 'Current Plan'
                    : savingPlan === plan.id
                      ? 'Updating...'
                      : `Choose ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
