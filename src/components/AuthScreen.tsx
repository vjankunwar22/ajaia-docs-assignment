'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, FileText, Lock, Sparkles } from 'lucide-react';
import type { User } from '@/lib/types';
import { Avatar } from './Avatar';

interface AuthScreenProps {
  users: User[];
}

export function AuthScreen({ users }: AuthScreenProps) {
  const router = useRouter();
  const [email, setEmail] = useState('alex@ajaia.io');
  const [password, setPassword] = useState('ajaia123');
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function quickLogin(userId: string) {
    setError(null);
    setLoadingId(userId);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not sign in.');
        return;
      }
      router.refresh();
    } catch {
      setError('Network error while signing in.');
    } finally {
      setLoadingId(null);
    }
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoadingId('form');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid credentials.');
        return;
      }
      router.refresh();
    } catch {
      setError('Network error while signing in.');
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF9F6] px-4 py-12">
      <div className="w-full max-w-4xl">
        <div className="mb-10 text-center">
          <div className="mx-auto mb-3.5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-900 text-stone-50 shadow-sm">
            <FileText className="h-6 w-6" />
          </div>
          <div className="mb-2 inline-block rounded-full border border-stone-200 bg-white px-3 py-0.5 text-[11px] font-medium uppercase tracking-widest text-stone-500">
            Ajaia Internal Productivity
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
            Ajaia Docs
          </h1>
          <p className="mx-auto mt-2.5 max-w-lg text-sm leading-relaxed text-stone-600">
            A focused collaborative workspace for drafting, importing existing files, and sharing
            with clear owner, editor, and viewer permissions.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-5">
          {/* Quick-switch demo personas */}
          <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-sm md:col-span-3">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-teal-700" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                One-Click Demo Workspace
              </h2>
            </div>
            <p className="mb-5 text-xs leading-relaxed text-stone-500">
              Choose a seeded team account to test owned vs. shared documents immediately. You can
              switch accounts anytime from the header menu.
            </p>

            <div className="space-y-2.5">
              {users.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  disabled={loadingId !== null}
                  onClick={() => quickLogin(user.id)}
                  className="group flex w-full items-center gap-3 rounded-xl border border-stone-200 bg-[#FAF9F6] p-3.5 text-left transition hover:border-stone-400 hover:bg-white hover:shadow-sm disabled:opacity-60"
                >
                  <Avatar name={user.name} color={user.avatarColor} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-stone-900">{user.name}</div>
                    <div className="truncate text-xs text-stone-500">
                      {user.email} · {user.roleTitle}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-stone-800 shadow-sm ring-1 ring-stone-200 transition group-hover:bg-stone-900 group-hover:text-white group-hover:ring-stone-900">
                    {loadingId === user.id ? 'Opening...' : 'Continue'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Standard credential sign-in */}
          <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-sm md:col-span-2">
            <div className="mb-4 flex items-center gap-2">
              <Lock className="h-4 w-4 text-stone-400" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                Email Sign In
              </h2>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="mb-1 block text-xs font-medium text-stone-700">
                  Work Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-[#FAF9F6] px-3 py-2 text-sm text-stone-900 outline-none transition focus:border-stone-900 focus:bg-white focus:ring-2 focus:ring-stone-900/10"
                  placeholder="alex@ajaia.io"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1 block text-xs font-medium text-stone-700"
                >
                  Demo Password
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-[#FAF9F6] px-3 py-2 text-sm text-stone-900 outline-none transition focus:border-stone-900 focus:bg-white focus:ring-2 focus:ring-stone-900/10"
                />
                <p className="mt-1.5 text-[11px] text-stone-400">
                  Seeded demo password: <code className="rounded bg-stone-100 px-1 py-0.5 text-stone-700">ajaia123</code>
                </p>
              </div>

              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loadingId !== null}
                className="w-full rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-stone-800 disabled:opacity-60"
              >
                {loadingId === 'form' ? 'Signing in...' : 'Sign in'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
