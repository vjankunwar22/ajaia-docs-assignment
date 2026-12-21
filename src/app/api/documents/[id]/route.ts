import { NextResponse } from 'next/server';
import { handleApiError, requireUser } from '@/lib/api-utils';
import {
  deleteDocument,
  getDocumentForUser,
  updateDocument,
} from '@/lib/documents-service';
import { ServiceError } from '@/lib/types';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const document = await getDocumentForUser(id, user.id);
    return NextResponse.json({ document });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const body = (await request.json().catch(() => null)) as {
      title?: unknown;
      content?: unknown;
    } | null;

    if (!body || (body.title === undefined && body.content === undefined)) {
      throw new ServiceError(400, 'Provide title or content to update.');
    }
    if (body.title !== undefined && typeof body.title !== 'string') {
      throw new ServiceError(400, 'Title must be a string.');
    }
    if (body.content !== undefined && typeof body.content !== 'string') {
      throw new ServiceError(400, 'Content must be a string.');
    }

    const document = await updateDocument(id, user.id, {
      title: body.title,
      content: body.content,
    });
    return NextResponse.json({ document });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    await deleteDocument(id, user.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
