import { beforeEach, describe, expect, it } from 'vitest';
import { resetDbForTests } from '@/lib/db';
import {
  createDocument,
  deleteDocument,
  getDocumentForUser,
  listAccessibleDocuments,
  revokeShare,
  shareDocument,
  updateDocument,
} from '@/lib/documents-service';
import { ServiceError } from '@/lib/types';

describe('Document persistence, sanitization, and sharing access control', () => {
  beforeEach(async () => {
    await resetDbForTests(':memory:');
  });

  it('creates, updates, sanitizes rich-text HTML, and persists documents across reads', async () => {
    const created = await createDocument('user-alex', {
      title: 'Product Spec v1',
      content: '<h1>Overview</h1><p>Initial <strong>draft</strong></p>',
    });

    expect(created.title).toBe('Product Spec v1');
    expect(created.accessRole).toBe('owner');

    const updated = await updateDocument(created.id, 'user-alex', {
      title: 'Product Spec v2',
      content:
        '<h1>Overview</h1><p>Updated <u>content</u></p><script>alert("xss")</script><ul><li>Item 1</li></ul>',
    });

    expect(updated.title).toBe('Product Spec v2');
    expect(updated.content).toContain('<u>content</u>');
    expect(updated.content).toContain('<ul><li>Item 1</li></ul>');
    expect(updated.content).not.toContain('<script>');

    // Re-read from database to confirm persistence
    const reopened = await getDocumentForUser(created.id, 'user-alex');
    expect(reopened.title).toBe('Product Spec v2');
    expect(reopened.content).toBe(updated.content);
  });

  it('enforces owner, editor, viewer, and revoked access rules strictly', async () => {
    const doc = await createDocument('user-alex', {
      title: 'Confidential Plan',
      content: '<p>Original content</p>',
    });

    // Unshared user cannot view
    await expect(getDocumentForUser(doc.id, 'user-maya')).rejects.toMatchObject({
      status: 403,
    });

    // Owner grants Maya viewer access
    const sharesAfterViewer = await shareDocument(doc.id, 'user-alex', {
      email: 'maya@ajaia.io',
      role: 'viewer',
    });
    expect(sharesAfterViewer).toHaveLength(1);
    expect(sharesAfterViewer[0].role).toBe('viewer');

    // Maya sees it in her accessible list as a shared viewer doc
    const mayaDocs = await listAccessibleDocuments('user-maya');
    const sharedEntry = mayaDocs.find((d) => d.id === doc.id);
    expect(sharedEntry?.accessRole).toBe('viewer');
    expect(sharedEntry?.ownerName).toBe('Alex Rivera');

    // Viewer can read, but cannot edit, share, or delete
    const mayaRead = await getDocumentForUser(doc.id, 'user-maya');
    expect(mayaRead.content).toContain('Original content');

    await expect(
      updateDocument(doc.id, 'user-maya', { content: '<p>Hacked</p>' }),
    ).rejects.toMatchObject({ status: 403 });

    await expect(
      shareDocument(doc.id, 'user-maya', { email: 'jordan@ajaia.io', role: 'viewer' }),
    ).rejects.toMatchObject({ status: 403 });

    await expect(deleteDocument(doc.id, 'user-maya')).rejects.toMatchObject({ status: 403 });

    // Owner upgrades Maya to editor
    const sharesAfterUpgrade = await shareDocument(doc.id, 'user-alex', {
      email: 'maya@ajaia.io',
      role: 'editor',
    });
    expect(sharesAfterUpgrade[0].role).toBe('editor');

    // Editor can now update content & title, and Owner sees the edits
    await updateDocument(doc.id, 'user-maya', {
      title: 'Collaborative Plan',
      content: '<p>Edited by Maya</p>',
    });
    const ownerView = await getDocumentForUser(doc.id, 'user-alex');
    expect(ownerView.title).toBe('Collaborative Plan');
    expect(ownerView.content).toContain('Edited by Maya');

    // Editor still cannot delete or manage shares
    await expect(deleteDocument(doc.id, 'user-maya')).rejects.toMatchObject({ status: 403 });

    // Owner revokes Maya's access
    const sharesAfterRevoke = await revokeShare(doc.id, 'user-alex', 'user-maya');
    expect(sharesAfterRevoke).toHaveLength(0);

    await expect(getDocumentForUser(doc.id, 'user-maya')).rejects.toMatchObject({
      status: 403,
    });
  });

  it('rejects invalid titles and invalid share targets with clear errors', async () => {
    const doc = await createDocument('user-alex', { title: 'Valid Title' });

    await expect(
      updateDocument(doc.id, 'user-alex', { title: '   ' }),
    ).rejects.toBeInstanceOf(ServiceError);

    await expect(
      shareDocument(doc.id, 'user-alex', { email: 'alex@ajaia.io', role: 'editor' }),
    ).rejects.toMatchObject({ status: 400 });

    await expect(
      shareDocument(doc.id, 'user-alex', { email: 'nobody@ajaia.io', role: 'viewer' }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('allows the owner to delete a document and removes it permanently', async () => {
    const doc = await createDocument('user-alex', { title: 'Temporary Draft' });
    await deleteDocument(doc.id, 'user-alex');

    await expect(getDocumentForUser(doc.id, 'user-alex')).rejects.toMatchObject({
      status: 404,
    });
  });
});
