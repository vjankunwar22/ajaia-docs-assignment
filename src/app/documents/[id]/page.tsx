import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { getDocumentForUser, listUsers } from '@/lib/documents-service';
import { ServiceError } from '@/lib/types';
import { DocumentEditorClient } from '@/components/DocumentEditorClient';

export const dynamic = 'force-dynamic';

interface DocumentPageProps {
  params: Promise<{ id: string }>;
}

export default async function DocumentPage({ params }: DocumentPageProps) {
  const [currentUser, users] = await Promise.all([getCurrentUser(), listUsers()]);
  if (!currentUser) {
    redirect('/');
  }

  const { id } = await params;

  try {
    const document = await getDocumentForUser(id, currentUser.id);
    return (
      <DocumentEditorClient
        key={`${document.id}-${currentUser.id}`}
        currentUser={currentUser}
        users={users}
        initialDocument={document}
      />
    );
  } catch (error) {
    const isForbidden = error instanceof ServiceError && error.status === 403;
    const message =
      error instanceof ServiceError ? error.message : 'Unable to load this document.';

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">
            {isForbidden ? 'Access Denied' : 'Document Not Found'}
          </h1>
          <p className="mt-2 text-sm text-slate-600">{message}</p>
          <p className="mt-1 text-xs text-slate-400">
            Signed in as {currentUser.name} ({currentUser.email})
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Workspace
          </Link>
        </div>
      </div>
    );
  }
}
