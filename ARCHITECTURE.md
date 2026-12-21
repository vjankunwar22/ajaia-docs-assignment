# Architecture Note — Ajaia Docs

## 1. Product Prioritization & Scope Philosophy

With a strict 4–6 hour delivery window, I prioritized **depth and reliability across the core document lifecycle** rather than shipping shallow clones of secondary Google Docs features.

### What Was Prioritized
1. **Coherent, glitch-free rich-text editing:** Used **Tiptap (ProseMirror)** instead of raw `contentEditable` so Bold, Italic, Underline, Headings (H1–H3), and Bullet/Numbered lists behave predictably across browsers and serialize cleanly to HTML.
2. **Product-relevant file upload:** Chose **import-to-editable-document** for `.txt`, `.md`, and `.docx` files (up to 5 MB), preserving document structure rather than storing opaque binary blobs.
3. **Real backend access control for sharing:** Modeled explicit ownership and collaborator roles (`Owner`, `Editor`, `Viewer`) in a relational join table (`document_shares`) and enforced permissions on every API handler — not just in the UI.
4. **Zero-friction evaluation locally and in production:** Built a dual-mode SQL layer that uses **PostgreSQL** (`pg`) when `DATABASE_URL` is configured (Vercel + Neon/Supabase) and falls back cleanly to **local SQLite** (`@libsql/client`) when running locally without external services.
5. **Security & data hygiene:** Server-side HTML sanitization (`sanitize-html`), parameterized SQL queries, HMAC-SHA256 signed HTTP-only session cookies, and explicit input/file validation.

---

## 2. System Architecture

```text
Browser (React / Tiptap Editor / Dashboard)
   │  HTTP + Signed HTTP-only Cookie (ajaia_session)
   ▼
Next.js App Router (Server Components + REST API Route Handlers)
   │
   ▼
Domain Service Layer (src/lib/documents-service.ts, src/lib/file-import.ts)
   │  • Enforces Owner / Editor / Viewer RBAC
   │  • Validates titles, file types, sizes
   │  • Sanitizes HTML before persistence
   ▼
SQL Persistence Adapter (src/lib/db.ts)
   ├── Production: PostgreSQL via pg Pool (DATABASE_URL)
   └── Local / Tests: SQLite via @libsql/client (file:./data/ajaia-docs.db or :memory:)
```

### Data Model & Indexing
Three normalized tables with foreign-key cascading deletes and explicit PostgreSQL indexes (guided by `supabase-postgres-best-practices`, since Postgres does not automatically index foreign keys):

- `users (id, name, email UNIQUE, role_title, avatar_color, created_at)`
- `documents (id, title, content, owner_id → users.id, source_filename, created_at, updated_at)`
  - Index: `idx_documents_owner_updated (owner_id, updated_at DESC)`
- `document_shares (id, document_id → documents.id, user_id → users.id, role CHECK ('editor'|'viewer'), created_at, UNIQUE(document_id, user_id))`
  - Indexes: `idx_document_shares_user_doc (user_id, document_id)` and `idx_document_shares_doc (document_id)`

---

## 3. Key Implementation Tradeoffs

| Decision | Choice Made | Tradeoff & Rationale |
|---|---|---|
| **UI Layer** | Source-owned [UIPKGE](https://uipkge.dev/react/components/) React components + Tailwind CSS v4 (OKLCH tokens) | Adopted accessible Radix-backed primitives (`dropdown-menu`, `dialog`, `alert-modal`, `select`, `tabs`, `command`, `context-menu`, `file-upload`, `sonner`, `theme-switch`, `toggle-group`, `tooltip`, `breadcrumb`, `relative-time`, etc.) directly inside `src/components/ui/` with zero upstream npm UI lock-in and full light/dark mode support. |
| **Persistence Adapter** | Thin parameterized SQL wrapper supporting Postgres & SQLite | Avoided ORM build/binary friction on Vercel while guaranteeing identical SQL semantics across local dev, Vitest (`:memory:`), and production Postgres. |
| **Auth Model** | Seeded team accounts + signed HTTP-only cookie + 1-click switcher | Avoided spending 90+ minutes on signup/email verification/OAuth so reviewers can test multi-user sharing in two clicks while preserving real server-side session verification. |
| **Save Semantics** | Debounced autosave (1.2s) + explicit Save (`Cmd/Ctrl+S`) | Last-write-wins HTTP `PATCH` gives clear save states and persistence without the operational complexity of WebSocket/CRDT servers. |
| **Storage Format** | Sanitized HTML | Directly compatible with Tiptap, `marked`, and `mammoth`, while keeping preview extraction and sanitization straightforward. |

---

## 4. Intentionally Deprioritized & Next 2–4 Hours

### Intentionally Deprioritized
- Real-time multi-cursor CRDT/WebSocket editing (Yjs / Hocuspocus)
- Production OAuth/SSO & user registration flows
- Nested folders, inline commenting threads, and revision history
- Binary file attachments alongside documents (focused on import-to-editable-doc)

### What I Would Build Next (With Another 2–4 Hours)
1. **Optimistic concurrency protection (`version` / `updated_at` check on `PATCH`)** to warn users if another editor modified the doc since it was opened.
2. **Document export to Markdown & PDF** plus lightweight **version snapshots** on explicit save.
3. **Playwright E2E tests** running in CI alongside the existing Vitest integration suite.
4. **Pagination & full-text search** on the workspace API for large document counts.
