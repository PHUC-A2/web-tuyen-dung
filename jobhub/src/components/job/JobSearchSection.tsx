'use client';

import { useEffect, useRef, useState } from 'react';
import { Filter, SearchX, X } from 'lucide-react';
import {
  Button,
  Card,
  Checkbox,
  Drawer,
  EmptyState,
  Pagination,
  Select,
  Skeleton,
  useToast,
  type SelectOption,
} from '@/components/ui';
import { useSearch } from '@/components/search';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { JobCard } from './JobCard';
import {
  JOB_EMPLOYMENT_TYPE_LABELS,
  JOB_LEVEL_LABELS,
  JOB_WORK_MODE_LABELS,
  PROVINCES,
  SALARY_RANGE_OPTIONS,
} from './jobLabels';
import type { CatalogOptionDto } from '@/types/profile';
import type { JobListQuery, JobListResultDto } from '@/types/job';
import type { JobEmploymentType, JobLevel, WorkMode } from '@/types/enums';

const EMPLOYMENT_TYPE_OPTIONS = (Object.keys(JOB_EMPLOYMENT_TYPE_LABELS) as JobEmploymentType[]).map((value) => ({
  value,
  label: JOB_EMPLOYMENT_TYPE_LABELS[value],
}));
const WORK_MODE_OPTIONS = (Object.keys(JOB_WORK_MODE_LABELS) as WorkMode[]).map((value) => ({
  value,
  label: JOB_WORK_MODE_LABELS[value],
}));
const JOB_LEVEL_OPTIONS = (Object.keys(JOB_LEVEL_LABELS) as JobLevel[]).map((value) => ({
  value,
  label: JOB_LEVEL_LABELS[value],
}));
const PROVINCE_OPTIONS = PROVINCES.map((name) => ({ value: name, label: name }));
const SALARY_OPTIONS = SALARY_RANGE_OPTIONS.map((option) => ({ value: option.value, label: option.label }));

interface FilterState {
  keyword: string;
  industryId: string;
  skillIds: number[];
  province: string;
  employmentType: string;
  jobLevel: string;
  workMode: string;
  salaryRange: string;
}

/**
 * Khối tìm kiếm & lọc việc làm phía Client (T09.1 / UC09):
 * từ khóa + lọc ngành/kỹ năng/địa điểm/mức lương/cấp bậc/hình thức, chip bộ lọc
 * và drawer bộ lọc trên mobile; phân trang qua API công khai.
 */
