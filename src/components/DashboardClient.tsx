'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Clock,
  FilePlus2,
  FileText,
  FileUp,
  FolderOpen,
  Search,
  Share2,
  Trash2,
  Users,
} from 'lucide-react';
import type { DocumentDetail, DocumentSummary, User } from '@/lib/types';
import { AccountSwitcher } from './AccountSwitcher';
import { Avatar } from './Avatar';
import { FileImportModal } from './FileImportModal';
import { RoleBadge } from './RoleBadge';
import { ShareModal } from './ShareModal';

type FilterTab = 'all' | 'owned' | 'shared';

interface DashboardClientProps {
  currentUser: User;
  users: User[];
  initialDocuments: DocumentSummary[];
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function DashboardClient({
  currentUser,
  users,
  initialDocuments,
}: DashboardClientProps) {
  const router = useRouter();
  const [documents, setDocuments] = useState<DocumentSummary[]>(initialDocuments);

  useEffect(() => {
    setDocuments(initialDocuments);
  }, [initialDocuments]);
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<DocumentDetail | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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
        return;
      }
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
        return;
      }
      setShareTarget(data.document);
    } catch {
      setError('Network error while loading sharing details.');
    }
  }

  async function handleDelete(doc: DocumentSummary) {
    const confirmed = window.confirm(
      `Delete "${doc.title}"? This will permanently remove the document for you and any collaborators.`,
    );
    if (!confirmed) return;

    setDeletingId(doc.id);
    setError(null);
    try {
      const res = await fetch(`/api/documents/${doc.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not delete document.');
        return;
      }
      setDocuments((prev) => prev.filter((item) => item.id !== doc.id));
    } catch {
      setError('Network error while deleting document.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-stone-200/90 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-900 text-stone-50 shadow-sm">
              <FileText className="h-4.5 w-4.5" />
            </div>
            <div className="leading-tight">
              <span className="text-base font-bold tracking-tight text-stone-900">Ajaia Docs</span>
              <span className="hidden text-[11px] font-medium text-stone-400 sm:block">Internal Workspace</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-medium text-stone-700 shadow-sm transition hover:border-stone-300 hover:bg-stone-50"
            >
              <FileUp className="h-4 w-4 text-teal-700" />
              <span className="hidden sm:inline">Import File</span>
            </button>

            <button
              type="button"
              disabled={creating}
              onClick={handleCreateDocument}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-stone-800 disabled:opacity-60"
            >
              <FilePlus2 className="h-4 w-4" />
              <span>{creating ? 'Creating...' : 'New Document'}</span>
            </button>

            <AccountSwitcher
              currentUser={currentUser}
              users={users}
              onSwitchSuccess={() => router.refresh()}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Welcome / quick hint */}
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {currentUser.name.split(' ')[0]}&apos;s Workspace
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Create rich-text docs, import <code>.txt</code> / <code>.md</code> / <code>.docx</code>{' '}
              files, or switch demo accounts in the top right to test sharing.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Filter tabs + Search */}
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            {(
              [
                { id: 'all', label: 'All Documents', count: documents.length },
                { id: 'owned', label: 'Owned by me', count: ownedDocs.length },
                { id: 'shared', label: 'Shared with me', count: sharedDocs.length },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? 'bg-stone-900 text-white shadow-sm'
                      : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                      active ? 'bg-stone-700 text-stone-100' : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search documents..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* Document Grid */}
        {filteredDocuments.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <FolderOpen className="mb-3 h-10 w-10 text-slate-300" />
            <h2 className="text-base font-semibold text-slate-800">
              {search.trim()
                ? 'No matching documents'
                : activeTab === 'shared'
                  ? 'No documents shared with you yet'
                  : 'No documents yet'}
            </h2>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              {search.trim()
                ? 'Try clearing your search query or switching filter tabs.'
                : activeTab === 'shared'
                  ? 'Switch to another demo user (like Alex Rivera) and share a document with your email to see it appear here.'
                  : 'Create a blank document or import a .txt, .md, or .docx file to get started.'}
            </p>
            {!search.trim() && activeTab !== 'shared' && (
              <div className="mt-5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCreateDocument}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Create Document
                </button>
                <button
                  type="button"
                  onClick={() => setImportOpen(true)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Import File
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDocuments.map((doc) => {
              const isOwner = doc.accessRole === 'owner';
              return (
                <div
                  key={doc.id}
                  className={`group flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                    isOwner
                      ? 'border-stone-200/90 hover:border-stone-400'
                      : 'border-teal-200/90 bg-gradient-to-b from-white to-teal-50/25 hover:border-teal-400'
                  }`}
                >
                  <div>
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <RoleBadge role={doc.accessRole} />
                      {doc.sourceFilename && (
                        <span
                          className="max-w-[140px] truncate rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                          title={`Imported from ${doc.sourceFilename}`}
                        >
                          {doc.sourceFilename}
                        </span>
                      )}
                    </div>

                    <Link href={`/documents/${doc.id}`} className="block focus:outline-none">
                      <h3 className="line-clamp-2 text-base font-semibold text-slate-900 transition group-hover:text-indigo-700">
                        {doc.title}
                      </h3>
                      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-500">
                        {doc.previewText}
                      </p>
                    </Link>
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <Avatar
                          name={doc.ownerName}
                          color={doc.ownerAvatarColor}
                          size="xs"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium text-slate-700">
                            {isOwner ? 'Owned by you' : `Owner: ${doc.ownerName}`}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatRelativeTime(doc.updatedAt)}
                            </span>
                            {doc.shareCount > 0 && (
                              <span className="inline-flex items-center gap-1 text-indigo-600">
                                <Users className="h-3 w-3" />
                                {doc.shareCount}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenShare(doc.id)}
                          title={isOwner ? 'Share document' : 'View collaborators'}
                          aria-label={`Share ${doc.title}`}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Share2 className="h-4 w-4" />
                        </button>
                        {isOwner && (
                          <button
                            type="button"
                            disabled={deletingId === doc.id}
                            onClick={() => handleDelete(doc)}
                            title="Delete document"
                            aria-label={`Delete ${doc.title}`}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <FileImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={(doc) => {
          setImportOpen(false);
          router.push(`/documents/${doc.id}`);
        }}
      />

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
    </div>
  );
}
