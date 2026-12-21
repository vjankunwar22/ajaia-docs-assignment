import { NextResponse } from 'next/server';
import { getCurrentUser } from './auth';
import { ServiceError, type User } from './types';

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    throw new ServiceError(401, 'Please sign in to continue.');
  }
  return user;
}

export function handleApiError(error: unknown) {
  if (error instanceof ServiceError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error('[API Error]', error);
  return NextResponse.json(
    { error: 'An unexpected server error occurred. Please try again.' },
    { status: 500 },
  );
}
