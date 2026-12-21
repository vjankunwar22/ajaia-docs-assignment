'use client';

import { useState } from 'react';
import { AlertCircle, Crown, Trash2, UserPlus, Users, X } from 'lucide-react';
import type { AccessRole, DocumentShare, ShareRole, User } from '@/lib/types';
import { Avatar } from './Avatar';

interface ShareModalProps {
  open: boolean;
  documentId: string;
  documentTitle: string;
  ownerName: string;
  ownerEmail: string;
  ownerAvatarColor: string;
  accessRole: AccessRole;
  shares: DocumentShare[];
  workspaceUsers: User[];
  onClose: () => void;
  onSharesUpdated: (shares: DocumentShare[]) => void;
}

export function ShareModal({
  open,
  documentId,
  documentTitle,
  ownerName,
  ownerEmail,
  ownerAvatarColor,
  accessRole,
  shares,
  workspaceUsers,
  onClose,
  onSharesUpdated,
}: ShareModalProps) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<ShareRole>('editor');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const isOwner = accessRole === 'owner';
  const sharedEmails = new Set(shares.map((s) => s.userEmail.toLowerCase()));
  const unsharedTeammates = workspaceUsers.filter(
    (u) =>
      u.email.toLowerCase() !== ownerEmail.toLowerCase() &&
      !sharedEmails.has(u.email.toLowerCase()),
  );

  async function grantOrUpdateAccess(targetEmail: string, targetRole: ShareRole) {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/documents/${documentId}/shares`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, role: targetRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not update sharing.');
        return;
      }
      setEmail('');
      onSharesUpdated(data.shares);
    } catch {
      setError('Network error while updating sharing.');
    } finally {
      setBusy(false);
    }
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
      setError('Enter or select a teammate email.');
      return;
    }
    await grantOrUpdateAccess(email.trim(), role);
  }

  async function handleRevoke(userId: string) {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(
        `/api/documents/${documentId}/shares?userId=${encodeURIComponent(userId)}`,
        { method: 'DELETE' },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not revoke access.');
        return;
      }
      onSharesUpdated(data.shares);
    } catch {
      setError('Network error while revoking access.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-indigo-600" />
              <h2 id="share-modal-title" className="truncate text-base font-semibold text-slate-900">
                Share “{documentTitle}”
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {isOwner ? (
            <form onSubmit={handleFormSubmit} className="space-y-3">
              <label htmlFor="share-email" className="block text-xs font-medium text-slate-700">
                Grant access to a teammate
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="share-email"
                  type="email"
                  list="ajaia-teammates"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="teammate@ajaia.io"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
                <datalist id="ajaia-teammates">
                  {unsharedTeammates.map((u) => (
                    <option key={u.id} value={u.email}>
                      {u.name} ({u.roleTitle})
                    </option>
                  ))}
                </datalist>

                <select
                  aria-label="Permission role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as ShareRole)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500"
                >
                  <option value="editor">Can edit</option>
                  <option value="viewer">Can view</option>
                </select>

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-stone-800 disabled:opacity-50"
                >
                  <UserPlus className="h-4 w-4" />
                  Share
                </button>
              </div>

              {unsharedTeammates.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[11px] text-slate-400">Quick fill:</span>
                  {unsharedTeammates.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => setEmail(u.email)}
                      className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      {u.name} ({u.email})
                    </button>
                  ))}
                </div>
              )}
            </form>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
              Only the document owner (<strong>{ownerName}</strong>) can add, update, or revoke
              collaborator access.
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
              People with access ({shares.length + 1})
            </h3>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {/* Document owner row */}
              <div className="flex items-center justify-between gap-3 px-3.5 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={ownerName} color={ownerAvatarColor} size="sm" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-900">{ownerName}</div>
                    <div className="truncate text-xs text-slate-500">{ownerEmail}</div>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                  <Crown className="h-3 w-3" />
                  Owner
                </span>
              </div>

              {/* Shared collaborators */}
              {shares.length === 0 ? (
                <div className="px-3.5 py-4 text-center text-xs text-slate-400">
                  Not shared with anyone yet — this document is private to {ownerName}.
                </div>
              ) : (
                shares.map((share) => (
                  <div
                    key={share.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar name={share.userName} color={share.avatarColor} size="sm" />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-slate-900">
                          {share.userName}
                        </div>
                        <div className="truncate text-xs text-slate-500">{share.userEmail}</div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {isOwner ? (
                        <>
                          <select
                            aria-label={`Role for ${share.userName}`}
                            value={share.role}
                            disabled={busy}
                            onChange={(e) =>
                              grantOrUpdateAccess(share.userEmail, e.target.value as ShareRole)
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500"
                          >
                            <option value="editor">Can edit</option>
                            <option value="viewer">Can view</option>
                          </select>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRevoke(share.userId)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                            title={`Remove ${share.userName}`}
                            aria-label={`Remove ${share.userName}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                          {share.role === 'editor' ? 'Can edit' : 'Can view'}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
