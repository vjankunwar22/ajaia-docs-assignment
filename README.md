# Ajaia Docs — Lightweight Collaborative Document Workspace

A focused full-stack collaborative document editor built for the **Ajaia LLC — AI-Native Full Stack Developer Assignment**.

- **Live Deployment:** `https://[YOUR-VERCEL-APP].vercel.app` *(replace after Vercel deploy)*
- **Health Check:** `GET /api/health`

---

## Core Capabilities

1. **Document Creation & Rich-Text Editing**
   - Create, rename, edit, save (debounced autosave + explicit **Save** / `Cmd+S`), delete (owner-only), and reopen documents.
   - Built on **Tiptap (ProseMirror)** with **Bold**, **Italic**, **Underline**, **Headings (H1 / H2 / H3)**, **Bulleted Lists**, **Numbered Lists**, and **Undo / Redo**.
   - Server-side HTML sanitization (`sanitize-html`) strips unsafe markup before persistence.

2. **File Upload & Import**
   - Upload existing files and convert them directly into new editable rich-text documents.
   - **Supported file types:** `.txt`, `.md`, and `.docx` (**max 5 MB**).
   - Headings, bold/italic formatting, and lists in `.md` (via `marked`) and `.docx` (via `mammoth`) are preserved; unsupported extensions, empty files, and oversized files are rejected on both client and server with clear feedback.
   - Sample files are included in `samples/` (`q4-launch-retro.md`, `customer-feedback.txt`) for quick testing.

3. **Role-Based Document Sharing**
   - Every document has an explicit **Owner** and supports granting, updating, or revoking access for teammates with **`Can edit` (Editor)** or **`Can view` (Viewer)** roles.
   - Dashboard clearly distinguishes **All Documents**, **Owned by me**, and **Shared with me**, with role badges (`Owner`, `Shared · Can edit`, `Shared · View only`).
   - Authorization is enforced on every backend API route (Viewers receive `403` on edits; non-owners receive `403` on delete or share changes).

4. **Reliable Persistence (Production Postgres + Zero-Config Local SQLite)**
   - **Production (Vercel):** Set `DATABASE_URL` to a PostgreSQL connection string (Neon or Supabase). Schema tables, foreign-key/composite indexes, and demo seed records initialize automatically on first request.
   - **Local Development:** Leave `DATABASE_URL` unset and the app automatically uses local SQLite (`./data/ajaia-docs.db` via `@libsql/client`) — zero external setup required for reviewers.

---

## Seeded Test Accounts (For Reviewing Sharing Flows)

Use the **One-Click Demo Account** cards on the sign-in screen, the **top-right Account Switcher** inside the app, or sign in with email + password (`ajaia123`):

| Name | Email | Password | Role Title | Pre-Seeded Access |
|---|---|---|---|---|
| **Alex Rivera** | `alex@ajaia.io` | `ajaia123` | Product Lead | Owns *Q3 Internal Productivity Roadmap* & *Weekly Leadership Notes (Private)*; Viewer on *Engineering Onboarding Checklist* |
| **Maya Chen** | `maya@ajaia.io` | `ajaia123` | Staff Engineer | Owns *Engineering Onboarding Checklist*; Editor on *Q3 Internal Productivity Roadmap* |
| **Jordan Patel** | `jordan@ajaia.io` | `ajaia123` | Design Partner | Viewer on *Q3 Internal Productivity Roadmap* |

---

## Local Setup & Run Instructions

### Prerequisites
- Node.js 20+ and `npm`

