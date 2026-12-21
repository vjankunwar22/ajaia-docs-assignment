'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  FileUp,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import { Separator } from '@/components/ui/separator';
import { ThemeSwitch } from '@/components/ui/theme-switch';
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

  async function quickLogin(user: User) {
    setError(null);
    setLoadingId(user.id);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not sign in.');
        return;
      }
      toast.success(`Welcome back, ${user.name.split(' ')[0]}`);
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
      toast.success('Signed in to Ajaia Docs');
      router.refresh();
    } catch {
      setError('Network error while signing in.');
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Left editorial panel */}
      <aside className="paper-grid relative flex flex-col justify-between border-b border-border bg-sidebar px-8 py-10 lg:col-span-6 lg:border-r lg:border-b-0 lg:px-14 lg:py-12">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground font-display text-lg">
              A
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-sm font-semibold tracking-tight text-foreground">
                Ajaia Docs
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">v1.0</span>
            </div>
          </div>
          <ThemeSwitch variant="icon-only" />
        </div>

        <div className="my-12 max-w-lg lg:my-0">
          <Badge variant="outline" className="mb-5 rounded-sm bg-background/70 font-mono text-[11px] font-normal">
            Internal Writing Desk
          </Badge>

          <h1 className="font-display text-4xl leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-[3.5rem]">
            Quiet documents,
            <br />
            <span className="italic text-primary">clear ownership.</span>
          </h1>

          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted-foreground">
            Draft specifications in a calm, distraction-free editor, import existing Markdown or
            Word docs directly onto the page, and share with crisp owner, editor, and viewer
            boundaries.
          </p>

          <div className="mt-9 space-y-3.5 border-t border-border/80 pt-7">
            <div className="flex items-start gap-3">
              <BookOpen className="mt-0.5 size-4 shrink-0 text-primary" />
              <div className="text-sm">
                <span className="font-medium text-foreground">Structured rich-text sheet</span>
                <span className="text-muted-foreground">
                  {' '}— Headings, lists, inline marks, autosave, and ⌘S manual checkpoints.
                </span>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <FileUp className="mt-0.5 size-4 shrink-0 text-primary" />
              <div className="text-sm">
                <span className="font-medium text-foreground">Direct file conversion</span>
                <span className="text-muted-foreground">
                  {' '}— Drag in .txt, .md, or .docx files and keep editing immediately.
                </span>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
              <div className="text-sm">
                <span className="font-medium text-foreground">Enforced role permissions</span>
                <span className="text-muted-foreground">
                  {' '}— Owner, Can edit, and View only validated on every API route.
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground">
          <span>Ajaia Internal Productivity</span>
          <span>SQLite local · Postgres production</span>
        </div>
      </aside>

      {/* Right sign-in panel */}
      <main className="flex flex-col justify-center bg-background px-6 py-10 sm:px-12 lg:col-span-6 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-7">
            <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
              Workspace Access
            </p>
            <h2 className="mt-1.5 font-display text-3xl text-foreground">
              Pick a seeded desk
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Jump straight into a demo persona to verify Owned vs. Shared permissions, or sign in
              with credentials below.
            </p>
          </div>

          {/* Seeded team personas */}
          <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
            {users.map((user) => {
              const isLoading = loadingId === user.id;
              return (
                <button
                  key={user.id}
                  type="button"
                  disabled={loadingId !== null}
                  onClick={() => quickLogin(user)}
                  className="group flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-muted/50 disabled:opacity-60"
                >
                  <Avatar name={user.name} color={user.avatarColor} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground">{user.name}</span>
                      <span className="text-xs text-muted-foreground">· {user.roleTitle}</span>
                    </div>
                    <div className="truncate font-mono text-xs text-muted-foreground">
                      {user.email}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground transition-colors group-hover:text-primary">
                    {isLoading ? 'Opening…' : 'Enter'}
                    <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative my-7 flex items-center">
            <Separator className="flex-1" />
            <span className="px-3 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              or email sign in
            </span>
            <Separator className="flex-1" />
          </div>

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-medium text-foreground">
                Work email
              </Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@ajaia.io"
                className="bg-card"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-xs font-medium text-foreground">
                  Demo password
                </Label>
                <span className="font-mono text-[11px] text-muted-foreground">
                  demo: <strong className="font-medium text-foreground">ajaia123</strong>
                </span>
              </div>
              <PasswordInput
                id="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="bg-card"
              />
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button
              type="submit"
              disabled={loadingId !== null}
              className="w-full gap-2"
            >
              <Lock className="size-3.5" />
              {loadingId === 'form' ? 'Signing in…' : 'Sign in with email'}
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}
