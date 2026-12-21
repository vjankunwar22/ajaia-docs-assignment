'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Copy,
  FilePlus2,
  FileText,
  FileUp,
  FolderOpen,
  LayoutGrid,
  List,
  MoreHorizontal,
  Search,
  Share2,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertModal } from '@/components/ui/alert-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { InputGroup, InputGroupAddon, InputGroupButton } from '@/components/ui/input';
import { Kbd } from '@/components/ui/kbd';
import { RelativeTime } from '@/components/ui/relative-time';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ThemeSwitch } from '@/components/ui/theme-switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { DocumentDetail, DocumentSummary, User } from '@/lib/types';
import { AccountSwitcher } from './AccountSwitcher';
import { Avatar } from './Avatar';
import { FileImportModal } from './FileImportModal';
import { RoleBadge } from './RoleBadge';
import { ShareModal } from './ShareModal';

type FilterTab = 'all' | 'owned' | 'shared';
type ViewMode = 'list' | 'grid';

interface DashboardClientProps {
  currentUser: User;
  users: User[];
  initialDocuments: DocumentSummary[];
}

export function DashboardClient({
  currentUser,
  users,
  initialDocuments,
}: DashboardClientProps) {
  const router = useRouter();
  const [documents, setDocuments] = useState<DocumentSummary[]>(initialDocuments);
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<DocumentDetail | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DocumentSummary | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDocuments(initialDocuments);
  }, [initialDocuments]);

  // ⌘K / Ctrl+K opens Command Palette
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const ownedDocs = useMemo(
    () => documents.filter((d) => d.accessRole === 'owner'),
    [documents],
  );
  const sharedDocs = useMemo(
    () => documents.filter((d) => d.accessRole !== 'owner'),
    [documents],
  );

  const filteredDocuments = useMemo(() => {
    const base =
      activeTab === 'owned' ? ownedDocs : activeTab === 'shared' ? sharedDocs : documents;
    const query = search.trim().toLowerCase();
    if (!query) return base;
    return base.filter(
      (doc) =>
        doc.title.toLowerCase().includes(query) ||
        doc.ownerName.toLowerCase().includes(query) ||
        doc.previewText.toLowerCase().includes(query),
    );
  }, [activeTab, documents, ownedDocs, search, sharedDocs]);

  async function handleCreateDocument() {
    setCreating(true);
    setError(null);
    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Untitled Document', content: '<p></p>' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create document.');
        toast.error(data.error || 'Could not create document');
        return;
      }
      toast.success('Created new document');
      router.push(`/documents/${data.document.id}`);
    } catch {
      setError('Network error while creating document.');
    } finally {
      setCreating(false);
    }
  }

  async function handleOpenShare(docId: string) {
    setError(null);
    try {
      const res = await fetch(`/api/documents/${docId}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not load sharing details.');
        toast.error(data.error || 'Could not load sharing details');
        return;
      }
      setShareTarget(data.document);
    } catch {
      setError('Network error while loading sharing details.');
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/documents/${deleteTarget.id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message = data.error || 'Could not delete document.';
        setError(message);
        toast.error(message);
        setDeleteTarget(null);
        return;
      }
      setDocuments((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      toast.success(`Deleted "${deleteTarget.title}"`);
      setDeleteTarget(null);
      router.refresh();
    } catch {
      setError('Network error while deleting document.');
      toast.error('Network error while deleting document.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  function openDeleteConfirm(doc: DocumentSummary) {
    // Defer past Radix menu teardown so body pointer-events are never locked
    window.setTimeout(() => {
      setDeleteTarget(doc);
    }, 0);
  }

  function openShareFromMenu(docId: string) {
    window.setTimeout(() => {
      void handleOpenShare(docId);
    }, 0);
  }

  async function handleCopyLink(doc: DocumentSummary) {
    const url = `${window.location.origin}/documents/${doc.id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Document link copied');
    } catch {
      toast.message(url);
    }
  }

  async function handleQuickSwitch(user: User) {
    setCommandOpen(false);
    if (user.id === currentUser.id) return;
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id }),
      });
      if (res.ok) {
        toast.success(`Switched to ${user.name}`);
        router.refresh();
      }
    } catch {
      toast.error('Could not switch account');
    }
  }

  const firstName = currentUser.name.split(' ')[0];

  return (
    <div className="min-h-screen bg-background">
      {/* Calm editorial header */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-md bg-primary font-display text-lg text-primary-foreground">
              A
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-semibold tracking-tight text-foreground">
                Ajaia Docs
              </span>
              <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">
                / studio
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCommandOpen(true)}
              className="hidden h-8 gap-2.5 border-border/80 bg-card/80 px-2.5 text-xs text-muted-foreground shadow-none hover:bg-muted/60 hover:text-foreground md:inline-flex"
            >
              <Search className="size-3.5" />
              <span>Quick jump…</span>
              <Kbd className="ml-1 text-[10px]">⌘K</Kbd>
            </Button>

            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <ThemeSwitch variant="icon-only" />
                </div>
              </TooltipTrigger>
              <TooltipContent>Toggle light / dark</TooltipContent>
            </Tooltip>

            <AccountSwitcher
              currentUser={currentUser}
              users={users}
              onSwitchSuccess={() => router.refresh()}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        {/* Masthead */}
        <section className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
              {ownedDocs.length} owned · {sharedDocs.length} shared with you
            </p>
            <h1 className="mt-1.5 font-display text-4xl leading-none tracking-tight text-foreground sm:text-[2.75rem]">
              {firstName}&apos;s Desk
            </h1>
            <p className="mt-2.5 max-w-xl text-sm text-muted-foreground">
              Write cleanly, import{' '}
              <span className="font-mono text-xs text-foreground">.txt</span> /{' '}
              <span className="font-mono text-xs text-foreground">.md</span> /{' '}
              <span className="font-mono text-xs text-foreground">.docx</span> files, or right-click
              any document for quick actions.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setImportOpen(true)}
              className="gap-1.5 bg-card"
            >
              <FileUp className="size-4 text-primary" />
              <span>Import</span>
            </Button>

            <Button disabled={creating} onClick={handleCreateDocument} className="gap-1.5">
              <FilePlus2 className="size-4" />
              <span>{creating ? 'Creating…' : 'New Document'}</span>
            </Button>
          </div>
        </section>

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="size-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Filter tabs + Search + View toggle */}
        <div className="mb-6 flex flex-col gap-3 border-b border-border pb-3 md:flex-row md:items-center md:justify-between">
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as FilterTab)}
            className="w-auto"
          >
            <TabsList variant="underline" className="border-b-0">
              <TabsTrigger variant="underline" value="all" className="gap-1.5 px-3">
                <span>All</span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {documents.length}
                </span>
              </TabsTrigger>
              <TabsTrigger variant="underline" value="owned" className="gap-1.5 px-3">
                <span>Owned by me</span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {ownedDocs.length}
                </span>
              </TabsTrigger>
              <TabsTrigger variant="underline" value="shared" className="gap-1.5 px-3">
                <span>Shared with me</span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {sharedDocs.length}
                </span>
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex items-center gap-2">
            <InputGroup size="small" className="w-full bg-card sm:w-64">
              <InputGroupAddon className="border-r-0 pr-0 pl-2.5">
                <Search className="size-3.5 text-muted-foreground" />
              </InputGroupAddon>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter documents…"
                aria-label="Filter documents"
              />
              {search && (
                <InputGroupButton
                  aria-label="Clear search"
                  onClick={() => setSearch('')}
                  className="px-2"
                >
                  <X className="size-3.5" />
                </InputGroupButton>
              )}
            </InputGroup>

            <ToggleGroup
              type="single"
              variant="outline"
              size="sm"
              value={viewMode}
              onValueChange={(v) => {
                if (v) setViewMode(v as ViewMode);
              }}
              aria-label="Workspace layout"
              className="shrink-0 bg-card"
            >
              <Tooltip>
                <TooltipTrigger asChild>
                  <ToggleGroupItem value="list" aria-label="Index list view" className="px-2">
                    <List className="size-3.5" />
                  </ToggleGroupItem>
                </TooltipTrigger>
                <TooltipContent>Index view</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <ToggleGroupItem value="grid" aria-label="Sheet grid view" className="px-2">
                    <LayoutGrid className="size-3.5" />
                  </ToggleGroupItem>
                </TooltipTrigger>
                <TooltipContent>Sheet view</TooltipContent>
              </Tooltip>
            </ToggleGroup>
          </div>
        </div>

        {/* Document Index / Grid */}
        {filteredDocuments.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-card/50 px-6 py-8">
            <EmptyState
              icon={FolderOpen}
              title={
                search.trim()
                  ? 'No matching documents'
                  : activeTab === 'shared'
                    ? 'Nothing shared with you yet'
                    : 'Your desk is clear'
              }
              description={
                search.trim()
                  ? 'Try clearing your filter or switching tabs.'
                  : activeTab === 'shared'
                    ? 'Switch to another persona in the header (like Alex Rivera) and share a document with your email.'
                    : 'Start a fresh sheet or import a .txt, .md, or .docx document to begin.'
              }
            >
              {!search.trim() && activeTab !== 'shared' && (
                <div className="mt-5 flex items-center gap-2">
                  <Button onClick={handleCreateDocument} disabled={creating} size="sm">
                    <FilePlus2 className="size-4" />
                    New Document
                  </Button>
                  <Button variant="outline" onClick={() => setImportOpen(true)} size="sm">
                    <FileUp className="size-4" />
                    Import File
                  </Button>
                </div>
              )}
            </EmptyState>
          </div>
        ) : viewMode === 'list' ? (
          <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
            {filteredDocuments.map((doc) => {
              const isOwner = doc.accessRole === 'owner';
              return (
                <ContextMenu key={doc.id}>
                  <ContextMenuTrigger asChild>
                    <div className="group flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-muted/45 sm:px-5">
                      <Link
                        href={`/documents/${doc.id}`}
                        className="flex min-w-0 flex-1 items-start gap-3.5 focus:outline-none"
                      >
                        <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-border/80 bg-background text-muted-foreground transition-colors group-hover:border-primary/40 group-hover:text-primary">
                          <FileText className="size-4" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="truncate text-[15px] font-medium text-foreground transition-colors group-hover:text-primary">
                              {doc.title}
                            </h3>
                            <RoleBadge role={doc.accessRole} compact />
                            {doc.sourceFilename && (
                              <Badge
                                variant="outline"
                                className="hidden max-w-[140px] rounded-sm font-mono text-[10px] font-normal text-muted-foreground sm:inline-flex"
                              >
                                <span className="truncate">{doc.sourceFilename}</span>
                              </Badge>
                            )}
                          </div>
                          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                            {doc.previewText}
                          </p>
                        </div>
                      </Link>

                      <div className="hidden shrink-0 items-center gap-5 md:flex">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Avatar name={doc.ownerName} color={doc.ownerAvatarColor} size="xs" />
                          <span className="max-w-[115px] truncate">
                            {isOwner ? 'You' : doc.ownerName}
                          </span>
                        </div>

                        {doc.shareCount > 0 ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                type="button"
                                onClick={() => handleOpenShare(doc.id)}
                                className="inline-flex w-10 items-center gap-1 font-mono text-xs text-primary hover:underline"
                              >
                                <Users className="size-3.5" />
                                {doc.shareCount}
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>
                              Shared with {doc.shareCount}{' '}
                              {doc.shareCount === 1 ? 'teammate' : 'teammates'}
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          <span className="w-10 font-mono text-[11px] text-muted-foreground/60">
                            Private
                          </span>
                        )}

                        <RelativeTime
                          date={doc.updatedAt}
                          formatStyle="short"
                          className="w-20 text-right font-mono text-xs text-muted-foreground"
                        />
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => handleOpenShare(doc.id)}
                              aria-label={`Share ${doc.title}`}
                              className="text-muted-foreground hover:text-foreground"
                            >
                              <Share2 className="size-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            {isOwner ? 'Share & permissions' : 'View collaborators'}
                          </TooltipContent>
                        </Tooltip>

                        {isOwner && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => setDeleteTarget(doc)}
                                aria-label={`Delete ${doc.title}`}
                                className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Delete document</TooltipContent>
                          </Tooltip>
                        )}

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`More actions for ${doc.title}`}
                              className="text-muted-foreground hover:text-foreground"
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem onSelect={() => router.push(`/documents/${doc.id}`)}>
                              <FileText className="size-4" />
                              <span>Open document</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => openShareFromMenu(doc.id)}>
                              <Share2 className="size-4" />
                              <span>{isOwner ? 'Share & permissions' : 'View collaborators'}</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => handleCopyLink(doc)}>
                              <Copy className="size-4" />
                              <span>Copy link</span>
                            </DropdownMenuItem>
                            {isOwner && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  variant="destructive"
                                  onSelect={() => openDeleteConfirm(doc)}
                                >
                                  <Trash2 className="size-4" />
                                  <span>Delete</span>
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </ContextMenuTrigger>

                  <ContextMenuContent className="w-48">
                    <ContextMenuItem onSelect={() => router.push(`/documents/${doc.id}`)}>
                      <FileText className="size-4" />
                      <span>Open document</span>
                    </ContextMenuItem>
                    <ContextMenuItem onSelect={() => openShareFromMenu(doc.id)}>
                      <Share2 className="size-4" />
                      <span>{isOwner ? 'Share & permissions' : 'View collaborators'}</span>
                    </ContextMenuItem>
                    <ContextMenuItem onSelect={() => handleCopyLink(doc)}>
                      <Copy className="size-4" />
                      <span>Copy link</span>
                    </ContextMenuItem>
                    {isOwner && (
                      <>
                        <ContextMenuSeparator />
                        <ContextMenuItem
                          variant="destructive"
                          onSelect={() => openDeleteConfirm(doc)}
                        >
                          <Trash2 className="size-4" />
                          <span>Delete document</span>
                        </ContextMenuItem>
                      </>
                    )}
                  </ContextMenuContent>
                </ContextMenu>
              );
            })}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDocuments.map((doc) => {
              const isOwner = doc.accessRole === 'owner';
              return (
                <ContextMenu key={doc.id}>
                  <ContextMenuTrigger asChild>
                    <Card className="group flex flex-col justify-between overflow-hidden rounded-lg border-border bg-card transition-all hover:border-primary/40 hover:shadow-md">
                      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                        <RoleBadge role={doc.accessRole} />
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Actions for ${doc.title}`}
                              className="text-muted-foreground opacity-70 transition-opacity group-hover:opacity-100"
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem onSelect={() => router.push(`/documents/${doc.id}`)}>
                              <FileText className="size-4" />
                              <span>Open document</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => openShareFromMenu(doc.id)}>
                              <Share2 className="size-4" />
                              <span>{isOwner ? 'Share & permissions' : 'View collaborators'}</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => handleCopyLink(doc)}>
                              <Copy className="size-4" />
                              <span>Copy link</span>
                            </DropdownMenuItem>
                            {isOwner && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  variant="destructive"
                                  onSelect={() => openDeleteConfirm(doc)}
                                >
                                  <Trash2 className="size-4" />
                                  <span>Delete</span>
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </CardHeader>

                      <CardContent className="flex-1 pb-4">
                        <Link href={`/documents/${doc.id}`} className="block focus:outline-none">
                          <h3 className="line-clamp-2 font-display text-2xl leading-snug text-foreground transition-colors group-hover:text-primary">
                            {doc.title}
                          </h3>
                          <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                            {doc.previewText}
                          </p>
                        </Link>
                        {doc.sourceFilename && (
                          <Badge
                            variant="outline"
                            className="mt-3 max-w-full rounded-sm font-mono text-[10px] font-normal text-muted-foreground"
                          >
                            <span className="truncate">{doc.sourceFilename}</span>
                          </Badge>
                        )}
                      </CardContent>

                      <CardFooter className="flex items-center justify-between gap-2 border-t border-border/70 bg-muted/25 px-5 py-3">
                        <div className="flex min-w-0 items-center gap-2">
                          <Avatar name={doc.ownerName} color={doc.ownerAvatarColor} size="xs" />
                          <span className="truncate text-xs text-muted-foreground">
                            {isOwner ? 'You' : doc.ownerName}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-2.5">
                          {doc.shareCount > 0 && (
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-primary">
                              <Users className="size-3" />
                              {doc.shareCount}
                            </span>
                          )}
                          <RelativeTime
                            date={doc.updatedAt}
                            formatStyle="short"
                            className="font-mono text-[11px] text-muted-foreground"
                          />
                        </div>
                      </CardFooter>
                    </Card>
                  </ContextMenuTrigger>

                  <ContextMenuContent className="w-48">
                    <ContextMenuItem onSelect={() => router.push(`/documents/${doc.id}`)}>
                      <FileText className="size-4" />
                      <span>Open document</span>
                    </ContextMenuItem>
                    <ContextMenuItem onSelect={() => openShareFromMenu(doc.id)}>
                      <Share2 className="size-4" />
                      <span>{isOwner ? 'Share & permissions' : 'View collaborators'}</span>
                    </ContextMenuItem>
                    <ContextMenuItem onSelect={() => handleCopyLink(doc)}>
                      <Copy className="size-4" />
                      <span>Copy link</span>
                    </ContextMenuItem>
                    {isOwner && (
                      <>
                        <ContextMenuSeparator />
                        <ContextMenuItem
                          variant="destructive"
                          onSelect={() => openDeleteConfirm(doc)}
                        >
                          <Trash2 className="size-4" />
                          <span>Delete document</span>
                        </ContextMenuItem>
                      </>
                    )}
                  </ContextMenuContent>
                </ContextMenu>
              );
            })}
          </div>
        )}
      </main>

      {/* ⌘K Command Palette */}
      <CommandDialog
        open={commandOpen}
        onOpenChange={setCommandOpen}
        title="Quick Jump"
        description="Search documents, trigger actions, or switch demo accounts."
      >
        <CommandInput placeholder="Search documents, actions, or personas…" />
        <CommandList>
          <CommandEmpty>No matching documents or actions.</CommandEmpty>
          <CommandGroup heading="Actions">
            <CommandItem
              onSelect={() => {
                setCommandOpen(false);
                void handleCreateDocument();
              }}
            >
              <FilePlus2 className="size-4" />
              <span>Create new document</span>
              <CommandShortcut>New</CommandShortcut>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setCommandOpen(false);
                setImportOpen(true);
              }}
            >
              <FileUp className="size-4" />
              <span>Import .txt / .md / .docx file</span>
              <CommandShortcut>Import</CommandShortcut>
            </CommandItem>
          </CommandGroup>

          {documents.length > 0 && (
            <>
              <CommandSeparator />
              <CommandGroup heading="Documents">
                {documents.map((doc) => (
                  <CommandItem
                    key={doc.id}
                    value={`${doc.title} ${doc.ownerName}`}
                    onSelect={() => {
                      setCommandOpen(false);
                      router.push(`/documents/${doc.id}`);
                    }}
                  >
                    <FileText className="size-4" />
                    <span className="truncate">{doc.title}</span>
                    <CommandShortcut>
                      {doc.accessRole === 'owner'
                        ? 'Owner'
                        : doc.accessRole === 'editor'
                          ? 'Edit'
                          : 'View'}
                    </CommandShortcut>
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          )}

          <CommandSeparator />
          <CommandGroup heading="Switch Persona">
            {users.map((u) => (
              <CommandItem
                key={u.id}
                value={`${u.name} ${u.email}`}
                onSelect={() => void handleQuickSwitch(u)}
              >
                <Avatar name={u.name} color={u.avatarColor} size="xs" />
                <span>{u.name}</span>
                <CommandShortcut>
                  {u.id === currentUser.id ? 'Active' : u.roleTitle}
                </CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>

      {/* File Import Dialog */}
      <FileImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={(doc) => {
          setImportOpen(false);
          router.push(`/documents/${doc.id}`);
        }}
      />

      {/* Share & Permissions Dialog */}
      {shareTarget && (
        <ShareModal
          open={true}
          documentId={shareTarget.id}
          documentTitle={shareTarget.title}
          ownerName={shareTarget.ownerName}
          ownerEmail={shareTarget.ownerEmail}
          ownerAvatarColor={shareTarget.ownerAvatarColor}
          accessRole={shareTarget.accessRole}
          shares={shareTarget.shares}
          workspaceUsers={users}
          onClose={() => setShareTarget(null)}
          onSharesUpdated={(updatedShares) => {
            setShareTarget((prev) => (prev ? { ...prev, shares: updatedShares } : null));
            setDocuments((prev) =>
              prev.map((d) =>
                d.id === shareTarget.id ? { ...d, shareCount: updatedShares.length } : d,
              ),
            );
          }}
        />
      )}

      {/* Destructive Delete Confirmation AlertModal */}
      <AlertModal
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
        tone="destructive"
        icon="warning"
        title={deleteTarget ? `Delete "${deleteTarget.title}"?` : 'Delete document?'}
        description="This permanently removes the document for you and all collaborators. This action cannot be undone."
        actionLabel="Delete document"
        cancelLabel="Keep it"
        loading={deleting}
        onAction={handleConfirmDelete}
      />
    </div>
  );
}
