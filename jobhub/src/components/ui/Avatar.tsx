import Image from 'next/image';
import { cn } from '@/lib/utils';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';

const sizeStyles: Record<AvatarSize, { box: string; px: number; text: string }> = {
  xs: { box: 'h-6 w-6', px: 24, text: 'text-[10px]' },
  sm: { box: 'h-8 w-8', px: 32, text: 'text-caption' },
  md: { box: 'h-10 w-10', px: 40, text: 'text-body-sm' },
  lg: { box: 'h-12 w-12', px: 48, text: 'text-body' },
  xl: { box: 'h-16 w-16', px: 64, text: 'text-body-lg' },
  '2xl': { box: 'h-20 w-20', px: 80, text: 'text-h3' },
  '3xl': { box: 'h-28 w-28', px: 112, text: 'text-h2' },
};

export interface AvatarProps {
  src?: string | null;
  alt?: string;
  name?: string;
  size?: AvatarSize;
  className?: string;
}

function getInitials(name?: string): string {
  if (!name) return '';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

/** Ảnh đại diện hình tròn; tự fallback sang chữ cái đầu khi thiếu ảnh. */
export function Avatar({ src, alt, name, size = 'md', className }: AvatarProps) {
  const config = sizeStyles[size];
  const initials = getInitials(name);

  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full',
        'bg-primary-100 font-semibold text-primary-700',
        config.box,
        config.text,
        className,
      )}
    >
      {src ? (
        <Image
          src={src}
          alt={alt ?? name ?? 'Ảnh đại diện'}
          width={config.px}
          height={config.px}
          unoptimized
          className="h-full w-full object-cover"
        />
      ) : initials ? (
        <span aria-hidden="true">{initials}</span>
      ) : (
        <span className="text-text-muted" aria-hidden="true">
          ?
        </span>
      )}
      {!src && initials ? <span className="sr-only">{name}</span> : null}
    </span>
  );
}
