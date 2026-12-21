'use client';

import { Avatar as UiAvatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

interface UserAvatarProps {
  name: string;
  color: string;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function Avatar({ name, color, size = 'sm', className }: UserAvatarProps) {
  const uiSize = size === 'xs' ? 'sm' : size === 'md' ? 'default' : 'sm';
  const dimClass =
    size === 'xs'
      ? 'size-6 text-[10px]'
      : size === 'md'
        ? 'size-9 text-xs'
        : 'size-7 text-[11px]';

  return (
    <UiAvatar
      size={uiSize}
      className={cn(dimClass, 'ring-1 ring-black/5 dark:ring-white/10', className)}
      aria-hidden="true"
    >
      <AvatarFallback
        style={{ backgroundColor: color }}
        className="font-mono font-medium tracking-tight text-white"
      >
        {getInitials(name)}
      </AvatarFallback>
    </UiAvatar>
  );
}
