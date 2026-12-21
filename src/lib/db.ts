import fs from 'node:fs';
import path from 'node:path';
import { createClient, type Client as LibSqlClient, type InValue } from '@libsql/client';
import { Pool } from 'pg';

export type SqlParam = string | number | boolean | null;

export interface SqlExecutor {
  dialect: 'postgres' | 'sqlite';
  query<T = Record<string, unknown>>(sql: string, params?: SqlParam[]): Promise<T[]>;
  execute(sql: string, params?: SqlParam[]): Promise<{ rowsAffected: number }>;
  close(): Promise<void>;
}

function toPostgresPlaceholders(sql: string): string {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

class PostgresExecutor implements SqlExecutor {
  dialect = 'postgres' as const;
  private pool: Pool;

  constructor(connectionString: string) {
    const needsSsl =
      connectionString.includes('sslmode=require') ||
      connectionString.includes('neon.tech') ||
      connectionString.includes('supabase.co') ||
      connectionString.includes('supabase.com') ||
      process.env.NODE_ENV === 'production';

    this.pool = new Pool({
      connectionString,
      ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
      max: 5,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 15_000,
    });
  }

  async query<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []): Promise<T[]> {
    const result = await this.pool.query(toPostgresPlaceholders(sql), params);
    return result.rows as T[];
  }

  async execute(sql: string, params: SqlParam[] = []): Promise<{ rowsAffected: number }> {
    const result = await this.pool.query(toPostgresPlaceholders(sql), params);
    return { rowsAffected: result.rowCount ?? 0 };
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

class SqliteExecutor implements SqlExecutor {
  dialect = 'sqlite' as const;
  private client: LibSqlClient;

  constructor(url: string) {
    if (url.startsWith('file:')) {
      const rawPath = url.slice('file:'.length);
      if (rawPath && rawPath !== ':memory:') {
        const dir = path.dirname(path.resolve(rawPath));
        fs.mkdirSync(dir, { recursive: true });
      }
    }
    this.client = createClient({ url });
  }

  async query<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []): Promise<T[]> {
    const result = await this.client.execute({
      sql,
      args: params as InValue[],
    });
    return result.rows.map((row) => ({ ...row })) as T[];
  }

  async execute(sql: string, params: SqlParam[] = []): Promise<{ rowsAffected: number }> {
    const result = await this.client.execute({
      sql,
      args: params as InValue[],
    });
    return { rowsAffected: result.rowsAffected };
  }

  async close(): Promise<void> {
    this.client.close();
  }
}

const globalForDb = globalThis as unknown as {
  __ajaiaDbExecutor?: SqlExecutor;
  __ajaiaDbInitPromise?: Promise<void>;
};

export function getDbExecutor(): SqlExecutor {
  if (!globalForDb.__ajaiaDbExecutor) {
    const dbUrl = (
      process.env.DATABASE_URL ||
      process.env.POSTGRES_URL ||
      process.env.DATABASE_URL_POOLED ||
      process.env.POSTGRES_PRISMA_URL ||
      ''
    ).trim();
    if (dbUrl && (dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://'))) {
      globalForDb.__ajaiaDbExecutor = new PostgresExecutor(dbUrl);
    } else {
      const defaultSqlitePath = process.env.VERCEL
        ? 'file:/tmp/ajaia-docs.db'
        : 'file:./data/ajaia-docs.db';
      const sqliteUrl = process.env.SQLITE_URL?.trim() || defaultSqlitePath;
      globalForDb.__ajaiaDbExecutor = new SqliteExecutor(sqliteUrl);
    }
  }
  return globalForDb.__ajaiaDbExecutor;
}

export async function resetDbForTests(sqliteUrl = ':memory:'): Promise<void> {
  if (globalForDb.__ajaiaDbExecutor) {
    await globalForDb.__ajaiaDbExecutor.close();
  }
  globalForDb.__ajaiaDbExecutor = new SqliteExecutor(sqliteUrl);
  globalForDb.__ajaiaDbInitPromise = undefined;
  await ensureDbReady();
}

export const SEEDED_USERS = [
  {
    id: 'user-alex',
    name: 'Alex Rivera',
    email: 'alex@ajaia.io',
    roleTitle: 'Product Lead',
    avatarColor: '#2563EB',
  },
  {
    id: 'user-maya',
    name: 'Maya Chen',
    email: 'maya@ajaia.io',
    roleTitle: 'Staff Engineer',
    avatarColor: '#059669',
  },
  {
    id: 'user-jordan',
    name: 'Jordan Patel',
    email: 'jordan@ajaia.io',
    roleTitle: 'Design Partner',
    avatarColor: '#7C3AED',
  },
] as const;

async function initializeSchemaAndSeed(db: SqlExecutor): Promise<void> {
  if (db.dialect === 'sqlite') {
    await db.execute('PRAGMA foreign_keys = ON');
  }

  await db.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      role_title TEXT NOT NULL,
      avatar_color TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      source_filename TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS document_shares (
      id TEXT PRIMARY KEY,
      document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT NOT NULL CHECK (role IN ('editor', 'viewer')),
      created_at TEXT NOT NULL,
      UNIQUE(document_id, user_id)
    )
  `);

  // Explicit FK & query indexes (PostgreSQL does not auto-index foreign keys)
  await db.execute(
    'CREATE INDEX IF NOT EXISTS idx_documents_owner_updated ON documents (owner_id, updated_at DESC)',
  );
  await db.execute(
    'CREATE INDEX IF NOT EXISTS idx_document_shares_user_doc ON document_shares (user_id, document_id)',
  );
  await db.execute(
    'CREATE INDEX IF NOT EXISTS idx_document_shares_doc ON document_shares (document_id)',
  );

  await db.execute(`
    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `);

  const now = new Date().toISOString();

  for (const user of SEEDED_USERS) {
    await db.execute(
      `INSERT INTO users (id, name, email, role_title, avatar_color, created_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO NOTHING`,
      [user.id, user.name, user.email, user.roleTitle, user.avatarColor, now],
    );
  }

  const existingDocs = await db.query<{ count: string | number }>('SELECT COUNT(*) AS count FROM documents');
  const docCount = Number(existingDocs[0]?.count ?? 0);

  const seedClaim = await db.execute(
    `INSERT INTO app_meta (key, value) VALUES ('demo_docs_seeded', '1') ON CONFLICT (key) DO NOTHING`,
  );

  if (seedClaim.rowsAffected === 1 && docCount === 0) {
    const t1 = new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString();
    const t2 = new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString();
    const t3 = new Date(Date.now() - 1000 * 60 * 35).toISOString();

    await db.execute(
      `INSERT INTO documents (id, title, content, owner_id, source_filename, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO NOTHING`,
      [
        'doc-q3-roadmap',
        'Q3 Internal Productivity Roadmap',
        `<h1>Q3 Internal Productivity Roadmap</h1>
<p>Welcome to <strong>Ajaia Docs</strong> — our lightweight internal workspace for fast team alignment.</p>
<h2>Core Priorities</h2>
<ul>
  <li><strong>Document Editing:</strong> Clean rich-text formatting with headings, emphasis, and lists.</li>
  <li><strong>Fast File Import:</strong> Bring existing <em>.txt</em>, <em>.md</em>, and <em>.docx</em> drafts straight into the workspace.</li>
  <li><strong>Clear Sharing:</strong> Explicit ownership with <u>Editor</u> and <u>Viewer</u> permissions.</li>
</ul>
<h2>Next Milestones</h2>
<ol>
  <li>Gather engineering feedback on import fidelity.</li>
  <li>Review sharing permissions with design and operations leads.</li>
  <li>Plan Phase 2 features: comments, export, and version history.</li>
</ol>`,
        'user-alex',
        null,
        t1,
        t2,
      ],
    );

    await db.execute(
      `INSERT INTO documents (id, title, content, owner_id, source_filename, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO NOTHING`,
      [
        'doc-eng-onboarding',
        'Engineering Onboarding Checklist',
        `<h1>Engineering Onboarding Checklist</h1>
<p>Everything a new engineer needs during their first week at Ajaia.</p>
<h2>Day 1 Setup</h2>
<ol>
  <li>Verify repository access and local development environment.</li>
  <li>Read the <strong>Architecture Overview</strong> and review open RFCs.</li>
  <li>Pair with an onboarding buddy on a starter ticket.</li>
</ol>
<h2>Key Links &amp; Notes</h2>
<ul>
  <li>All shared documents appear under <em>Shared with me</em> with role badges.</li>
  <li>Only document owners can delete documents or change collaborator permissions.</li>
</ul>`,
        'user-maya',
        'onboarding-notes.md',
        t2,
        t3,
      ],
    );

    await db.execute(
      `INSERT INTO documents (id, title, content, owner_id, source_filename, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO NOTHING`,
      [
        'doc-alex-scratchpad',
        'Weekly Leadership Notes (Private)',
        `<h2>Weekly Leadership Notes</h2>
<p>This document is <strong>private to Alex</strong> until shared with the team.</p>
<ul>
  <li>Finalize Q3 hiring targets for full-stack roles.</li>
  <li>Review demo walkthrough feedback.</li>
</ul>`,
        'user-alex',
        null,
        t3,
        t3,
      ],
    );

    // Seed sharing relationships so Owned vs. Shared works immediately on first login
    await db.execute(
      `INSERT INTO document_shares (id, document_id, user_id, role, created_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (document_id, user_id) DO NOTHING`,
      ['share-1', 'doc-q3-roadmap', 'user-maya', 'editor', t2],
    );

    await db.execute(
      `INSERT INTO document_shares (id, document_id, user_id, role, created_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (document_id, user_id) DO NOTHING`,
      ['share-2', 'doc-q3-roadmap', 'user-jordan', 'viewer', t2],
    );

    await db.execute(
      `INSERT INTO document_shares (id, document_id, user_id, role, created_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (document_id, user_id) DO NOTHING`,
      ['share-3', 'doc-eng-onboarding', 'user-alex', 'viewer', t3],
    );
  }
}

export async function ensureDbReady(): Promise<SqlExecutor> {
  const db = getDbExecutor();
  if (!globalForDb.__ajaiaDbInitPromise) {
    globalForDb.__ajaiaDbInitPromise = initializeSchemaAndSeed(db).catch((err) => {
      globalForDb.__ajaiaDbInitPromise = undefined;
      throw err;
    });
  }
  await globalForDb.__ajaiaDbInitPromise;
  return db;
}
