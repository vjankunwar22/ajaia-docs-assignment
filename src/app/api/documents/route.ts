import { NextResponse } from 'next/server';
import { handleApiError, requireUser } from '@/lib/api-utils';
import { createDocument, listAccessibleDocuments } from '@/lib/documents-service';
import { ServiceError } from '@/lib/types';

export async function GET() {
  try {
    const user = await requireUser();
    const documents = await listAccessibleDocuments(user.id);
    return NextResponse.json({ documents });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = (await request.json().catch(() => ({}))) as {
      title?: unknown;
      content?: unknown;
    };

    if (body.title !== undefined && typeof body.title !== 'string') {
      throw new ServiceError(400, 'Title must be a string.');
    }
    if (body.content !== undefined && typeof body.content !== 'string') {
      throw new ServiceError(400, 'Content must be a string.');
    }

    const document = await createDocument(user.id, {
      title: body.title,
      content: body.content,
    });
    return NextResponse.json({ document }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
