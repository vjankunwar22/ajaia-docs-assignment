'use client';

import { useState } from 'react';
import { AlertCircle, Crown, Trash2, UserPlus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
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

  const isOwner = accessRole === 'owner';
  const sharedEmails = new Set(shares.map((s) => s.userEmail.toLowerCase()));
  const unsharedTeammates = workspaceUsers.filter(
    (u) =>
      u.email.toLowerCase() !== ownerEmail.toLowerCase() &&
      !sharedEmails.has(u.email.toLowerCase()),
  );

  async function grantOrUpdateAccess(targetEmail: string, targetRole: ShareRole, isUpdate = false) {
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
      toast.success(
        isUpdate
          ? `Updated permission to ${targetRole === 'editor' ? 'Can edit' : 'Can view'}`
          : `Shared with ${targetEmail}`,
      );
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
    await grantOrUpdateAccess(email.trim(), role, false);
  }

  async function handleRevoke(share: DocumentShare) {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(
        `/api/documents/${documentId}/shares?userId=${encodeURIComponent(share.userId)}`,
        { method: 'DELETE' },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not revoke access.');
        return;
      }
      onSharesUpdated(data.shares);
      toast.message(`Removed ${share.userName}`);
    } catch {
      setError('Network error while revoking access.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Users className="size-4 text-primary" />
            <DialogTitle className="truncate font-display text-2xl font-normal">
              Share &ldquo;{documentTitle}&rdquo;
            </DialogTitle>
          </div>
          <DialogDescription>
            Manage who can read or edit this document. Access rules are enforced on the server.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 pt-1">
          {isOwner ? (
            <form onSubmit={handleFormSubmit} className="space-y-3">
              <Label htmlFor="share-email" className="text-xs font-medium">
                Invite a teammate
              </Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="share-email"
                  type="email"
                  list="ajaia-teammates"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="teammate@ajaia.io"
                  className="flex-1"
                />
                <datalist id="ajaia-teammates">
                  {unsharedTeammates.map((u) => (
                    <option key={u.id} value={u.email}>
                      {u.name} ({u.roleTitle})
                    </option>
                  ))}
                </datalist>

                <Select value={role} onValueChange={(v) => setRole(v as ShareRole)}>
                  <SelectTrigger aria-label="Permission role" className="sm:w-[126px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="editor">Can edit</SelectItem>
                    <SelectItem value="viewer">Can view</SelectItem>
                  </SelectContent>
                </Select>

                <Button type="submit" disabled={busy} className="gap-1.5">
                  <UserPlus className="size-4" />
                  <span>Share</span>
                </Button>
              </div>

              {unsharedTeammates.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[11px] text-muted-foreground">Quick add:</span>
                  {unsharedTeammates.map((u) => (
                    <Button
                      key={u.id}
                      type="button"
                      variant="secondary"
                      size="xs"
                      onClick={() => setEmail(u.email)}
                      className="h-6 rounded-full px-2.5 text-[11px] font-normal"
                    >
                      {u.name} · <span className="font-mono text-[10px] opacity-75">{u.email}</span>
                    </Button>
                  ))}
                </div>
              )}
            </form>
          ) : (
            <Alert>
              <AlertDescription className="text-xs text-muted-foreground">
                Only the document owner (<strong className="text-foreground">{ownerName}</strong>)
                can add, update, or revoke collaborator access.
              </AlertDescription>
            </Alert>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription className="text-xs">{error}</AlertDescription>
            </Alert>
          )}

          <Separator />

          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                People with access
              </h3>
              <Badge variant="secondary" className="font-mono text-[10px]">
                {shares.length + 1}
              </Badge>
            </div>

            <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
              {/* Owner row */}
              <div className="flex items-center justify-between gap-3 px-3.5 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={ownerName} color={ownerAvatarColor} size="sm" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-foreground">{ownerName}</div>
                    <div className="truncate font-mono text-xs text-muted-foreground">
                      {ownerEmail}
                    </div>
                  </div>
                </div>
                <Badge variant="default" className="gap-1">
                  <Crown className="size-3" />
                  Owner
                </Badge>
              </div>

              {/* Collaborators */}
              {shares.length === 0 ? (
                <div className="px-4 py-5 text-center text-xs text-muted-foreground">
                  Private to {ownerName} — not shared with teammates yet.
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
                        <div className="truncate text-sm font-medium text-foreground">
                          {share.userName}
                        </div>
                        <div className="truncate font-mono text-xs text-muted-foreground">
                          {share.userEmail}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {isOwner ? (
                        <>
                          <Select
                            value={share.role}
                            disabled={busy}
                            onValueChange={(nextRole) =>
                              grantOrUpdateAccess(share.userEmail, nextRole as ShareRole, true)
                            }
                          >
                            <SelectTrigger
                              aria-label={`Role for ${share.userName}`}
                              size="sm"
                              className="w-[112px] text-xs"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="editor">Can edit</SelectItem>
                              <SelectItem value="viewer">Can view</SelectItem>
                            </SelectContent>
                          </Select>

                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                disabled={busy}
                                onClick={() => handleRevoke(share)}
                                aria-label={`Remove ${share.userName}`}
                                className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Remove {share.userName}</TooltipContent>
                          </Tooltip>
                        </>
                      ) : (
                        <Badge variant="secondary">
                          {share.role === 'editor' ? 'Can edit' : 'Can view'}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <DialogFooter className="pt-2">
          <Button type="button" onClick={onClose}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
