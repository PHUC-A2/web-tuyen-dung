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
import type { JobListItemDto, JobListResultDto } from '@/types/job';

/**
 * Ngữ cảnh tìm kiếm dùng chung cho Header và các trang (T09).
 *
 * Thanh tìm kiếm được đặt ở Header; khi người dùng gõ từ khóa, provider tải trước
 * danh sách gợi ý (debounce) để:
 * - Header hiển thị panel gợi ý kiểu TopCV khi đang ở trang không có danh sách.
 * - Trang chủ và trang Việc làm hiển thị kết quả gợi ý ngay tại trang đó.
 */
interface SearchContextValue {
  keyword: string;
  /** Từ khóa đã bỏ khoảng trắng thừa và chuyển thành chữ thường để so khớp. */
  setKeyword: (value: string) => void;
  clear: () => void;
  suggestions: JobListItemDto[];
  total: number;
  isSuggesting: boolean;
}

const SearchContext = createContext<SearchContextValue | null>(null);

/** Số gợi ý tối đa hiển thị trong panel/khu vực gợi ý. */
export const SEARCH_SUGGESTION_LIMIT = 6;

export function SearchProvider({ children }: { children: ReactNode }) {
  const [keyword, setKeywordState] = useState('');
  /** Kết quả gợi ý gần nhất, kèm từ khóa đã tạo ra nó để phát hiện kết quả cũ. */
  const [fetched, setFetched] = useState<{ keyword: string; items: JobListItemDto[]; total: number }>({
    keyword: '',
    items: [],
    total: 0,
  });
  const [isFetching, setIsFetching] = useState(false);

  useEffect(() => {
    const trimmed = keyword.trim();
    if (!trimmed) return;

    let active = true;
    const timer = setTimeout(async () => {
      setIsFetching(true);
      try {
        const params = new URLSearchParams({
          keyword: trimmed,
          page: '1',
          pageSize: String(SEARCH_SUGGESTION_LIMIT),
        });
        const data = await apiRequest<JobListResultDto>(`/api/jobs?${params.toString()}`);
        if (!active) return;
        setFetched({ keyword: trimmed, items: data.items, total: data.total });
      } catch {
        if (!active) return;
        setFetched({ keyword: trimmed, items: [], total: 0 });
      } finally {
        if (active) setIsFetching(false);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [keyword]);

  const setKeyword = useCallback((value: string) => setKeywordState(value), []);
  const clear = useCallback(() => setKeywordState(''), []);

  const value = useMemo<SearchContextValue>(() => {
    const trimmedKeyword = keyword.trim();
    const hasKeyword = trimmedKeyword.length > 0;
    const isCurrent = hasKeyword && fetched.keyword === trimmedKeyword;
    return {
      keyword,
      setKeyword,
      clear,
      suggestions: isCurrent ? fetched.items : [],
      total: isCurrent ? fetched.total : 0,
      isSuggesting: hasKeyword && (isFetching || !isCurrent),
    };
  }, [keyword, setKeyword, clear, fetched, isFetching]);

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
