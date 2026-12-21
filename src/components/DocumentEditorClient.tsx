'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Check,
  Copy,
  Loader2,
  MoreHorizontal,
  Save,
  Share2,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertModal } from '@/components/ui/alert-modal';
import { Badge } from '@/components/ui/badge';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Kbd } from '@/components/ui/kbd';
import { RelativeTime } from '@/components/ui/relative-time';
import { ThemeSwitch } from '@/components/ui/theme-switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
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
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isOwner = doc.accessRole === 'owner';
  const canEdit = isOwner || doc.accessRole === 'editor';

  const latestRef = useRef({ title, content, savedTitle: doc.title, savedContent: doc.content });
  latestRef.current.title = title;
  latestRef.current.content = content;

  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persistChanges = useCallback(
    async (manual = false) => {
      if (!canEdit) return;
      const { title: curTitle, content: curContent, savedTitle, savedContent } = latestRef.current;

      if (curTitle === savedTitle && curContent === savedContent) {
        setSaveState('saved');
        if (manual) toast.message('All changes already saved');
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
          if (manual) toast.error(data.error || 'Failed to save changes');
          return;
        }

        const updated = data.document as DocumentDetail;
        setDoc(updated);
        latestRef.current.savedTitle = updated.title;
        latestRef.current.savedContent = updated.content;
        setSaveState('saved');
        if (manual) toast.success('Document saved');
      } catch {
        setSaveState('error');
        setSaveError('Network error while saving.');
      }
    },
    [canEdit, doc.id],
  );

  // Debounced autosave 1.2s after edits
  const scheduleAutosave = useCallback(() => {
    if (!canEdit) return;
    setSaveState('dirty');
    setSaveError(null);
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
    }
    autosaveTimerRef.current = setTimeout(() => {
      void persistChanges(false);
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
        void persistChanges(true);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [persistChanges]);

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

  async function handleCopyLink() {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Document link copied');
    } catch {
      toast.message(url);
    }
  }

  async function handleConfirmDelete() {
    if (!isOwner) return;
    setDeleting(true);
    setSaveError(null);
    try {
      const res = await fetch(`/api/documents/${doc.id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message = data.error || 'Could not delete document.';
        setSaveError(message);
        toast.error(message);
        setDeleteOpen(false);
        return;
      }
      toast.success(`Deleted "${title || doc.title}"`);
      setDeleteOpen(false);
      router.push('/');
      router.refresh();
    } catch {
      setSaveError('Network error while deleting document.');
      toast.error('Network error while deleting document.');
      setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  const wordCount = countWords(content);
  const readMins = Math.max(1, Math.ceil(wordCount / 220));

  return (
    <div className="flex min-h-screen flex-col bg-muted/40">
      {/* Sticky Document Top Chrome */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Breadcrumb className="min-w-0 flex-1">
              <BreadcrumbList className="flex-nowrap">
                <BreadcrumbItem className="shrink-0">
                  <BreadcrumbLink asChild>
                    <Link
                      href="/"
                      className="inline-flex items-center gap-2 font-medium text-muted-foreground hover:text-foreground"
                    >
                      <span className="flex size-6 items-center justify-center rounded-sm bg-primary font-display text-sm text-primary-foreground">
                        A
                      </span>
                      <span className="hidden sm:inline">Desk</span>
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="shrink-0" />
                <BreadcrumbItem className="min-w-0 flex-1">
                  <BreadcrumbPage className="flex min-w-0 flex-1 items-center gap-2">
                    {canEdit ? (
                      <input
                        type="text"
                        aria-label="Document title"
                        value={title}
                        maxLength={160}
                        onChange={(e) => handleTitleChange(e.target.value)}
                        onBlur={() => {
                          if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
                          void persistChanges(false);
                        }}
                        placeholder="Untitled Document"
                        className="w-full min-w-0 rounded-md border border-transparent bg-transparent px-2 py-1 text-sm font-medium text-foreground outline-none transition-colors hover:border-border focus:border-ring focus:bg-card"
                      />
                    ) : (
                      <span className="truncate text-sm font-medium text-foreground">{title}</span>
                    )}
                    <div className="hidden shrink-0 md:block">
                      <RoleBadge role={doc.accessRole} compact />
                    </div>
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Quiet save state */}
            {canEdit && (
              <div className="hidden items-center gap-1.5 font-mono text-[11px] sm:flex">
                {saveState === 'saving' && (
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <Loader2 className="size-3 animate-spin" />
                    Saving
                  </span>
                )}
                {saveState === 'saved' && (
                  <span className="inline-flex items-center gap-1 text-success">
                    <Check className="size-3" />
                    Saved
                  </span>
                )}
                {saveState === 'dirty' && (
                  <span className="text-warning">Unsaved</span>
                )}
                {saveState === 'error' && (
                  <span className="text-destructive">Error</span>
                )}
              </div>
            )}

            {canEdit && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={saveState === 'saving'}
                    onClick={() => {
                      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
                      void persistChanges(true);
                    }}
                    className="h-8 gap-1.5 bg-card"
                  >
                    <Save className="size-3.5" />
                    <span className="hidden sm:inline">Save</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="flex items-center gap-1.5">
                  <span>Save now</span>
                  <Kbd className="text-[10px]">⌘S</Kbd>
                </TooltipContent>
              </Tooltip>
            )}

            <Button size="sm" onClick={() => setShareOpen(true)} className="h-8 gap-1.5">
              <Share2 className="size-3.5" />
              <span>Share</span>
              {doc.shares.length > 0 && (
                <Badge
                  variant="secondary"
                  className="ml-0.5 h-4 rounded-full bg-primary-foreground/20 px-1.5 font-mono text-[10px] text-primary-foreground"
                >
                  {doc.shares.length}
                </Badge>
              )}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Document options">
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem onSelect={handleCopyLink}>
                  <Copy className="size-4" />
                  <span>Copy link</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => {
                    window.setTimeout(() => setShareOpen(true), 0);
                  }}
                >
                  <Share2 className="size-4" />
                  <span>Collaborators</span>
                </DropdownMenuItem>
                {isOwner && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => {
                        window.setTimeout(() => setDeleteOpen(true), 0);
                      }}
                    >
                      <Trash2 className="size-4" />
                      <span>Delete document</span>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <ThemeSwitch variant="icon-only" />

            <AccountSwitcher
              currentUser={currentUser}
              users={users}
              onSwitchSuccess={() => router.refresh()}
            />
          </div>
        </div>
      </header>

      {saveError && (
        <div className="mx-auto w-full max-w-[820px] px-4 pt-4 sm:px-6">
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertDescription className="text-xs">{saveError}</AlertDescription>
          </Alert>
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

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-border/80 bg-background/80 py-2.5 font-mono text-[11px] text-muted-foreground">
        <div className="mx-auto flex max-w-[820px] flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span>Owner: {doc.ownerName}</span>
            {doc.sourceFilename && (
              <Badge variant="outline" className="rounded-sm font-mono text-[10px] font-normal">
                Imported from {doc.sourceFilename}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span>
              {wordCount} {wordCount === 1 ? 'word' : 'words'} · {readMins} min read
            </span>
            <span>·</span>
            <span>
              Updated <RelativeTime date={doc.updatedAt} formatStyle="short" className="text-[11px]" />
            </span>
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

      <AlertModal
        open={deleteOpen}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteOpen(false);
        }}
        tone="destructive"
        icon="warning"
        title={`Delete "${title || doc.title}"?`}
        description="This permanently removes the document for you and all collaborators. This action cannot be undone."
        actionLabel="Delete document"
        cancelLabel="Keep it"
        loading={deleting}
        onAction={handleConfirmDelete}
      />
    </div>
  );
}
