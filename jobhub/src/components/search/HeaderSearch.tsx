'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSearch } from './SearchProvider';

/**
 * Thanh tìm kiếm dùng chung ở Header (T09).
 *
 * - Co giãn theo bề rộng giao diện và mở rộng khi được chọn (animation CSS).
 * - Gõ từ khóa: hiển thị gợi ý theo từ khóa.
 *   • Ở trang chủ `/` và trang `/jobs`: gợi ý hiển thị ngay tại trang đó (không mở panel).
 *   • Ở trang khác: mở panel gợi ý kiểu TopCV; nhấn vào sẽ tới chi tiết tin.
 */
export function HeaderSearch({ variant = 'inline' }: { variant?: 'inline' | 'block' }) {
  const router = useRouter();
  const pathname = usePathname();
  const { keyword, setKeyword, clear, suggestions, total, isSuggesting } = useSearch();
  const [focused, setFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Trang chủ và trang Việc làm đã có khu vực kết quả nên không mở panel gợi ý.
  const inlinePage = pathname === '/' || pathname === '/jobs';
  const hasKeyword = keyword.trim().length > 0;
  const showPanel = focused && variant === 'inline' && !inlinePage && hasKeyword;

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setFocused(false);
    }
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  /** Xác nhận tìm kiếm: ở trang chủ/Việc làm giữ nguyên (kết quả hiển thị tại trang). */
  function submit() {
    const trimmed = keyword.trim();
    if (!trimmed) return;
    setFocused(false);
    if (pathname === '/' || pathname === '/jobs') return;
    router.push(`/jobs?keyword=${encodeURIComponent(trimmed)}`);
  }

  function goToJob(slug: string) {
    setFocused(false);
    router.push(`/jobs/${slug}`);
  }

  function handleReset() {
    clear();
    setFocused(true);
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative w-full min-w-0 transition-all duration-300 ease-out',
        variant === 'inline' && (focused ? 'lg:max-w-[520px]' : 'lg:max-w-[280px]'),
      )}
    >
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-text-muted"
        aria-hidden="true"
      />
      <input
        type="search"
        value={keyword}
        placeholder="Tìm việc làm, kỹ năng, công ty..."
        aria-label="Tìm kiếm việc làm"
        onChange={(event) => setKeyword(event.target.value)}
        onFocus={() => setFocused(true)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') submit();
          if (event.key === 'Escape') setFocused(false);
        }}
        className={cn(
          'h-10 w-full rounded-full border border-border-strong bg-surface-secondary pl-10 pr-10 text-body text-text-primary',
          'placeholder:text-text-muted transition-colors duration-150 ease-out',
          'hover:border-border-hover focus:border-border-focus focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary-100',
          '[&::-webkit-search-cancel-button]:hidden',
        )}
      />
      {isSuggesting ? (
        <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-text-muted" aria-hidden="true" />
      ) : hasKeyword ? (
        <button
          type="button"
          onClick={handleReset}
          aria-label="Xóa từ khóa tìm kiếm"
          className="absolute right-2.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-text-muted transition-colors duration-150 ease-out hover:bg-surface-secondary hover:text-text-secondary"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}

      {showPanel ? (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-lg border border-border bg-surface shadow-lg">
          {suggestions.length === 0 ? (
            <p className="px-4 py-3 text-body-sm text-text-tertiary">
              {isSuggesting ? 'Đang tìm kiếm...' : 'Không tìm thấy việc làm phù hợp.'}
            </p>
          ) : (
            <ul className="flex flex-col py-1">
              {suggestions.map((job) => (
                <li key={job.id}>
                  <button
                    type="button"
                    onClick={() => goToJob(job.slug)}
                    className="flex w-full flex-col items-start gap-0.5 px-4 py-2.5 text-left transition-colors duration-150 ease-out hover:bg-primary-50"
                  >
                    <span className="line-clamp-1 text-body-sm font-medium text-text-primary">{job.title}</span>
                    <span className="line-clamp-1 text-caption text-text-tertiary">
                      {job.companyName}
                      {job.province ? ` • ${job.province}` : ''}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={submit}
            className="flex w-full items-center justify-between gap-2 border-t border-border-light px-4 py-2.5 text-body-sm font-medium text-primary-700 transition-colors duration-150 ease-out hover:bg-primary-50"
          >
            <span className="line-clamp-1">Xem tất cả kết quả cho “{keyword.trim()}”</span>
            {total > 0 ? <span className="shrink-0 text-caption text-text-tertiary">{total} tin</span> : null}
          </button>
        </div>
      ) : null}
    </div>
  );
}
