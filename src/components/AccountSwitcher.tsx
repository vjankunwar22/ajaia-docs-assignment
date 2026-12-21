'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, LogOut, Users } from 'lucide-react';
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
  const [open, setOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [open]);

  async function switchAccount(userId: string) {
    if (userId === currentUser.id) {
      setOpen(false);
      return;
    }
    setBusyId(userId);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      if (res.ok) {
        setOpen(false);
        onSwitchSuccess();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleLogout() {
    setBusyId('logout');
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setOpen(false);
      onSwitchSuccess();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left text-sm shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <Avatar name={currentUser.name} color={currentUser.avatarColor} size="xs" />
        <div className="hidden sm:block leading-tight">
          <div className="font-medium text-slate-900">{currentUser.name}</div>
          <div className="text-[11px] text-slate-500">{currentUser.email}</div>
        </div>
        <ChevronDown className="h-4 w-4 text-slate-400" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
        >
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            <Users className="h-3.5 w-3.5" />
            Switch Demo Account
          </div>

          <div className="space-y-0.5">
            {users.map((u) => {
              const isCurrent = u.id === currentUser.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  disabled={busyId !== null}
                  onClick={() => switchAccount(u.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition ${
                    isCurrent
                      ? 'bg-indigo-50/70 text-indigo-950'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Avatar name={u.name} color={u.avatarColor} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{u.name}</div>
                    <div className="truncate text-xs text-slate-500">
                      {u.email} · {u.roleTitle}
                    </div>
                  </div>
                  {isCurrent && <Check className="h-4 w-4 shrink-0 text-indigo-600" />}
                </button>
              );
            })}
          </div>

          <div className="my-1.5 border-t border-slate-100" />

          <button
            type="button"
            disabled={busyId !== null}
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-slate-600 transition hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
