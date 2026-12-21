import { NextResponse } from 'next/server';
import { handleApiError, requireUser } from '@/lib/api-utils';
import { createDocument } from '@/lib/documents-service';
import { parseUploadedFile } from '@/lib/file-import';
import { ServiceError } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      throw new ServiceError(400, 'Please choose a file to upload.');
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const parsed = await parseUploadedFile(file.name, buffer);

    const customTitle = formData.get('title');
    const finalTitle =
      typeof customTitle === 'string' && customTitle.trim()
        ? customTitle.trim()
        : parsed.title;

    const document = await createDocument(user.id, {
      title: finalTitle,
      content: parsed.content,
      sourceFilename: parsed.sourceFilename,
    });

    return NextResponse.json({ document }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
