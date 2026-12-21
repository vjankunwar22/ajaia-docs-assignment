'use client';

interface AvatarProps {
  name: string;
  color: string;
  size?: 'xs' | 'sm' | 'md';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function Avatar({ name, color, size = 'sm' }: AvatarProps) {
  const sizeClass =
    size === 'xs'
      ? 'h-6 w-6 text-[10px]'
      : size === 'md'
        ? 'h-9 w-9 text-xs'
        : 'h-7 w-7 text-[11px]';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white select-none ${sizeClass}`}
      style={{ backgroundColor: color }}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}
