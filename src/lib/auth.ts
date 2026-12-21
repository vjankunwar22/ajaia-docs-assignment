import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { getUserById } from './documents-service';
import type { User } from './types';

export const SESSION_COOKIE_NAME = 'ajaia_session';
export const DEMO_PASSWORD = 'ajaia123';

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || 'ajaia-docs-local-dev-session-secret-v1';
}

export function createSessionToken(userId: string): string {
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(userId)
    .digest('base64url');
  return `${userId}.${signature}`;
}

export function verifySessionToken(token: string | undefined): string | null {
  if (!token) return null;
  const dotIndex = token.lastIndexOf('.');
  if (dotIndex <= 0) return null;

  const userId = token.slice(0, dotIndex);
  const providedSig = token.slice(dotIndex + 1);
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(userId)
    .digest('base64url');

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  return userId;
}

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const userId = verifySessionToken(raw);
  if (!userId) return null;
  return getUserById(userId);
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  };
}
