import crypto from 'node:crypto';
import { ensureDbReady } from './db';
import { extractPreviewText, sanitizeDocumentHtml } from './sanitize';
import {
  ServiceError,
  type AccessRole,
  type DocumentDetail,
  type DocumentShare,
  type DocumentSummary,
  type ShareRole,
  type User,
} from './types';

interface UserRow {
  id: string;
  name: string;
  email: string;
  role_title: string;
  avatar_color: string;
}

interface DocumentRow {
  id: string;
  title: string;
  content: string;
  owner_id: string;
  owner_name: string;
  owner_email: string;
  owner_avatar_color: string;
  shared_role: ShareRole | null;
  share_count: string | number;
  source_filename: string | null;
  created_at: string;
  updated_at: string;
}

interface ShareRow {
  id: string;
  document_id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  avatar_color: string;
  role: ShareRole;
  created_at: string;
}

const MAX_TITLE_LENGTH = 160;
const MAX_CONTENT_LENGTH = 500_000;

function mapUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    roleTitle: row.role_title,
    avatarColor: row.avatar_color,
  };
}

function mapDocumentSummary(row: DocumentRow, currentUserId: string): DocumentSummary {
  const accessRole: AccessRole =
    row.owner_id === currentUserId ? 'owner' : (row.shared_role ?? 'viewer');

  return {
    id: row.id,
    title: row.title,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    ownerEmail: row.owner_email,
    ownerAvatarColor: row.owner_avatar_color,
    accessRole,
    shareCount: Number(row.share_count ?? 0),
    sourceFilename: row.source_filename ?? null,
    previewText: extractPreviewText(row.content),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapShare(row: ShareRow): DocumentShare {
  return {
    id: row.id,
    documentId: row.document_id,
    userId: row.user_id,
    userName: row.user_name,
    userEmail: row.user_email,
    avatarColor: row.avatar_color,
    role: row.role,
    createdAt: row.created_at,
  };
}

function validateTitle(title: string): string {
  const trimmed = title.trim();
  if (!trimmed) {
    throw new ServiceError(400, 'Document title cannot be empty.');
  }
  if (trimmed.length > MAX_TITLE_LENGTH) {
    throw new ServiceError(400, `Document title must be ${MAX_TITLE_LENGTH} characters or fewer.`);
  }
  return trimmed;
}

function validateContent(content: string): string {
  if (content.length > MAX_CONTENT_LENGTH) {
    throw new ServiceError(413, 'Document content exceeds the maximum allowed size.');
  }
  return sanitizeDocumentHtml(content);
}

export async function listUsers(): Promise<User[]> {
  const db = await ensureDbReady();
  const rows = await db.query<UserRow>(
    'SELECT id, name, email, role_title, avatar_color FROM users ORDER BY name ASC',
  );
  return rows.map(mapUser);
}

export async function getUserById(userId: string): Promise<User | null> {
  const db = await ensureDbReady();
  const rows = await db.query<UserRow>(
    'SELECT id, name, email, role_title, avatar_color FROM users WHERE id = ?',
    [userId],
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const db = await ensureDbReady();
  const rows = await db.query<UserRow>(
    'SELECT id, name, email, role_title, avatar_color FROM users WHERE LOWER(email) = LOWER(?)',
    [email.trim()],
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

export async function listAccessibleDocuments(userId: string): Promise<DocumentSummary[]> {
  const db = await ensureDbReady();
  const rows = await db.query<DocumentRow>(
    `SELECT
       d.id,
       d.title,
       d.content,
       d.owner_id,
       u.name AS owner_name,
       u.email AS owner_email,
       u.avatar_color AS owner_avatar_color,
       my_share.role AS shared_role,
       (SELECT COUNT(*) FROM document_shares ds WHERE ds.document_id = d.id) AS share_count,
       d.source_filename,
       d.created_at,
       d.updated_at
     FROM documents d
     INNER JOIN users u ON u.id = d.owner_id
     LEFT JOIN document_shares my_share
       ON my_share.document_id = d.id AND my_share.user_id = ?
     WHERE d.owner_id = ? OR my_share.user_id IS NOT NULL
     ORDER BY d.updated_at DESC`,
    [userId, userId],
  );

  return rows.map((row) => mapDocumentSummary(row, userId));
}

export async function listDocumentShares(documentId: string): Promise<DocumentShare[]> {
  const db = await ensureDbReady();
  const rows = await db.query<ShareRow>(
    `SELECT
       ds.id,
       ds.document_id,
       ds.user_id,
       u.name AS user_name,
       u.email AS user_email,
       u.avatar_color,
       ds.role,
       ds.created_at
     FROM document_shares ds
     INNER JOIN users u ON u.id = ds.user_id
     WHERE ds.document_id = ?
     ORDER BY ds.created_at ASC`,
    [documentId],
  );
  return rows.map(mapShare);
}

async function getDocumentAccessRow(documentId: string, userId: string): Promise<DocumentRow | null> {
  const db = await ensureDbReady();
  const rows = await db.query<DocumentRow>(
    `SELECT
       d.id,
       d.title,
       d.content,
       d.owner_id,
       u.name AS owner_name,
       u.email AS owner_email,
       u.avatar_color AS owner_avatar_color,
       my_share.role AS shared_role,
       (SELECT COUNT(*) FROM document_shares ds WHERE ds.document_id = d.id) AS share_count,
       d.source_filename,
       d.created_at,
       d.updated_at
     FROM documents d
     INNER JOIN users u ON u.id = d.owner_id
     LEFT JOIN document_shares my_share
       ON my_share.document_id = d.id AND my_share.user_id = ?
     WHERE d.id = ?`,
    [userId, documentId],
  );
  return rows[0] ?? null;
}

export async function getDocumentForUser(
  documentId: string,
  userId: string,
): Promise<DocumentDetail> {
  const row = await getDocumentAccessRow(documentId, userId);
  if (!row) {
    throw new ServiceError(404, 'Document not found.');
  }

  const isOwner = row.owner_id === userId;
  if (!isOwner && !row.shared_role) {
    throw new ServiceError(403, 'You do not have permission to view this document.');
  }

  const shares = await listDocumentShares(documentId);
  const summary = mapDocumentSummary(row, userId);

  return {
    ...summary,
    content: row.content,
    shares,
  };
}

export async function createDocument(
  userId: string,
  input: { title?: string; content?: string; sourceFilename?: string | null },
): Promise<DocumentDetail> {
  const db = await ensureDbReady();
  const id = `doc-${crypto.randomUUID().slice(0, 12)}`;
  const title = validateTitle(input.title ?? 'Untitled Document');
  const content = validateContent(input.content ?? '<p></p>');
  const now = new Date().toISOString();

  await db.execute(
    `INSERT INTO documents (id, title, content, owner_id, source_filename, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, title, content, userId, input.sourceFilename ?? null, now, now],
  );

  return getDocumentForUser(id, userId);
}

export async function updateDocument(
  documentId: string,
  userId: string,
  input: { title?: string; content?: string },
): Promise<DocumentDetail> {
  const row = await getDocumentAccessRow(documentId, userId);
  if (!row) {
    throw new ServiceError(404, 'Document not found.');
  }

  const isOwner = row.owner_id === userId;
  const isEditor = row.shared_role === 'editor';

  if (!isOwner && !isEditor) {
    throw new ServiceError(
      403,
      row.shared_role === 'viewer'
        ? 'You only have view access to this document.'
        : 'You do not have permission to edit this document.',
    );
  }

  const nextTitle = input.title !== undefined ? validateTitle(input.title) : row.title;
  const nextContent = input.content !== undefined ? validateContent(input.content) : row.content;
  const now = new Date().toISOString();

  const db = await ensureDbReady();
  await db.execute(
    'UPDATE documents SET title = ?, content = ?, updated_at = ? WHERE id = ?',
    [nextTitle, nextContent, now, documentId],
  );

  return getDocumentForUser(documentId, userId);
}

export async function deleteDocument(documentId: string, userId: string): Promise<void> {
  const row = await getDocumentAccessRow(documentId, userId);
  if (!row) {
    throw new ServiceError(404, 'Document not found.');
  }

  if (row.owner_id !== userId) {
    throw new ServiceError(403, 'Only the document owner can delete this document.');
  }

  const db = await ensureDbReady();
  await db.execute('DELETE FROM documents WHERE id = ?', [documentId]);
}

export async function shareDocument(
  documentId: string,
  actorUserId: string,
  input: { email: string; role: ShareRole },
): Promise<DocumentShare[]> {
  const row = await getDocumentAccessRow(documentId, actorUserId);
  if (!row) {
    throw new ServiceError(404, 'Document not found.');
  }

  if (row.owner_id !== actorUserId) {
    throw new ServiceError(403, 'Only the document owner can manage sharing settings.');
  }

  if (input.role !== 'editor' && input.role !== 'viewer') {
    throw new ServiceError(400, 'Role must be either "editor" or "viewer".');
  }

  const targetUser = await getUserByEmail(input.email);
  if (!targetUser) {
    throw new ServiceError(404, `No workspace user found with email "${input.email.trim()}".`);
  }

  if (targetUser.id === actorUserId) {
    throw new ServiceError(400, 'You already own this document.');
  }

  const db = await ensureDbReady();
  const shareId = `share-${crypto.randomUUID().slice(0, 12)}`;
  const now = new Date().toISOString();

  await db.execute(
    `INSERT INTO document_shares (id, document_id, user_id, role, created_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (document_id, user_id) DO UPDATE SET role = excluded.role`,
    [shareId, documentId, targetUser.id, input.role, now],
  );

  return listDocumentShares(documentId);
}

export async function revokeShare(
  documentId: string,
  actorUserId: string,
  targetUserId: string,
): Promise<DocumentShare[]> {
  const row = await getDocumentAccessRow(documentId, actorUserId);
  if (!row) {
    throw new ServiceError(404, 'Document not found.');
  }

  if (row.owner_id !== actorUserId) {
    throw new ServiceError(403, 'Only the document owner can revoke access.');
  }

  const db = await ensureDbReady();
  const result = await db.execute(
    'DELETE FROM document_shares WHERE document_id = ? AND user_id = ?',
    [documentId, targetUserId],
  );

  if (result.rowsAffected === 0) {
    throw new ServiceError(404, 'Share entry not found.');
  }

  return listDocumentShares(documentId);
}
