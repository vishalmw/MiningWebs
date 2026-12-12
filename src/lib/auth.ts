import { supabase } from './supabase.ts';

export interface AuthSessionUser {
  uid: string;
  email: string;
  displayName: string;
  avatarUrl: string;
  provider: 'supabase';
}

export const isSupabaseAuthEnabled = true;

function mapSupabaseUser(user: {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown>;
} | null | undefined): AuthSessionUser | null {
  if (!user) return null;
  const meta = user.user_metadata ?? {};
  return {
    uid: user.id,
    email: user.email ?? '',
    displayName:
      (typeof meta.full_name === 'string' && meta.full_name) ||
      (typeof meta.name === 'string' && meta.name) ||
      user.email?.split('@')[0] ||
      'Developer',
    avatarUrl:
      (typeof meta.avatar_url === 'string' && meta.avatar_url) ||
      (typeof meta.picture === 'string' && meta.picture) ||
      '',
    provider: 'supabase',
  };
}

/**
 * Reads any OAuth redirect error parameters (?error=... or #error=...) returned
 * after a Google sign-in attempt, clears them from the URL bar, and returns a
 * readable message.
 */
export function consumeAuthCallbackError(): string | null {
  if (typeof window === 'undefined') return null;

  const url = new URL(window.location.href);
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));

  const errorCode = url.searchParams.get('error') || hashParams.get('error');
  const errorDesc =
    url.searchParams.get('error_description') || hashParams.get('error_description');

  if (!errorCode && !errorDesc) return null;

  url.searchParams.delete('error');
  url.searchParams.delete('error_code');
  url.searchParams.delete('error_description');
  window.history.replaceState({}, document.title, url.pathname + url.search);

  const raw = (errorDesc || errorCode || 'Google sign-in failed.').replace(/\+/g, ' ');
  if (raw.toLowerCase().includes('provider is not enabled')) {
    return 'Google sign-in is not enabled yet in Supabase. Enable Google under Supabase Dashboard → Authentication → Providers → Google.';
  }
  return raw;
}

async function getAccessToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export function subscribeAuth(callback: (user: AuthSessionUser | null) => void): () => void {
  supabase.auth.getSession().then(({ data }) => {
    callback(mapSupabaseUser(data.session?.user));
  });

  const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN' && typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('code') || window.location.hash.includes('access_token=')) {
        url.searchParams.delete('code');
        window.history.replaceState({}, document.title, url.pathname + url.search);
      }
    }
    callback(mapSupabaseUser(session?.user));
  });

  return () => sub.subscription.unsubscribe();
}

export const googleWorkspaceDomain =
  (import.meta.env.VITE_GOOGLE_WORKSPACE_DOMAIN as string | undefined)?.trim() || '';

export async function signInWithGoogleProvider(): Promise<void> {
  const queryParams: Record<string, string> = {
    access_type: 'offline',
    prompt: 'select_account',
  };
  if (googleWorkspaceDomain) {
    queryParams.hd = googleWorkspaceDomain;
  }

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
      queryParams,
    },
  });
  if (error) {
    if (error.message.toLowerCase().includes('provider is not enabled')) {
      throw new Error(
        'Google sign-in is not enabled yet in Supabase. Enable Google in Supabase Dashboard → Authentication → Providers → Google.',
      );
    }
    throw new Error(error.message);
  }
}

export async function signInWithEmailPassword(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
}

export async function signUpWithEmailPassword(
  fullName: string,
  email: string,
  password: string,
): Promise<{ needsEmailVerification: boolean }> {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: window.location.origin,
    },
  });
  if (error) throw new Error(error.message);
  return { needsEmailVerification: !data.session };
}

export async function sendPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin,
  });
  if (error) throw new Error(error.message);
}

export async function signOutAccount(): Promise<void> {
  await supabase.auth.signOut();
}

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Please sign in to continue.');
  }
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}

export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = await getAccessToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}
