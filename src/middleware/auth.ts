import type { Request, Response, NextFunction } from 'express';
import { getSupabaseAdmin } from '../lib/supabase-admin.js';

export interface VerifiedAuthUser {
  uid: string;
  email?: string;
  name?: string;
  picture?: string;
}

export interface AuthRequest extends Request {
  user?: VerifiedAuthUser;
}

async function verifyBearerToken(token: string): Promise<VerifiedAuthUser> {
  const supabaseAdmin = getSupabaseAdmin();
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) {
    throw new Error(error?.message || 'Invalid Supabase session token');
  }

  const meta = data.user.user_metadata || {};
  return {
    uid: data.user.id,
    email: data.user.email ?? undefined,
    name:
      (typeof meta.full_name === 'string' && meta.full_name) ||
      (typeof meta.name === 'string' && meta.name) ||
      undefined,
    picture:
      (typeof meta.avatar_url === 'string' && meta.avatar_url) ||
      (typeof meta.picture === 'string' && meta.picture) ||
      undefined,
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Please sign in first.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty token.' });
    return;
  }

  try {
    req.user = await verifyBearerToken(token);
    next();
    return;
  } catch (error) {
    console.error('Supabase token verification failed:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session.' });
    return;
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) {
      try {
        req.user = await verifyBearerToken(token);
      } catch {
        // Invalid token falls back to unauthenticated public read
      }
    }
  }
  next();
};
