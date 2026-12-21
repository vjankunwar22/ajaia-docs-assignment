# Submission Inventory — Ajaia Docs

**Candidate:** Vision Kunwar (`vjankunwar22@gmail.com`)
**Role:** AI-Native Full Stack Developer — Ajaia LLC

---

## Links
- **Live Deployment URL:** https://ajaia-docs-assignment-five.vercel.app
- **GitHub Repository:** https://github.com/vjankunwar22/ajaia-docs-assignment
- **Walkthrough Video URL:** https://drive.google.com/file/d/1vli6QXtZ7FVbIJ9nHCdfwoQSKRZDgigx/view?usp=drive_link *(also in `VIDEO_URL.txt`)*

---

## Exact Contents Included in This Submission
1. **Source Code** — Full Next.js (App Router, TypeScript) + Tailwind CSS v4 + **[UIPKGE](https://uipkge.dev/react/components/)** React component library (`src/components/ui/`) + Tiptap full-stack application (`src/`, `tests/`, `samples/`, configs).
2. **`README.md`** — Local setup, test commands, supported file types (`.txt`, `.md`, `.docx`, max 5 MB), seeded accounts, Vercel + Postgres deployment steps, and AI skills referenced.
3. **`ARCHITECTURE.md`** — Concise architecture note covering prioritization, schema/indexing, dual Postgres/SQLite persistence, security choices, tradeoffs, and next steps.
4. **`AI_WORKFLOW.md`** — AI-native workflow note covering tools/skills used, acceleration areas, specific AI outputs changed/rejected, and verification steps.
5. **`SUBMISSION.md`** — This inventory and status summary.
6. **`VIDEO_URL.txt`** — Direct link to the 3–5 minute walkthrough video.
7. **`samples/`** — Sample `.md` and `.txt` files ready to test the file upload workflow.
8. **`screenshots/`** — Key product screenshots (Sign-In, Dashboard Owned vs. Shared, Rich-Text Editor, Share Modal, File Import).

---

## Seeded Test Accounts (For Reviewing Sharing Flows)
One-click switching is available on the login screen and in the top-right header menu. Standard email login also works with demo password **`ajaia123`**:
- `alex@ajaia.io` — Alex Rivera (Product Lead)
- `maya@ajaia.io` — Maya Chen (Staff Engineer)
- `jordan@ajaia.io` — Jordan Patel (Design Partner)

---

## Feature Status

### What Is Working End-to-End
- Document creation, inline rename, rich-text editing (Bold, Italic, Underline, H1/H2/H3, Bulleted & Numbered lists, Undo/Redo), autosave + manual save (`Cmd/Ctrl+S`), delete (owner-only), and full persistence across browser refreshes.
- File upload import for `.txt`, `.md`, and `.docx` (max 5 MB) converting files into editable rich-text documents, with explicit supported-format notes in both the UI and `README.md` and client/server validation.
- Multi-user sharing with explicit Document Owner, granting/updating/revoking **Editor** (`Can edit`) and **Viewer** (`Can view`) roles, clear **Owned by me** vs. **Shared with me** dashboard views, and backend `403` access enforcement.
- Server-side HTML sanitization (`sanitize-html`) and signed HTTP-only session cookies.
- **Editorial UI powered by UIPKGE (`uipkge.dev/react/components/`):** Sage Paper OKLCH light/dark theme (`ThemeSwitch`), `⌘K` Command Palette (`CommandDialog`), Index & Sheet workspace views (`ToggleGroup`, `Tabs`, `Card`), right-click `ContextMenu` & `DropdownMenu` actions, Radix `Dialog`/`AlertModal`/`Select`, `FileUpload` dropzone, `Breadcrumb` editor navigation, `Tooltip` + `Kbd` shortcut hints, `RelativeTime` timestamps, and `Sonner` toasts.
- Automated Vitest integration test suite (`npm test` — 7 passing tests).

### Intentionally Out of Scope / Incomplete
- Real-time multi-cursor collaborative editing (WebSockets/CRDTs).
- Full OAuth/SSO user registration (uses seeded demo accounts as permitted).
- Inline comments, document export, and revision history.

### What I Would Build Next (With Another 2–4 Hours)
1. Optimistic locking (`version` check on `PATCH`) to detect concurrent edits between two editors.
2. Export to Markdown / PDF and lightweight revision snapshots.
3. Playwright browser E2E tests in CI alongside the Vitest suite.
