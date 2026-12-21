# Portal Submission Paste-Ready Text (Copy everything below the line into the portal's Markdown box)

---

# Ajaia Docs — Submission (Vision Kunwar)

## Links
- **Google Drive Folder (All Deliverables):** `https://drive.google.com/drive/folders/[PASTE-FOLDER-ID]`
- **Live Deployed Product URL:** `https://[PASTE-YOUR-VERCEL-URL].vercel.app`
- **Walkthrough Video (3–5 min):** `https://[PASTE-YOUR-VIDEO-URL]`

---

## Test Accounts (For Reviewing Sharing Flows)
You can switch between all 3 seeded accounts in **one click** on the sign-in screen or via the **top-right account menu** inside the app. Standard email/password sign-in also works using password **`ajaia123`**:

| User | Email | Demo Password | Pre-Seeded Context |
|---|---|---|---|
| **Alex Rivera** | `alex@ajaia.io` | `ajaia123` | Owns *Q3 Internal Productivity Roadmap* (shared with Maya as Editor, Jordan as Viewer) & *Weekly Leadership Notes (Private)*; Viewer on Maya's doc |
| **Maya Chen** | `maya@ajaia.io` | `ajaia123` | Owns *Engineering Onboarding Checklist*; Editor on Alex's roadmap |
| **Jordan Patel** | `jordan@ajaia.io` | `ajaia123` | Viewer (read-only) on Alex's roadmap |

---

## Local Setup & Run Instructions
Zero external database setup is required locally (automatically creates `./data/ajaia-docs.db` via SQLite and seeds demo users/docs; in production on Vercel, `DATABASE_URL` connects to PostgreSQL):

```bash
npm install
npm run dev
# Open http://localhost:3000
```

Run automated tests:
```bash
npm test
```

**Supported File Upload Types:** `.txt`, `.md`, and `.docx` (max 5 MB) — converted into new editable rich-text documents. Sample files are included in `samples/`.

---

## Scope Summary

### What Is Working
- **Rich-text editing & persistence:** Create, rename, edit (Bold, Italic, Underline, H1/H2/H3, Bulleted & Numbered lists, Undo/Redo), debounced autosave + explicit Save (`Cmd/Ctrl+S`), delete (owner-only), and full reload persistence.
- **File upload import:** Drag-and-drop or browse `.txt`, `.md`, `.docx` files into editable rich-text documents with client + server validation and HTML sanitization.
- **Role-based sharing:** Explicit document Owner, grant/update/revoke collaborator roles (`Can edit` / `Can view`), visible **Owned by me** vs. **Shared with me** workspace tabs and badges, and strict server-side `403` enforcement.
- **Automated tests & deployment:** 7 Vitest integration tests covering CRUD, XSS sanitization, RBAC sharing rules, upload parsing/validation, and signed session tokens; live deployment on Vercel + Postgres.

### Intentionally Deprioritized
- Real-time multi-cursor CRDT/WebSocket syncing
- Full OAuth/SSO user registration
- Comments, document export, and version history

### What I Would Build Next (With Another 2–4 Hours)
1. Optimistic concurrency control (`version` check on save) to warn when two editors save overlapping changes.
2. Export to Markdown / PDF and revision history snapshots.
3. End-to-end Playwright test coverage in CI.

---

## AI-Native Skills Used
- **Overall Workflow:** `obra/superpowers` (`https://github.com/obra/superpowers`)
- **Frontend Craft:** `frontend-design` (`https://agenticskills.io/skills/frontend-design`)
- **Backend & Postgres Best Practices:** `supabase-postgres-best-practices` (`https://github.com/supabase/agent-skills`)
