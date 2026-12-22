'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Briefcase, Loader2, Search, Users, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSearch } from './SearchProvider';

/**
 * Thanh tìm kiếm dùng chung ở Header (T09).
 *
 * - Co giãn theo bề rộng giao diện và mở rộng khi được chọn (animation CSS).
 * - Ô nhập và panel gợi ý liền mạch, bo tròn hai đầu như Google (một khối thống nhất).
 * - Gõ từ khóa:
 *   • Ở trang chủ `/` và trang `/jobs`: kết quả việc làm hiển thị ngay tại trang (không mở panel).
 *   • Ở trang khác: mở panel gợi ý; nhấn vào sẽ tới chi tiết tin.
 *   • Tài khoản nhà tuyển dụng: luôn mở panel, kèm nhóm gợi ý ứng viên.
 */
export function HeaderSearch({ variant = 'inline' }: { variant?: 'inline' | 'block' }) {
  const router = useRouter();
  const pathname = usePathname();
  const { keyword, setKeyword, clear, mode, suggestions, candidateSuggestions, total, isSuggesting } = useSearch();
  const [focused, setFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isEmployer = mode === 'candidate';
  // Trang chủ và trang Việc làm đã có khu vực kết quả nên không mở panel (trừ nhà tuyển dụng).
  const inlinePage = pathname === '/' || pathname === '/jobs';
  const hasKeyword = keyword.trim().length > 0;
  const showPanel = focused && variant === 'inline' && hasKeyword && (isEmployer || !inlinePage);
  const hasSuggestions = suggestions.length > 0 || candidateSuggestions.length > 0;

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setFocused(false);
    }
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  /** Xác nhận tìm kiếm: nhà tuyển dụng tới trang ứng viên; còn lại giữ kết quả tại trang. */
  function submit() {
    const trimmed = keyword.trim();
    if (!trimmed) return;
    setFocused(false);
    if (isEmployer) {
      router.push(`/company/candidates?keyword=${encodeURIComponent(trimmed)}`);
      return;
    }
    if (pathname === '/' || pathname === '/jobs') return;
    router.push(`/jobs?keyword=${encodeURIComponent(trimmed)}`);
  }

  function goToAllJobs() {
    const trimmed = keyword.trim();
    if (!trimmed) return;
    setFocused(false);
    router.push(`/jobs?keyword=${encodeURIComponent(trimmed)}`);
  }

  function goToJob(slug: string) {
    setFocused(false);
    router.push(`/jobs/${slug}`);
  }

  function goToCandidate(userId: number) {
    setFocused(false);
    router.push(`/company/candidates/${userId}`);
  }

  function handleReset() {
    clear();
    setFocused(true);
  }

  function renderGroup(label: string, icon: ReactNode, items: ReactNode) {
    return (
      <div className="flex flex-col">
        <span className="inline-flex items-center gap-1.5 px-4 pb-1 pt-2 text-caption font-semibold uppercase tracking-wide text-text-tertiary">
          {icon}
          {label}
        </span>
        <ul className="flex flex-col pb-1">{items}</ul>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative w-full min-w-0 transition-[max-width] duration-300 ease-out',
        variant === 'inline' && (focused ? 'lg:max-w-[520px]' : 'lg:max-w-[280px]'),
      )}
    >
      {/* Ô nhập: khi mở panel chỉ bo tròn hai góc trên để liền mạch với panel bên dưới. */}
      <div
        className={cn(
          'relative flex h-10 items-center border transition-colors duration-150 ease-out',
          showPanel
            ? 'rounded-t-2xl border-border-strong bg-surface shadow-lg'
            : 'rounded-full border-border-strong bg-surface-secondary',
          !showPanel && 'hover:border-border-hover',
          focused && !showPanel && 'border-border-focus bg-surface ring-2 ring-primary-100',
        )}
      >
        <Search
          className="pointer-events-none absolute left-3 h-[18px] w-[18px] text-text-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          value={keyword}
          placeholder={isEmployer ? 'Tìm ứng viên theo kỹ năng, trường, vị trí...' : 'Tìm việc làm, kỹ năng, công ty...'}
          aria-label={isEmployer ? 'Tìm kiếm ứng viên' : 'Tìm kiếm việc làm'}
          onChange={(event) => setKeyword(event.target.value)}
          onFocus={() => setFocused(true)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') submit();
            if (event.key === 'Escape') setFocused(false);
          }}
          className={cn(
            // `appearance-none` gỡ kiểu dựng sẵn của trình duyệt cho input[type=search]
            // để không còn viền vuông lộ ra bên trong khung bo tròn.
            'h-full w-full appearance-none rounded-full border-0 bg-transparent pl-10 pr-10 text-body text-text-primary',
            'placeholder:text-text-muted focus:outline-none',
            '[&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:appearance-none',
          )}
        />
        {isSuggesting ? (
          <Loader2
            className="absolute right-3 h-4 w-4 animate-spin text-text-muted"
            aria-hidden="true"
          />
        ) : hasKeyword ? (
          <button
            type="button"
            onClick={handleReset}
            aria-label="Xóa từ khóa tìm kiếm"
            className="absolute right-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full text-text-muted transition-colors duration-150 ease-out hover:bg-surface-secondary hover:text-text-secondary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {/* Panel gợi ý: không có khe hở, bo tròn hai góc dưới để nối liền với ô nhập. */}
      {showPanel ? (
        <div className="absolute left-0 right-0 top-10 z-50 overflow-hidden rounded-b-2xl border border-t-0 border-border-strong bg-surface shadow-lg">
          {!hasSuggestions ? (
            <p className="px-4 py-3 text-body-sm text-text-tertiary">
              {isSuggesting
                ? 'Đang tìm kiếm...'
                : isEmployer
                  ? 'Không tìm thấy ứng viên hoặc việc làm phù hợp.'
                  : 'Không tìm thấy việc làm phù hợp.'}
            </p>
          ) : (
            <div className="flex flex-col py-1">
              {isEmployer && candidateSuggestions.length > 0
                ? renderGroup(
                    'Ứng viên',
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />,
                    candidateSuggestions.map((candidate) => (
                      <li key={candidate.userId}>
                        <button
                          type="button"
                          onClick={() => goToCandidate(candidate.userId)}
                          className="flex w-full flex-col items-start gap-0.5 px-4 py-2.5 text-left transition-colors duration-150 ease-out hover:bg-primary-50"
                        >
                          <span className="line-clamp-1 text-body-sm font-medium text-text-primary">
                            {candidate.fullName}
                          </span>
                          <span className="line-clamp-1 text-caption text-text-tertiary">
                            {[candidate.headline ?? candidate.desiredPosition, candidate.province]
                              .filter(Boolean)
                              .join(' • ') || 'Hồ sơ sinh viên'}
                          </span>
                        </button>
                      </li>
                    )),
                  )
                : null}

              {suggestions.length > 0
                ? renderGroup(
                    'Tin tuyển dụng',
                    <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />,
                    suggestions.map((job) => (
                      <li key={job.id}>
                        <button
                          type="button"
                          onClick={() => goToJob(job.slug)}
                          className="flex w-full flex-col items-start gap-0.5 px-4 py-2.5 text-left transition-colors duration-150 ease-out hover:bg-primary-50"
                        >
                          <span className="line-clamp-1 text-body-sm font-medium text-text-primary">
                            {job.title}
                          </span>
                          <span className="line-clamp-1 text-caption text-text-tertiary">
                            {job.companyName}
                            {job.province ? ` • ${job.province}` : ''}
                          </span>
                        </button>
                      </li>
                    )),
                  )
                : null}
            </div>
          )}

          <button
            type="button"
            onClick={submit}
            className="flex w-full items-center justify-between gap-2 border-t border-border-light px-4 py-2.5 text-body-sm font-medium text-primary-700 transition-colors duration-150 ease-out hover:bg-primary-50"
          >
            <span className="line-clamp-1">
              {isEmployer
                ? `Xem tất cả ứng viên cho “${keyword.trim()}”`
                : `Xem tất cả kết quả cho “${keyword.trim()}”`}
            </span>
            {!isEmployer && total > 0 ? (
              <span className="shrink-0 text-caption text-text-tertiary">{total} tin</span>
            ) : null}
          </button>

          {isEmployer && suggestions.length > 0 ? (
            <button
              type="button"
              onClick={goToAllJobs}
              className="flex w-full items-center justify-between gap-2 border-t border-border-light px-4 py-2.5 text-body-sm font-medium text-primary-700 transition-colors duration-150 ease-out hover:bg-primary-50"
            >
              <span className="line-clamp-1">Xem tất cả tin tuyển dụng cho “{keyword.trim()}”</span>
              {total > 0 ? (
                <span className="shrink-0 text-caption text-text-tertiary">{total} tin</span>
              ) : null}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