export function JobSearchSection({
  initial,
  initialFilters,
  industries,
  skills,
}: {
  initial: JobListResultDto;
  initialFilters: JobListQuery;
  industries: CatalogOptionDto[];
  skills: CatalogOptionDto[];
}) {
  const toast = useToast();
  const { keyword: headerKeyword, setKeyword: setHeaderKeyword, mode } = useSearch();
  const [filters, setFilters] = useState<FilterState>({
    keyword: initialFilters.keyword ?? '',
    industryId: initialFilters.industryId ? String(initialFilters.industryId) : '',
    skillIds: initialFilters.skillIds ?? [],
    province: initialFilters.province ?? '',
    employmentType: initialFilters.employmentType ?? '',
    jobLevel: initialFilters.jobLevel ?? '',
    workMode: initialFilters.workMode ?? '',
    salaryRange: '',
  });
  const [applied, setApplied] = useState<FilterState>({
    keyword: initialFilters.keyword ?? '',
    industryId: initialFilters.industryId ? String(initialFilters.industryId) : '',
    skillIds: initialFilters.skillIds ?? [],
    province: initialFilters.province ?? '',
    employmentType: initialFilters.employmentType ?? '',
    jobLevel: initialFilters.jobLevel ?? '',
    workMode: initialFilters.workMode ?? '',
    salaryRange: '',
  });
  const [result, setResult] = useState<JobListResultDto>(initial);
  const [isLoading, setIsLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const appliedRef = useRef(applied);
  /** Đánh dấu lần chạy đầu của effect đồng bộ từ khóa (khi mount). */
  const isFirstKeywordSync = useRef(true);

  const industryOptions = industries.map((industry) => ({ value: String(industry.id), label: industry.name }));

  function buildQuery(next: FilterState, page: number): string {
    const params = new URLSearchParams();
    if (next.keyword.trim()) params.set('keyword', next.keyword.trim());
    if (next.industryId) params.set('industryId', next.industryId);
    next.skillIds.forEach((id) => params.append('skillIds', String(id)));
    if (next.province) params.set('province', next.province);
    if (next.employmentType) params.set('employmentType', next.employmentType);
    if (next.jobLevel) params.set('jobLevel', next.jobLevel);
    if (next.workMode) params.set('workMode', next.workMode);
    const range = SALARY_RANGE_OPTIONS.find((option) => option.value === next.salaryRange);
    if (range?.min) params.set('salaryMin', String(range.min));
    if (range?.max) params.set('salaryMax', String(range.max));
    params.set('page', String(page));
    return params.toString();
  }

  async function fetchJobs(next: FilterState, page: number) {
    setApplied(next);
    setIsLoading(true);
    setDrawerOpen(false);
    try {
      const data = await apiRequest<JobListResultDto>(`/api/jobs?${buildQuery(next, page)}`);
      setResult(data);
    } catch (error) {
      toast.error(
        'Không tải được danh sách việc làm',
        error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  // Giữ ref đồng bộ với `applied` mới nhất để effect từ khóa đọc được mà không cần
  // đưa `applied` vào danh sách phụ thuộc (tránh tải lại khi bộ lọc thay đổi).
  useEffect(() => {
    appliedRef.current = applied;
  }, [applied]);

  // Đồng bộ từ khóa giữa thanh tìm kiếm ở Header và danh sách ở trang Việc làm (T09):
  // gõ ở Header → kết quả cập nhật ngay tại trang này; mở trang kèm `?keyword=` → đẩy lên Header.
  useEffect(() => {
    if (isFirstKeywordSync.current) {
      isFirstKeywordSync.current = false;
      const fromUrl = initialFilters.keyword ?? '';
      if (fromUrl !== headerKeyword) setHeaderKeyword(fromUrl);
      return;
    }
    const trimmed = headerKeyword.trim();
    // Nhà tuyển dụng tìm ứng viên (panel ở Header) nên không lọc lại danh sách việc làm tại đây.
    if (mode === 'candidate') return;
    if (trimmed === appliedRef.current.keyword) return;
    void fetchJobs({ ...appliedRef.current, keyword: trimmed }, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [headerKeyword]);

  /** Đặt lại từ khóa trên thanh tìm kiếm Header; effect phía trên sẽ tự tải lại danh sách. */
  function clearHeaderKeyword() {
    setHeaderKeyword('');
  }

  function updateFilter<K extends keyof FilterState>(key: K, value: FilterState[K]) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  function toggleSkill(skillId: number) {
    setFilters((prev) => ({
      ...prev,
      skillIds: prev.skillIds.includes(skillId)
        ? prev.skillIds.filter((id) => id !== skillId)
        : [...prev.skillIds, skillId],
    }));
  }

  function resetFilters() {
    clearHeaderKeyword();
    void fetchJobs(
      {
        keyword: '',
        industryId: '',
        skillIds: [],
        province: '',
        employmentType: '',
        jobLevel: '',
        workMode: '',
        salaryRange: '',
      },
      1,
    );
  }

  /** Áp dụng tiêu chí lọc, giữ nguyên từ khóa đang có trên thanh tìm kiếm Header. */
  function applyFilters() {
    void fetchJobs({ ...filters, keyword: appliedRef.current.keyword }, 1);
  }

  const activeChips: { key: string; label: string; onRemove: () => void }[] = [];
  if (applied.keyword) {
    activeChips.push({
      key: 'keyword',
      label: `Từ khóa: ${applied.keyword}`,
      onRemove: () => {
        clearHeaderKeyword();
        void fetchJobs({ ...applied, keyword: '' }, 1);
      },
    });
  }
  if (applied.industryId) {
    const name = industries.find((industry) => String(industry.id) === applied.industryId)?.name ?? 'Lĩnh vực';
    activeChips.push({
      key: 'industry',
      label: name,
      onRemove: () => fetchJobs({ ...applied, industryId: '' }, 1),
    });
  }
  applied.skillIds.forEach((id) => {
    const name = skills.find((skill) => skill.id === id)?.name ?? `Kỹ năng #${id}`;
    activeChips.push({
      key: `skill-${id}`,
      label: name,
      onRemove: () => fetchJobs({ ...applied, skillIds: applied.skillIds.filter((item) => item !== id) }, 1),
    });
  });
  if (applied.province) {
    activeChips.push({
      key: 'province',
      label: applied.province,
      onRemove: () => fetchJobs({ ...applied, province: '' }, 1),
    });
  }
  if (applied.employmentType) {
    activeChips.push({
      key: 'employmentType',
      label: JOB_EMPLOYMENT_TYPE_LABELS[applied.employmentType as JobEmploymentType],
      onRemove: () => fetchJobs({ ...applied, employmentType: '' }, 1),
    });
  }
  if (applied.jobLevel) {
    activeChips.push({
      key: 'jobLevel',
      label: JOB_LEVEL_LABELS[applied.jobLevel as JobLevel],
      onRemove: () => fetchJobs({ ...applied, jobLevel: '' }, 1),
    });
  }
  if (applied.workMode) {
    activeChips.push({
      key: 'workMode',
      label: JOB_WORK_MODE_LABELS[applied.workMode as WorkMode],
      onRemove: () => fetchJobs({ ...applied, workMode: '' }, 1),
    });
  }
  if (applied.salaryRange) {
    const label = SALARY_RANGE_OPTIONS.find((option) => option.value === applied.salaryRange)?.label ?? 'Mức lương';
    activeChips.push({
      key: 'salary',
      label,
      onRemove: () => fetchJobs({ ...applied, salaryRange: '' }, 1),
    });
  }

  const withAll = (label: string, options: SelectOption[]): SelectOption[] => [{ value: '', label }, ...options];

  const renderFilterFields = () => (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <span className="text-body-sm font-medium text-text-secondary">Kỹ năng</span>
        <div className="flex max-h-56 flex-col gap-2 overflow-y-auto pr-1">
          {skills.length === 0 ? (
            <span className="text-body-sm text-text-tertiary">Chưa có kỹ năng nào.</span>
          ) : (
            skills.map((skill) => (
              <Checkbox
                key={skill.id}
                label={skill.name}
                checked={filters.skillIds.includes(skill.id)}
                onChange={() => toggleSkill(skill.id)}
              />
            ))
          )}
        </div>
      </div>
      <Select
        label="Lĩnh vực"
        options={withAll('Tất cả lĩnh vực', industryOptions)}
        value={filters.industryId}
        onChange={(event) => updateFilter('industryId', event.target.value)}
      />
      <Select
        label="Địa điểm"
        options={withAll('Tất cả địa điểm', PROVINCE_OPTIONS)}
        value={filters.province}
        onChange={(event) => updateFilter('province', event.target.value)}
      />
      <Select
        label="Mức lương"
        options={withAll('Tất cả mức lương', SALARY_OPTIONS)}
        value={filters.salaryRange}
        onChange={(event) => updateFilter('salaryRange', event.target.value)}
      />
      <Select
        label="Hình thức làm việc"
        options={withAll('Tất cả hình thức', EMPLOYMENT_TYPE_OPTIONS)}
        value={filters.employmentType}
        onChange={(event) => updateFilter('employmentType', event.target.value)}
      />
      <Select
        label="Cấp bậc"
        options={withAll('Tất cả cấp bậc', JOB_LEVEL_OPTIONS)}
        value={filters.jobLevel}
        onChange={(event) => updateFilter('jobLevel', event.target.value)}
      />
      <Select
        label="Địa điểm làm việc"
        options={withAll('Tất cả', WORK_MODE_OPTIONS)}
        value={filters.workMode}
        onChange={(event) => updateFilter('workMode', event.target.value)}
      />
      <div className="flex items-center gap-2 pt-1">
        <Button className="flex-1" onClick={applyFilters}>
          Áp dụng bộ lọc
        </Button>
        <Button variant="outline" onClick={resetFilters}>
          Xóa
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-h2 font-bold text-text-primary">Việc làm</h1>
        <p className="text-body text-text-secondary">
          Tìm kiếm cơ hội thực tập và việc làm phù hợp với kỹ năng, ngành học của bạn bằng thanh tìm kiếm ở đầu trang.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="lg:hidden"
          leftIcon={<Filter className="h-4 w-4" aria-hidden="true" />}
          onClick={() => setDrawerOpen(true)}
        >
          Bộ lọc
        </Button>
        {activeChips.map((chip) => (
          <span
            key={chip.key}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-body-sm text-text-secondary"
          >
            {chip.label}
            <button
              type="button"
              aria-label={`Bỏ lọc ${chip.label}`}
              onClick={chip.onRemove}
              className="inline-flex h-4 w-4 items-center justify-center rounded-full text-text-muted transition-colors duration-150 ease-out hover:bg-surface-hover hover:text-text-secondary"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </span>
        ))}
        {activeChips.length > 0 ? (
          <Button variant="link" size="sm" onClick={resetFilters}>
            Xóa tất cả bộ lọc
          </Button>
        ) : null}
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <aside className="hidden w-[300px] shrink-0 lg:block">
          <Card className="sticky top-24">
            <div className="flex flex-col gap-4">
              <h2 className="text-h4 font-semibold text-text-primary">Bộ lọc</h2>
              {renderFilterFields()}
            </div>
          </Card>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <p className="text-body-sm text-text-secondary">
            {isLoading ? 'Đang tải danh sách...' : `Tìm thấy ${result.total} việc làm`}
          </p>

          {isLoading ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <Card key={index} className="flex flex-col gap-4">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-16 w-full" />
                </Card>
              ))}
            </div>
          ) : result.items.length === 0 ? (
            <Card padding="none">
              <EmptyState
                icon={<SearchX className="h-6 w-6" aria-hidden="true" />}
                title="Không tìm thấy việc làm phù hợp"
                description="Hãy thử điều chỉnh từ khóa hoặc bỏ một vài bộ lọc để xem thêm kết quả."
                action={
                  activeChips.length > 0 ? (
                    <Button variant="outline" onClick={resetFilters}>
                      Xóa tất cả bộ lọc
                    </Button>
                  ) : undefined
                }
              />
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {result.items.map((job, index) => (
                <JobCard key={job.id} job={job} index={index} />
              ))}
            </div>
          )}

          <div className={cn('flex items-center justify-between gap-3', result.totalPages <= 1 && 'justify-center')}>
            <Pagination
              page={result.page}
              totalPages={result.totalPages}
              onChange={(page) => fetchJobs(applied, page)}
            />
          </div>
        </div>
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Bộ lọc việc làm"
        side="left"
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={resetFilters}>
              Xóa bộ lọc
            </Button>
            <Button onClick={applyFilters}>Áp dụng</Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <span className="text-h4 font-semibold text-text-primary">Tiêu chí lọc</span>
          {renderFilterFields()}
        </div>
      </Drawer>
    </div>
  );
}
