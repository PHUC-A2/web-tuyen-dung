'use client';

import { useState } from 'react';
import { Filter, SearchX, X } from 'lucide-react';
import {
  Button,
  Card,
  Checkbox,
  Drawer,
  EmptyState,
  Pagination,
  SearchInput,
  Select,
  Skeleton,
  useToast,
  type SelectOption,
} from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { CandidateCard } from './CandidateCard';
import { JOB_WORK_MODE_LABELS } from '@/components/job/jobLabels';
import type { CatalogOptionDto } from '@/types/profile';
import type { CandidateListQuery, CandidateListResultDto } from '@/types/candidate';
import type { WorkMode } from '@/types/enums';

const WORK_MODE_OPTIONS = (Object.keys(JOB_WORK_MODE_LABELS) as WorkMode[]).map((value) => ({
  value,
  label: JOB_WORK_MODE_LABELS[value],
}));
const STUDY_YEAR_OPTIONS: SelectOption[] = [1, 2, 3, 4, 5, 6].map((year) => ({
  value: String(year),
  label: `Năm ${year}`,
}));

interface FilterState {
  keyword: string;
  universityId: string;
  majorId: string;
  studyYear: string;
  skillIds: number[];
  hasExperience: boolean;
  workMode: string;
}

function toFilterState(query: CandidateListQuery): FilterState {
  return {
    keyword: query.keyword ?? '',
    universityId: query.universityId ? String(query.universityId) : '',
    majorId: query.majorId ? String(query.majorId) : '',
    studyYear: query.studyYear ? String(query.studyYear) : '',
    skillIds: query.skillIds ?? [],
    hasExperience: query.hasExperience ?? false,
    workMode: query.workMode ?? '',
  };
}

/**
 * Khối tìm kiếm & lọc sinh viên phía Nhà tuyển dụng (T10.1 / UC10):
 * từ khóa + lọc trường/ngành/năm học/kỹ năng/kinh nghiệm/hình thức làm việc,
 * chip bộ lọc và drawer bộ lọc trên mobile; phân trang qua API `/api/candidates`.
 */
