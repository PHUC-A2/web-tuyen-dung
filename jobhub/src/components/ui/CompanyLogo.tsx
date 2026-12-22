import Image from 'next/image';
import { ImageOff } from 'lucide-react';
import { cn } from '@/lib/utils';

export type CompanyLogoSize = 'sm' | 'md' | 'lg' | 'xl';

const sizeStyles: Record<CompanyLogoSize, { box: string; px: number; icon: string }> = {
  sm: { box: 'h-10 w-10', px: 40, icon: 'h-5 w-5' },
  md: { box: 'h-12 w-12', px: 48, icon: 'h-6 w-6' },
  lg: { box: 'h-14 w-14', px: 56, icon: 'h-6 w-6' },
  xl: { box: 'h-20 w-20', px: 80, icon: 'h-8 w-8' },
};

export interface CompanyLogoProps {
  src?: string | null;
  name?: string;
  size?: CompanyLogoSize;
  className?: string;
}

/**
 * Khung logo doanh nghiệp bo góc (tham khảo TopCV — logo nằm bên trái card).
 * Khi doanh nghiệp chưa có logo, hiển thị biểu tượng ảnh rỗng làm mặc định thay vì để trống.
 */
export function CompanyLogo({ src, name, size = 'md', className }: CompanyLogoProps) {
  const config = sizeStyles[size];

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-secondary',
        config.box,
        className,
      )}
    >
      {src ? (
        <Image
          src={src}
          alt={`Logo ${name || 'doanh nghiệp'}`}
          width={config.px}
          height={config.px}
          unoptimized
          className="h-full w-full object-contain p-1"
        />
      ) : (
        <ImageOff className={cn('text-text-muted', config.icon)} aria-hidden="true" />
      )}
    </span>
  );
}
