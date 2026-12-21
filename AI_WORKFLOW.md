# AI-Native Workflow Note — Ajaia Docs

## 1. AI Tools & Skills Used
- **Primary Coding Assistant:** Antigravity (AI-assisted planning, scaffolding, refactoring, test authoring, and verification).
- **UI Component System:** **[UIPKGE React Registry](https://uipkge.dev/react/components/)** — installed source-owned accessible Radix + Tailwind CSS v4 components (`dropdown-menu`, `dialog`, `alert-modal`, `select`, `tabs`, `input`, `password-input`, `label`, `avatar`, `badge`, `card`, `tooltip`, `toggle`, `toggle-group`, `file-upload`, `sonner`, `command`, `theme-switch`, `empty-state`, `kbd`, `breadcrumb`, `alert`, `separator`, `context-menu`, `relative-time`, `button`, plus `init` OKLCH theme tokens and `ThemeProvider`).
- **Workflow & Engineering Skills Applied:**
  - **`obra/superpowers`** ([github.com/obra/superpowers](https://github.com/obra/superpowers)): Used to structure work in deliberate phases — plan & scope lock first, decoupled domain layer second, tests and end-to-end verification before declaring completion.
  - **`frontend-design`** ([agenticskills.io/skills/frontend-design](https://agenticskills.io/skills/frontend-design)): Used to audit and refine the visual direction away from generic templated styles into a cohesive warm-paper and obsidian-ink editorial workspace.
  - **`supabase-postgres-best-practices`** ([github.com/supabase/agent-skills](https://github.com/supabase/agent-skills)): Used to audit the database layer for PostgreSQL production readiness (explicit FK/composite indexes and serverless connection pool timeouts).

---

## 2. Where AI Materially Sped Up Work
- **Scaffolding & boilerplate:** Generated the Next.js App Router configuration, TypeScript interfaces, Tiptap toolbar wiring, and REST route handlers cleanly in minutes, freeing time to focus on permissions, UX edge cases, and verification.
- **Dual-dialect SQL adapter:** Rapidly drafted the parameterized `?` → `$1` PostgreSQL/SQLite execution layer so reviewers get zero-setup local dev while Vercel runs persistent Postgres.
- **Test coverage:** Accelerated writing comprehensive Vitest integration cases covering Owner/Editor/Viewer RBAC matrices, XSS sanitization, and multipart file parser edge cases.

---

## 3. What AI-Generated Output I Changed or Rejected
Practical AI engineering means reviewing and overriding generated output whenever it conflicts with reliability, product polish, or production constraints:

1. **Rejected build-time Google Fonts network dependency:** The initial `layout.tsx` imported `Inter` via `next/font/google`, which failed `next build` in restricted/offline environments (`ENOTFOUND fonts.googleapis.com`). Replaced it with a deterministic local system UI font stack so builds succeed anywhere.
2. **Replaced generic AI-looking UI with UIPKGE editorial studio system:** The initial frontend mixed inconsistent `slate`/`stone`/`indigo` Tailwind classes, hand-rolled modals/dropdowns, and native `window.confirm` dialogs. Upgraded to Tailwind CSS v4 + **[UIPKGE](https://uipkge.dev/react/components/)** (`Sage Paper` OKLCH light/dark tokens, `Instrument Serif` + `DM Sans` + `DM Mono`), adding a split editorial sign-in screen, index/sheet workspace views, `⌘K` Command Palette, right-click `ContextMenu`, Radix `DropdownMenu`/`Select`/`Dialog`/`AlertModal`, `FileUpload` dropzone, `ThemeSwitch` with View Transitions, and `Sonner` toast notifications.
3. **Upgraded Tailwind CSS to v4 cleanly for UIPKGE tokens:** Replaced the legacy Tailwind v3 config with `@tailwindcss/postcss` v4 and CSS-first `@theme inline` OKLCH variables so every UIPKGE primitive, dark-mode token, and motion token compiles without mismatch.
4. **Hardened PostgreSQL schema & connection pooling:** The initial schema omitted indexes on foreign keys (`owner_id`, `document_shares.user_id`, `document_shares.document_id`) and serverless pool timeouts. Added explicit indexes and `idleTimeoutMillis` / `connectionTimeoutMillis` limits before finalizing.
5. **Fixed stale client state on back-navigation:** Added prop synchronization in `DashboardClient` so navigating back from the editor to the dashboard reliably reflects renamed titles and updated previews.
6. **Kept auth deliberately scoped:** Avoided overbuilding password hashing/registration/OAuth flows when seeded accounts + HMAC-signed HTTP-only cookies better served reviewer evaluation under the timebox.

---

## 4. How I Verified Correctness, UX Quality, and Reliability
- **Automated integration tests (`npm test`):** Verified 7 Vitest test cases across document persistence, HTML XSS sanitization, Owner/Editor/Viewer/Revoked `403` access rules, `.txt`/`.md` parsing, unsupported/oversized file rejection, and signed cookie tamper detection.
- **Static & production build gates:** Ran `npx tsc --noEmit` (strict TypeScript) and `npm run build` (Next.js production compilation & ESLint/type checks) with zero errors.
- **Manual end-to-end verification:** Tested create, rename, rich-text formatting, page-refresh persistence, `.md`/`.txt`/`.docx` file import, and two-user Owner/Editor/Viewer sharing flows in the browser.
