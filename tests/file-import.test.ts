import { describe, expect, it } from 'vitest';
import { createSessionToken, verifySessionToken } from '@/lib/auth';
import { MAX_UPLOAD_BYTES, parseUploadedFile } from '@/lib/file-import';

describe('File upload parsing & validation', () => {
  it('converts plain text (.txt) into sanitized HTML paragraphs', async () => {
    const buffer = Buffer.from('First line\nSecond line\n\n<script>bad()</script>Safe text');
    const result = await parseUploadedFile('team_notes.txt', buffer);

    expect(result.title).toBe('team notes');
    expect(result.sourceFilename).toBe('team_notes.txt');
    expect(result.content).toContain('<p>First line<br />Second line</p>');
    expect(result.content).toContain('&lt;script&gt;bad()&lt;/script&gt;Safe text');
  });

  it('converts Markdown (.md) headings, emphasis, and lists while stripping scripts', async () => {
    const md = `# Sprint Plan\n\n- **Ship** rich-text editor\n- *Verify* sharing\n\n<script>alert(1)</script>`;
    const result = await parseUploadedFile('sprint-plan.md', Buffer.from(md));

    expect(result.title).toBe('sprint plan');
    expect(result.content).toContain('<h1>Sprint Plan</h1>');
    expect(result.content).toContain('<strong>Ship</strong>');
    expect(result.content).toContain('<em>Verify</em>');
    expect(result.content).not.toContain('<script>');
  });

  it('rejects unsupported file extensions, empty files, and oversized files', async () => {
    await expect(
      parseUploadedFile('slides.pdf', Buffer.from('fake pdf bytes')),
    ).rejects.toMatchObject({ status: 400 });

    await expect(parseUploadedFile('empty.txt', Buffer.alloc(0))).rejects.toMatchObject({
      status: 400,
    });

    await expect(
      parseUploadedFile('huge.txt', Buffer.alloc(MAX_UPLOAD_BYTES + 1, 'a')),
    ).rejects.toMatchObject({ status: 413 });
  });
});

describe('Signed session tokens', () => {
  it('accepts valid signed tokens and rejects tampered tokens', () => {
    const token = createSessionToken('user-alex');
    expect(verifySessionToken(token)).toBe('user-alex');

    const tampered = token.replace('user-alex', 'user-maya');
    expect(verifySessionToken(tampered)).toBeNull();
    expect(verifySessionToken('invalid-token')).toBeNull();
  });
});
