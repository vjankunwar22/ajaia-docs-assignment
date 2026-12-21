'use client';

import { Crown, Eye, Pencil } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { AccessRole } from '@/lib/types';

interface RoleBadgeProps {
  role: AccessRole;
  compact?: boolean;
}

export function RoleBadge({ role, compact = false }: RoleBadgeProps) {
  if (role === 'owner') {
    return (
      <Badge variant="default" className="gap-1 font-medium">
        <Crown className="size-3" />
        <span>Owner</span>
      </Badge>
    );
  }

  if (role === 'editor') {
    return (
      <Badge variant="success" className="gap-1 border border-success/20 font-medium">
        <Pencil className="size-3" />
        <span>{compact ? 'Can edit' : 'Shared · Can edit'}</span>
      </Badge>
    );
  }

  return (
    <Badge variant="warning" className="gap-1 border border-warning/25 font-medium">
      <Eye className="size-3" />
      <span>{compact ? 'View only' : 'Shared · View only'}</span>
    </Badge>
  );
}
