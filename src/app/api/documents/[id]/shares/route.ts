import { NextResponse } from 'next/server';
import { handleApiError, requireUser } from '@/lib/api-utils';
import { revokeShare, shareDocument } from '@/lib/documents-service';
import { ServiceError, type ShareRole } from '@/lib/types';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const body = (await request.json().catch(() => null)) as {
      email?: unknown;
      role?: unknown;
    } | null;

    if (!body || typeof body.email !== 'string' || !body.email.trim()) {
      throw new ServiceError(400, 'Please enter a teammate email address.');
    }

    const role: ShareRole = body.role === 'viewer' ? 'viewer' : body.role === 'editor' ? 'editor' : (() => {
      throw new ServiceError(400, 'Role must be either "editor" or "viewer".');
    })();

    const shares = await shareDocument(id, user.id, {
      email: body.email,
      role,
    });
    return NextResponse.json({ shares });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;

    const url = new URL(request.url);
    let targetUserId = url.searchParams.get('userId');

    if (!targetUserId) {
      const body = (await request.json().catch(() => null)) as { userId?: unknown } | null;
      if (body && typeof body.userId === 'string') {
        targetUserId = body.userId;
      }
    }

    if (!targetUserId) {
      throw new ServiceError(400, 'Missing userId to revoke access.');
    }

    const shares = await revokeShare(id, user.id, targetUserId);
    return NextResponse.json({ shares });
  } catch (error) {
    return handleApiError(error);
  }
}
