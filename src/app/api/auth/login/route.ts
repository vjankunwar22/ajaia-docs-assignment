import { NextResponse } from 'next/server';
import {
  createSessionToken,
  DEMO_PASSWORD,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from '@/lib/auth';
import { getUserByEmail, getUserById } from '@/lib/documents-service';
import { handleApiError } from '@/lib/api-utils';
import { ServiceError } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      userId?: string;
      email?: string;
      password?: string;
    } | null;

    if (!body) {
      throw new ServiceError(400, 'Invalid JSON request body.');
    }

    let user = null;

    if (body.userId) {
      // One-click seeded demo account switcher
      user = await getUserById(body.userId);
      if (!user) {
        throw new ServiceError(404, 'Selected demo account was not found.');
      }
    } else if (body.email) {
      user = await getUserByEmail(body.email);
      if (!user || body.password !== DEMO_PASSWORD) {
        throw new ServiceError(
          401,
          `Invalid credentials. Use any seeded Ajaia email with password "${DEMO_PASSWORD}".`,
        );
      }
    } else {
      throw new ServiceError(400, 'Provide a userId or email and password to sign in.');
    }

    const token = createSessionToken(user.id);
    const response = NextResponse.json({ user });
    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
