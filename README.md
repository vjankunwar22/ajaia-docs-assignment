# Ajaia Docs — Lightweight Collaborative Document Workspace

A focused full-stack collaborative document editor built for the **Ajaia LLC — AI-Native Full Stack Developer Assignment**.

- **Live Deployment:** https://ajaia-docs-assignment-five.vercel.app
- **GitHub Repository:** https://github.com/vjankunwar22/ajaia-docs-assignment
- **Health Check:** https://ajaia-docs-assignment-five.vercel.app/api/health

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

## UI System & UIPKGE Components (`uipkge.dev`)

The frontend is built on **Tailwind CSS v4** and source-owned React components from **[UIPKGE](https://uipkge.dev/react/components/)** (`src/components/ui/`), using UIPKGE's **Sage Paper OKLCH** light/dark palette paired with `Instrument Serif`, `DM Sans`, and `DM Mono` typography.

| Category | UIPKGE Components Used | Where Used in Ajaia Docs |
|---|---|---|
| **Theme & Bootstrap** | `init` (`tailwind`, `utils` `cn()`, `use-theme` / `ThemeProvider`), `theme-switch` | Global OKLCH light/dark tokens + circular View Transition theme toggle in sign-in, dashboard, and editor headers |
| **Menus & Navigation** | `dropdown-menu`, `context-menu`, `command`, `breadcrumb`, `tabs` | Account persona switcher, document row/card `⋯` action menus, right-click document context menus, `⌘K` quick-jump command palette, `Desk / Title` editor breadcrumb, and `All / Owned by me / Shared with me` animated underline tabs |
| **Modals & Feedback** | `dialog`, `alert-modal`, `sonner`, `alert`, `tooltip`, `empty-state` | Share & Permissions modal, File Import modal, destructive delete confirmation (`AlertModal` replacing `window.confirm`), live toast notifications, inline error & view-only banners, shortcut tooltips, and workspace empty states |
| **Forms & Controls** | `button`, `input` (`Input`, `InputGroup`), `password-input`, `label`, `select`, `file-upload`, `toggle`, `toggle-group` | Sign-in form with show/hide password toggle, dashboard search & list/grid layout switch, Radix permission dropdowns (`Can edit` / `Can view`), drag-and-drop file import dropzone, and Tiptap formatting ribbon |
| **Display & Metadata** | `card`, `avatar`, `badge`, `kbd`, `separator`, `relative-time` | Sheet-grid document cards, 403/404 access card, user initials avatars, semantic Owner/Editor/Viewer role badges, keyboard shortcut chips (`⌘K`, `⌘S`, `⌘B`, `⌘I`, `⌘U`), hairline dividers, and live relative timestamps |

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
│   ├── ui/                                   # Source-owned UIPKGE React components (uipkge.dev)
│   ├── theme-provider.tsx                    # UIPKGE next-themes ThemeProvider
│   ├── AccountSwitcher.tsx                   # 1-click demo persona DropdownMenu
│   ├── AuthScreen.tsx                        # Editorial split sign-in screen
│   ├── DashboardClient.tsx                   # Tabs, search, List/Grid views, ⌘K palette, ContextMenu, AlertModal
│   ├── DocumentEditorClient.tsx              # Breadcrumb header, inline rename, autosave, Cmd+S, share trigger
│   ├── FileImportModal.tsx                   # Dialog + FileUpload drag-and-drop import
│   ├── RichTextEditor.tsx                    # Tiptap sheet + Toggle/ToggleGroup/Tooltip toolbar
│   └── ShareModal.tsx                        # Dialog + Select collaborator permission manager
└── lib/
    ├── auth.ts                               # HMAC-SHA256 signed session cookies
    ├── db.ts                                 # Dual Postgres/SQLite adapter + schema + seed
    ├── documents-service.ts                  # Domain logic & RBAC enforcement
    ├── file-import.ts                        # .txt / .md / .docx parsing & validation
    ├── sanitize.ts                           # Server-side HTML sanitization
    ├── types.ts                              # Shared TypeScript contracts
    └── utils.ts                              # UIPKGE cn() class-merging utility
tests/
├── documents-and-sharing.test.ts             # CRUD, sanitization & RBAC integration tests
└── file-import.test.ts                       # Upload parser, validation & session token tests
```
