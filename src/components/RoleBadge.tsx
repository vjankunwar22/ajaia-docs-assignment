'use client';

import { Crown, Eye, Pencil } from 'lucide-react';
import type { AccessRole } from '@/lib/types';

interface RoleBadgeProps {
  role: AccessRole;
  compact?: boolean;
}

export function RoleBadge({ role, compact = false }: RoleBadgeProps) {
  if (role === 'owner') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-stone-900 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-stone-50">
        <Crown className="h-3 w-3 text-amber-300" />
        Owner
      </span>
    );
  }

  if (role === 'editor') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-medium text-teal-800 ring-1 ring-inset ring-teal-200">
        <Pencil className="h-3 w-3" />
        {compact ? 'Can edit' : 'Shared · Can edit'}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-900 ring-1 ring-inset ring-amber-200">
      <Eye className="h-3 w-3" />
      {compact ? 'View only' : 'Shared · View only'}
    </span>
  );
}
