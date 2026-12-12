import { useState } from 'react';
import { X } from 'lucide-react';
import {
  googleWorkspaceDomain,
  sendPasswordReset,
  signInWithEmailPassword,
  signInWithGoogleProvider,
  signUpWithEmailPassword,
} from '../lib/auth.ts';

interface AuthModalProps {
  onClose: () => void;
  onSuccess: (message: string) => void;
}

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function AuthModal({ onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function handleGoogle() {
    setGoogleLoading(true);
    setError('');
    setInfo('');
    try {
      await signInWithGoogleProvider();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setError(msg);
      setGoogleLoading(false);
    }
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setInfo('');
    try {
      if (mode === 'login') {
        await signInWithEmailPassword(email.trim(), password);
        onSuccess('Signed in to MiningWebs.');
        onClose();
      } else if (mode === 'register') {
        const res = await signUpWithEmailPassword(fullName.trim(), email.trim(), password);
        if (res.needsEmailVerification) {
          setInfo('Verification email sent. Check your inbox to confirm your MiningWebs account.');
        } else {
          onSuccess('Welcome to MiningWebs.');
          onClose();
        }
      } else {
        await sendPasswordReset(email.trim());
        setInfo('Password reset link sent to your email.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#121215] border border-zinc-200 dark:border-zinc-800 p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-yellow-300 text-xs font-bold text-zinc-950">
                MW
              </span>
              <span className="font-display text-base font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                Miningwebs.com
              </span>
            </div>
            <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-100">
              {mode === 'login'
                ? 'Sign in to Miningwebs.com'
                : mode === 'register'
                  ? 'Create Developer Account'
                  : 'Reset Password'}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {googleWorkspaceDomain
                ? `Sign in with your ${googleWorkspaceDomain} Google account or email.`
                : 'Publish Deluge scripts, join CRM & SaaS communities, apply to jobs, and message peers.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2 leading-relaxed">
            {error}
          </div>
        )}
        {info && (
          <div className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-lg px-3 py-2 leading-relaxed">
            {info}
          </div>
        )}

        {mode !== 'reset' && (
          <>
            <button
              type="button"
              disabled={submitting || googleLoading}
              onClick={handleGoogle}
              className="w-full py-2.5 px-4 text-sm font-semibold text-zinc-900 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 hover:border-yellow-400 dark:hover:border-yellow-300 rounded-lg transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2.5"
            >
              <GoogleIcon />
              <span>
                {googleLoading
                  ? 'Redirecting to Google...'
                  : googleWorkspaceDomain
                    ? `Continue with ${googleWorkspaceDomain} Google`
                    : 'Continue with Google'}
              </span>
            </button>

            <div className="flex items-center gap-3 text-xs text-zinc-400">
              <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
              <span>or continue with email</span>
              <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
            </div>
          </>
        )}

        <form onSubmit={handleEmailSubmit} className="space-y-3">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Full Name
              </label>
              <input
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Vishal Sharma"
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0A0A0B] px-3 py-2 text-sm text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-yellow-300"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="developer@domain.com"
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0A0A0B] px-3 py-2 text-sm text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-yellow-300"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0A0A0B] px-3 py-2 text-sm text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-yellow-300"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || googleLoading}
            className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-yellow-300 hover:bg-yellow-200 text-zinc-950 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                  ? 'Create Account'
                  : 'Send Reset Link'}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-zinc-500 pt-1">
          {mode === 'login' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                  setInfo('');
                }}
                className="text-amber-700 dark:text-yellow-300 hover:underline cursor-pointer"
              >
                Create an account
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('reset');
                  setError('');
                  setInfo('');
                }}
                className="hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setInfo('');
              }}
              className="text-amber-700 dark:text-yellow-300 hover:underline cursor-pointer"
            >
              Back to sign in
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