export function CandidateSearchSection({
  initial,
  initialFilters,
  universities,
  majors,
  skills,
}: {
  initial: CandidateListResultDto;
  initialFilters: CandidateListQuery;
  universities: CatalogOptionDto[];
  majors: CatalogOptionDto[];
  skills: CatalogOptionDto[];
}) {
  const toast = useToast();
  const [filters, setFilters] = useState<FilterState>(() => toFilterState(initialFilters));
  const [applied, setApplied] = useState<FilterState>(() => toFilterState(initialFilters));
  const [result, setResult] = useState<CandidateListResultDto>(initial);
  const [isLoading, setIsLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const universityOptions = universities.map((university) => ({
    value: String(university.id),
    label: university.name,
  }));
  const majorOptions = majors.map((major) => ({ value: String(major.id), label: major.name }));

  function buildQuery(next: FilterState, page: number): string {
    const params = new URLSearchParams();
    if (next.keyword.trim()) params.set('keyword', next.keyword.trim());
    if (next.universityId) params.set('universityId', next.universityId);
    if (next.majorId) params.set('majorId', next.majorId);
    if (next.studyYear) params.set('studyYear', next.studyYear);
    next.skillIds.forEach((id) => params.append('skillIds', String(id)));
    if (next.hasExperience) params.set('hasExperience', 'true');
    if (next.workMode) params.set('workMode', next.workMode);
    params.set('page', String(page));
    return params.toString();
  }

  async function fetchCandidates(next: FilterState, page: number) {
    setApplied(next);
    setIsLoading(true);
    setDrawerOpen(false);
    try {
      const data = await apiRequest<CandidateListResultDto>(`/api/candidates?${buildQuery(next, page)}`);
      setResult(data);
    } catch (error) {
      toast.error(
        'Không tải được danh sách ứng viên',
        error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.',
      );
    } finally {
      setIsLoading(false);
    }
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
    void fetchCandidates(
      {
        keyword: '',
        universityId: '',
        majorId: '',
        studyYear: '',
        skillIds: [],
        hasExperience: false,
        workMode: '',
      },
      1,
    );
  }

  const activeChips: { key: string; label: string; onRemove: () => void }[] = [];
  if (applied.keyword) {
    activeChips.push({
      key: 'keyword',
      label: `Từ khóa: ${applied.keyword}`,
      onRemove: () => fetchCandidates({ ...applied, keyword: '' }, 1),
    });
  }
  if (applied.universityId) {
    const name =
      universities.find((item) => String(item.id) === applied.universityId)?.name ?? 'Trường học';
    activeChips.push({
      key: 'university',
      label: name,
      onRemove: () => fetchCandidates({ ...applied, universityId: '' }, 1),
    });
  }
  if (applied.majorId) {
    const name = majors.find((item) => String(item.id) === applied.majorId)?.name ?? 'Ngành học';
    activeChips.push({
      key: 'major',
      label: name,
      onRemove: () => fetchCandidates({ ...applied, majorId: '' }, 1),
    });
  }
  if (applied.studyYear) {
    activeChips.push({
      key: 'studyYear',
      label: `Năm ${applied.studyYear}`,
      onRemove: () => fetchCandidates({ ...applied, studyYear: '' }, 1),
    });
  }
  applied.skillIds.forEach((id) => {
    const name = skills.find((skill) => skill.id === id)?.name ?? `Kỹ năng #${id}`;
    activeChips.push({
      key: `skill-${id}`,
      label: name,
      onRemove: () => fetchCandidates({ ...applied, skillIds: applied.skillIds.filter((item) => item !== id) }, 1),
    });
  });
  if (applied.hasExperience) {
    activeChips.push({
      key: 'hasExperience',
      label: 'Đã có kinh nghiệm',
      onRemove: () => fetchCandidates({ ...applied, hasExperience: false }, 1),
    });
  }
  if (applied.workMode) {
    activeChips.push({
      key: 'workMode',
      label: JOB_WORK_MODE_LABELS[applied.workMode as WorkMode],
      onRemove: () => fetchCandidates({ ...applied, workMode: '' }, 1),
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
        label="Trường học"
        options={withAll('Tất cả trường học', universityOptions)}
        value={filters.universityId}
        onChange={(event) => updateFilter('universityId', event.target.value)}
      />
      <Select
        label="Ngành học"
        options={withAll('Tất cả ngành học', majorOptions)}
        value={filters.majorId}
        onChange={(event) => updateFilter('majorId', event.target.value)}
      />
      <Select
        label="Năm học hiện tại"
        options={withAll('Tất cả năm học', STUDY_YEAR_OPTIONS)}
        value={filters.studyYear}
        onChange={(event) => updateFilter('studyYear', event.target.value)}
      />
      <Select
        label="Hình thức làm việc mong muốn"
        options={withAll('Tất cả hình thức', WORK_MODE_OPTIONS)}
        value={filters.workMode}
        onChange={(event) => updateFilter('workMode', event.target.value)}
      />
      <Checkbox
        label="Chỉ sinh viên đã có kinh nghiệm"
        checked={filters.hasExperience}
        onChange={(event) => updateFilter('hasExperience', event.target.checked)}
      />
      <div className="flex items-center gap-2 pt-1">
        <Button className="flex-1" onClick={() => fetchCandidates(filters, 1)}>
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
        <h1 className="text-h2 font-bold text-text-primary">Ứng viên</h1>
        <p className="text-body text-text-secondary">
          Tìm kiếm sinh viên theo trường học, ngành học, kỹ năng và mong muốn làm việc.
        </p>
      </div>

      <SearchInput
        placeholder="Tìm theo tên, tiêu đề hồ sơ hoặc vị trí mong muốn..."
        aria-label="Tìm kiếm ứng viên"
        value={filters.keyword}
        onValueChange={(value) => updateFilter('keyword', value)}
        onSearch={(value) => fetchCandidates({ ...filters, keyword: value }, 1)}
      />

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
            {isLoading ? 'Đang tải danh sách...' : `Tìm thấy ${result.total} ứng viên`}
          </p>

          {isLoading ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <Card key={index} className="flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="flex flex-1 flex-col gap-2">
                      <Skeleton className="h-5 w-2/3" />
                      <Skeleton className="h-4 w-1/2" />
                    </div>
                  </div>
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-8 w-full" />
                </Card>
              ))}
            </div>
          ) : result.items.length === 0 ? (
            <Card padding="none">
              <EmptyState
                icon={<SearchX className="h-6 w-6" aria-hidden="true" />}
                title="Không tìm thấy ứng viên phù hợp"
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
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {result.items.map((candidate, index) => (
                <CandidateCard key={candidate.userId} candidate={candidate} index={index} />
              ))}
            </div>
          )}

          <div className={cn('flex items-center justify-between gap-3', result.totalPages <= 1 && 'justify-center')}>
            <Pagination
              page={result.page}
              totalPages={result.totalPages}
              onChange={(page) => fetchCandidates(applied, page)}
            />
          </div>
        </div>
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Bộ lọc ứng viên"
        side="left"
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={resetFilters}>
              Xóa bộ lọc
            </Button>
            <Button onClick={() => fetchCandidates(filters, 1)}>Áp dụng</Button>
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