### Run Locally (Zero External Setup)
```bash
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

On first load, the app automatically creates `./data/ajaia-docs.db`, applies schema + indexes, and seeds the 3 demo users and 3 starter documents.

### Run Automated Tests
```bash
npm test
```
Runs the Vitest integration suite (`tests/documents-and-sharing.test.ts` and `tests/file-import.test.ts`) against an isolated in-memory SQLite database covering:
- Document CRUD, persistence across reads, and XSS HTML sanitization
- Owner / Editor / Viewer / Revoked access-control rules (`403` enforcement)
- File upload parsing (`.txt`, `.md`) and validation (unsupported types, empty files, >5 MB)
- Signed session token verification and tamper rejection

### Production Build Check
```bash
npm run build
npm run start
```

---

## Deploying to Vercel + Neon/Supabase Postgres

1. Push this repository to GitHub and import it into **Vercel**.
2. Create a free PostgreSQL database in **Neon** (or via Vercel Marketplace → Neon / Supabase).
3. Add environment variables in Vercel Project Settings:
   - `DATABASE_URL` = your PostgreSQL connection string (`postgresql://...?sslmode=require`)
   - `SESSION_SECRET` = any long random string
4. Deploy. On the first request (e.g., `/api/health`), tables, indexes, and seeded demo users/documents are created automatically.

---

## AI-Native Engineering Skills Referenced

This project's workflow and implementation standards were guided by three open-source Agent Skills (installable via GitHub / `skills` CLI):

| Scope | Skill | Source | How It Informed This Build |
|---|---|---|---|
| **Overall SDLC** | **`obra/superpowers`** | [github.com/obra/superpowers](https://github.com/obra/superpowers) (`npx skills add obra/superpowers`) | Plan-before-code discipline, explicit scope cuts, test-first verification, and systematic debugging before completion. |
| **Frontend Craft** | **`frontend-design`** | [agenticskills.io/skills/frontend-design](https://agenticskills.io/skills/frontend-design) / [github.com/anthropics/skills](https://github.com/anthropics/skills) | Deliberate editorial typography and warm-paper/ink workspace aesthetic instead of generic purple-gradient templates. |
| **Backend & Database** | **`supabase-postgres-best-practices`** | [github.com/supabase/agent-skills](https://github.com/supabase/agent-skills) (`npx skills add supabase/agent-skills --skill supabase-postgres-best-practices`) | Explicit PostgreSQL foreign-key and composite indexes (`owner_id + updated_at`, `document_shares`), serverless `pg` connection pool limits/timeouts, and strict parameterized SQL queries. |

---

## Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── auth/{login,logout,me}/route.ts   # Signed HTTP-only session auth
│   │   ├── documents/route.ts                # List accessible docs & create
│   │   ├── documents/[id]/route.ts           # Read, update (owner/editor), delete (owner)
│   │   ├── documents/[id]/shares/route.ts    # Grant/update/revoke collaborator roles
│   │   ├── documents/import/route.ts         # Multipart upload (.txt, .md, .docx)
│   │   └── health/route.ts                   # DB connectivity & dialect check
│   ├── documents/[id]/page.tsx               # Document workspace & 403/404 handling
│   └── page.tsx                              # Auth gate & workspace dashboard
├── components/
│   ├── AccountSwitcher.tsx                   # 1-click demo persona switcher
│   ├── AuthScreen.tsx                        # Quick demo cards + email/password login
│   ├── DashboardClient.tsx                   # All / Owned / Shared tabs, search, actions
│   ├── DocumentEditorClient.tsx              # Inline rename, autosave, Cmd+S, share trigger
│   ├── FileImportModal.tsx                   # Drag-and-drop upload with format callouts
│   ├── RichTextEditor.tsx                    # Tiptap toolbar + read-only viewer banner
│   └── ShareModal.tsx                        # Collaborator management modal
└── lib/
    ├── auth.ts                               # HMAC-SHA256 signed session cookies
    ├── db.ts                                 # Dual Postgres/SQLite adapter + schema + seed
    ├── documents-service.ts                  # Domain logic & RBAC enforcement
    ├── file-import.ts                        # .txt / .md / .docx parsing & validation
    ├── sanitize.ts                           # Server-side HTML sanitization
    └── types.ts                              # Shared TypeScript contracts
tests/
├── documents-and-sharing.test.ts             # CRUD, sanitization & RBAC integration tests
└── file-import.test.ts                       # Upload parser, validation & session token tests
```
