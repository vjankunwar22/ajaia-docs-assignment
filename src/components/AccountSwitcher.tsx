'use client';

import { useState } from 'react';
import { ChevronDown, LogOut, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { User } from '@/lib/types';
import { Avatar } from './Avatar';

interface AccountSwitcherProps {
  currentUser: User;
  users: User[];
  onSwitchSuccess: () => void;
}

export function AccountSwitcher({
  currentUser,
  users,
  onSwitchSuccess,
}: AccountSwitcherProps) {
  const [busyId, setBusyId] = useState<string | null>(null);

  async function switchAccount(userId: string) {
    if (userId === currentUser.id) return;
    const nextUser = users.find((u) => u.id === userId);
    setBusyId(userId);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      if (res.ok) {
        if (nextUser) {
          toast.success(`Switched to ${nextUser.name}`, {
            description: `${nextUser.email} · ${nextUser.roleTitle}`,
          });
        }
        onSwitchSuccess();
      } else {
        toast.error('Could not switch account');
      }
    } catch {
      toast.error('Network error while switching account');
    } finally {
      setBusyId(null);
    }
  }

  async function handleLogout() {
    setBusyId('logout');
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      toast.message('Signed out');
      onSwitchSuccess();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={busyId !== null}
          className="h-9 gap-2 rounded-md border-border/80 bg-card px-2.5 shadow-none hover:bg-muted/60"
        >
          <Avatar name={currentUser.name} color={currentUser.avatarColor} size="xs" />
          <div className="hidden text-left leading-tight sm:block">
            <div className="text-xs font-medium text-foreground">{currentUser.name}</div>
            <div className="font-mono text-[10px] text-muted-foreground">{currentUser.email}</div>
          </div>
          <ChevronDown className="size-3.5 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-72 p-1.5">
        <DropdownMenuLabel className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          <Users className="size-3" />
          Switch Demo Persona
        </DropdownMenuLabel>

        <DropdownMenuRadioGroup value={currentUser.id} onValueChange={switchAccount}>
          {users.map((u) => (
            <DropdownMenuRadioItem
              key={u.id}
              value={u.id}
              disabled={busyId !== null}
              className="gap-2.5 py-2 pr-3"
            >
              <Avatar name={u.name} color={u.avatarColor} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-foreground">{u.name}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {u.roleTitle} · <span className="font-mono text-[11px]">{u.email}</span>
                </div>
              </div>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          variant="destructive"
          disabled={busyId !== null}
          onSelect={handleLogout}
          className="gap-2"
        >
          <LogOut className="size-4" />
          <span>Sign out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
