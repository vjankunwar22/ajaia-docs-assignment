'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  FileText,
  Loader2,
  Save,
  Share2,
} from 'lucide-react';
import type { DocumentDetail, User } from '@/lib/types';
import { AccountSwitcher } from './AccountSwitcher';
import { RichTextEditor } from './RichTextEditor';
import { RoleBadge } from './RoleBadge';
import { ShareModal } from './ShareModal';

type SaveState = 'saved' | 'dirty' | 'saving' | 'error';

interface DocumentEditorClientProps {
  currentUser: User;
  users: User[];
  initialDocument: DocumentDetail;
}

function countWords(html: string): number {
  const plain = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!plain) return 0;
  return plain.split(' ').length;
}

export function DocumentEditorClient({
  currentUser,
  users,
  initialDocument,
}: DocumentEditorClientProps) {
  const router = useRouter();
  const [doc, setDoc] = useState<DocumentDetail>(initialDocument);
  const [title, setTitle] = useState(initialDocument.title);
  const [content, setContent] = useState(initialDocument.content);
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  const canEdit = doc.accessRole === 'owner' || doc.accessRole === 'editor';

  // Keep latest values in refs for debounced autosave and Cmd+S
  const latestRef = useRef({ title, content, savedTitle: doc.title, savedContent: doc.content });
  latestRef.current.title = title;
  latestRef.current.content = content;

  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persistChanges = useCallback(async () => {
    if (!canEdit) return;
    const { title: curTitle, content: curContent, savedTitle, savedContent } = latestRef.current;

    if (curTitle === savedTitle && curContent === savedContent) {
      setSaveState('saved');
      return;
    }

    const trimmedTitle = curTitle.trim();
    if (!trimmedTitle) {
      setSaveState('error');
      setSaveError('Document title cannot be empty.');
      return;
    }

    setSaveState('saving');
    setSaveError(null);
    try {
      const res = await fetch(`/api/documents/${doc.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: trimmedTitle, content: curContent }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveState('error');
        setSaveError(data.error || 'Failed to save changes.');
        return;
      }

      const updated = data.document as DocumentDetail;
      setDoc(updated);
      latestRef.current.savedTitle = updated.title;
      latestRef.current.savedContent = updated.content;
      setSaveState('saved');
    } catch {
      setSaveState('error');
      setSaveError('Network error while saving.');
    }
  }, [canEdit, doc.id]);

  // Debounced autosave 1.2s after edits
  const scheduleAutosave = useCallback(() => {
    if (!canEdit) return;
    setSaveState('dirty');
    setSaveError(null);
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
    }
    autosaveTimerRef.current = setTimeout(() => {
      void persistChanges();
    }, 1200);
  }, [canEdit, persistChanges]);

  useEffect(() => {
    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, []);

  // Cmd+S / Ctrl+S manual save shortcut
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
        void persistChanges();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [persistChanges]);

  // Warn before closing tab with unsaved changes
  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (saveState === 'dirty' || saveState === 'saving') {
        e.preventDefault();
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [saveState]);

  function handleTitleChange(next: string) {
    setTitle(next);
    scheduleAutosave();
  }

  function handleContentChange(nextHtml: string) {
    setContent(nextHtml);
    scheduleAutosave();
  }

  const wordCount = countWords(content);

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F3EE]">
      {/* Sticky Document Top Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white">
        <div className="mx-auto flex h-[61px] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Link
              href="/"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              title="Back to Workspace"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Workspace</span>
            </Link>

            <div className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 sm:flex">
              <FileText className="h-4 w-4" />
            </div>

            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              {canEdit ? (
                <input
                  type="text"
                  aria-label="Document title"
                  value={title}
                  maxLength={160}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  onBlur={() => {
                    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
                    void persistChanges();
                  }}
                  placeholder="Untitled Document"
                  className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 py-1 text-base font-semibold text-slate-900 outline-none transition hover:border-slate-200 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
                />
              ) : (
                <h1 className="truncate px-1 text-base font-semibold text-slate-900">{title}</h1>
              )}
              <div className="hidden md:block">
                <RoleBadge role={doc.accessRole} compact />
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Save status pill */}
            {canEdit && (
              <div className="hidden items-center gap-1.5 text-xs sm:flex">
                {saveState === 'saving' && (
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Saving...
                  </span>
                )}
                {saveState === 'saved' && (
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <Check className="h-3.5 w-3.5" />
                    Saved
                  </span>
                )}
                {saveState === 'dirty' && (
                  <span className="text-amber-700">Unsaved changes</span>
                )}
                {saveState === 'error' && (
                  <span className="text-rose-600">Save failed</span>
                )}
              </div>
            )}

            {canEdit && (
              <button
                type="button"
                disabled={saveState === 'saving'}
                onClick={() => {
                  if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
                  void persistChanges();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
                title="Save now (Cmd/Ctrl+S)"
              >
                <Save className="h-4 w-4 text-slate-500" />
                <span className="hidden sm:inline">Save</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-stone-800"
            >
              <Share2 className="h-4 w-4" />
              <span>Share</span>
              {doc.shares.length > 0 && (
                <span className="rounded-full bg-stone-700 px-1.5 py-0.2 text-xs">
                  {doc.shares.length}
                </span>
              )}
            </button>

            <AccountSwitcher
              currentUser={currentUser}
              users={users}
              onSwitchSuccess={() => router.refresh()}
            />
          </div>
        </div>
      </header>

      {saveError && (
        <div className="border-b border-rose-200 bg-rose-50 px-4 py-2 text-center text-xs font-medium text-rose-700">
          <span className="inline-flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5" />
            {saveError}
          </span>
        </div>
      )}

      {/* Rich Text Editor Canvas */}
      <main className="flex-1">
        <RichTextEditor
          key={`${doc.id}-${currentUser.id}`}
          initialContent={content}
          editable={canEdit}
          onChange={handleContentChange}
        />
      </main>

      {/* Subtle Footer Metadata */}
      <footer className="border-t border-slate-200 bg-white py-2.5 text-xs text-slate-500">
        <div className="mx-auto flex max-w-[848px] flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span>Owner: {doc.ownerName}</span>
            {doc.sourceFilename && (
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                Imported from {doc.sourceFilename}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span>
              {wordCount} {wordCount === 1 ? 'word' : 'words'}
            </span>
            <span>Last saved {new Date(doc.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        </div>
      </footer>

      <ShareModal
        open={shareOpen}
        documentId={doc.id}
        documentTitle={title || doc.title}
        ownerName={doc.ownerName}
        ownerEmail={doc.ownerEmail}
        ownerAvatarColor={doc.ownerAvatarColor}
        accessRole={doc.accessRole}
        shares={doc.shares}
        workspaceUsers={users}
        onClose={() => setShareOpen(false)}
        onSharesUpdated={(updatedShares) =>
          setDoc((prev) => ({
            ...prev,
            shares: updatedShares,
            shareCount: updatedShares.length,
          }))
        }
      />
    </div>
  );
}
