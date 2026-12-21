import path from 'node:path';
import mammoth from 'mammoth';
import { marked } from 'marked';
import { sanitizeDocumentHtml } from './sanitize';
import { ServiceError } from './types';

export const SUPPORTED_EXTENSIONS = ['.txt', '.md', '.docx'] as const;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export interface ParsedImportResult {
  title: string;
  content: string;
  sourceFilename: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function plainTextToHtml(text: string): string {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) return '<p></p>';

  return normalized
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br />')}</p>`)
    .join('\n');
}

export function deriveTitleFromFilename(filename: string): string {
  const base = path.basename(filename);
  const ext = path.extname(base);
  const withoutExt = ext ? base.slice(0, -ext.length) : base;
  const cleaned = withoutExt.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned ? cleaned.slice(0, 120) : 'Imported Document';
}

export async function parseUploadedFile(
  filename: string,
  buffer: Buffer,
): Promise<ParsedImportResult> {
  if (!filename || !filename.trim()) {
    throw new ServiceError(400, 'Please select a file to upload.');
  }

  if (buffer.byteLength === 0) {
    throw new ServiceError(400, 'The uploaded file is empty.');
  }

  if (buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new ServiceError(413, 'File exceeds the 5 MB upload limit.');
  }

  const ext = path.extname(filename).toLowerCase();
  if (!SUPPORTED_EXTENSIONS.includes(ext as (typeof SUPPORTED_EXTENSIONS)[number])) {
    throw new ServiceError(
      400,
      `Unsupported file type "${ext || 'unknown'}". Supported formats: ${SUPPORTED_EXTENSIONS.join(', ')}.`,
    );
  }

  let rawHtml = '';

  if (ext === '.txt') {
    const text = buffer.toString('utf-8');
    rawHtml = plainTextToHtml(text);
  } else if (ext === '.md') {
    const markdown = buffer.toString('utf-8');
    rawHtml = await marked.parse(markdown, { gfm: true, breaks: true });
  } else if (ext === '.docx') {
    try {
      const result = await mammoth.convertToHtml({ buffer });
      rawHtml = result.value || '<p></p>';
    } catch {
      throw new ServiceError(
        400,
        'Could not parse this .docx file. Please verify it is a valid Word document.',
      );
    }
  }

  const sanitized = sanitizeDocumentHtml(rawHtml);
  const safeFilename = path.basename(filename).slice(0, 200);

  return {
    title: deriveTitleFromFilename(safeFilename),
    content: sanitized,
    sourceFilename: safeFilename,
  };
}
