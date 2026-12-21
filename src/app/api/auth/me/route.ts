import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { listUsers } from '@/lib/documents-service';
import { handleApiError } from '@/lib/api-utils';

export async function GET() {
  try {
    const [user, users] = await Promise.all([getCurrentUser(), listUsers()]);
    return NextResponse.json({ user, users });
  } catch (error) {
    return handleApiError(error);
  }
}
