'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { apiRequest } from '@/lib/api-client';
import { useAuth } from '@/components/shared';
import type { CandidateListItemDto, CandidateListResultDto } from '@/types/candidate';
import type { JobListItemDto, JobListResultDto } from '@/types/job';

/**
 * Ngữ cảnh tìm kiếm dùng chung cho Header và các trang (T09).
 *
 * Thanh tìm kiếm được đặt ở Header; khi người dùng gõ từ khóa, provider tải trước
 * danh sách gợi ý (debounce) để:
 * - Header hiển thị panel gợi ý kiểu Google khi đang ở trang không có danh sách.
 * - Trang chủ và trang Việc làm hiển thị kết quả gợi ý ngay tại trang đó.
 *
 * Từ khóa được đối chiếu trên MỌI tiêu chí của tin tuyển dụng. Khi tài khoản là nhà
 * tuyển dụng (`EMPLOYER`), ngoài việc làm còn tìm trên toàn bộ hồ sơ sinh viên.
 */
export type SearchMode = 'job' | 'candidate';

interface SearchContextValue {
  keyword: string;
  setKeyword: (value: string) => void;
  clear: () => void;
  /** Chế độ tìm kiếm theo vai trò: nhà tuyển dụng tìm ứng viên, còn lại tìm việc làm. */
  mode: SearchMode;
  /** Gợi ý việc làm (mọi vai trò đều có). */
  suggestions: JobListItemDto[];
  /** Gợi ý ứng viên (chỉ có khi tài khoản là nhà tuyển dụng). */
  candidateSuggestions: CandidateListItemDto[];
  /** Tổng số việc làm khớp từ khóa. */
  total: number;
  isSuggesting: boolean;
}

const SearchContext = createContext<SearchContextValue | null>(null);

/** Số gợi ý tối đa hiển thị trong panel/khu vực gợi ý. */
export const SEARCH_SUGGESTION_LIMIT = 6;

interface SuggestionPayload {
  keyword: string;
  jobs: JobListItemDto[];
  candidates: CandidateListItemDto[];
  total: number;
}

const EMPTY_PAYLOAD: SuggestionPayload = { keyword: '', jobs: [], candidates: [], total: 0 };

export function SearchProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const mode: SearchMode = user?.role === 'EMPLOYER' ? 'candidate' : 'job';

  const [keyword, setKeywordState] = useState('');
  /** Kết quả gợi ý gần nhất, kèm từ khóa và chế độ đã tạo ra nó để phát hiện dữ liệu cũ. */
  const [fetched, setFetched] = useState<{ keyword: string; mode: SearchMode; payload: SuggestionPayload }>({
    keyword: '',
    mode: 'job',
    payload: EMPTY_PAYLOAD,
  });
  const [isFetching, setIsFetching] = useState(false);

  useEffect(() => {
    const trimmed = keyword.trim();
    if (!trimmed) return;

    let active = true;
    const timer = setTimeout(async () => {
      setIsFetching(true);
      const params = new URLSearchParams({
        keyword: trimmed,
        page: '1',
        pageSize: String(SEARCH_SUGGESTION_LIMIT),
      });
      const authMode = mode;
      const searchJobs = apiRequest<JobListResultDto>(`/api/jobs?${params.toString()}`);
      const searchCandidates =
        authMode === 'candidate'
          ? apiRequest<CandidateListResultDto>(`/api/candidates?${params.toString()}`).catch(() => null)
          : Promise.resolve(null);

      try {
        const [jobResult, candidateResult] = await Promise.all([searchJobs, searchCandidates]);
        if (!active) return;
        setFetched({
          keyword: trimmed,
          mode: authMode,
          payload: {
            keyword: trimmed,
            jobs: jobResult.items,
            candidates: candidateResult?.items ?? [],
            total: jobResult.total,
          },
        });
      } catch {
        if (!active) return;
        setFetched({
          keyword: trimmed,
          mode: authMode,
          payload: { ...EMPTY_PAYLOAD, keyword: trimmed },
        });
      } finally {
        if (active) setIsFetching(false);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [keyword, mode]);

  const setKeyword = useCallback((value: string) => setKeywordState(value), []);
  const clear = useCallback(() => setKeywordState(''), []);

  const value = useMemo<SearchContextValue>(() => {
    const trimmedKeyword = keyword.trim();
    const hasKeyword = trimmedKeyword.length > 0;
    const isCurrent = hasKeyword && fetched.keyword === trimmedKeyword && fetched.mode === mode;
    return {
      keyword,
      setKeyword,
      clear,
      mode,
      suggestions: isCurrent ? fetched.payload.jobs : [],
      candidateSuggestions: isCurrent ? fetched.payload.candidates : [],
      total: isCurrent ? fetched.payload.total : 0,
      isSuggesting: hasKeyword && (isFetching || !isCurrent),
    };
  }, [keyword, setKeyword, clear, mode, fetched, isFetching]);

  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>;
}

/** Truy cập ngữ cảnh tìm kiếm; báo lỗi rõ ràng nếu dùng ngoài `SearchProvider`. */
export function useSearch(): SearchContextValue {
  const context = useContext(SearchContext);
  if (!context) {
    throw new Error('useSearch phải được sử dụng bên trong <SearchProvider>.');
  }
  return context;
}
