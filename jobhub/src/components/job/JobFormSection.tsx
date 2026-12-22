'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Save, Trash2 } from 'lucide-react';
import {
  Button,
  Card,
  Checkbox,
  Input,
  Select,
  StatusBadge,
  Textarea,
  useToast,
} from '@/components/ui';
import { ApiRequestError, apiRequest, type ApiFieldErrors } from '@/lib/api-client';
import { slugify } from '@/lib/validation';
import {
  JOB_EMPLOYMENT_TYPE_LABELS,
  JOB_LEVEL_LABELS,
  JOB_MAJOR_RELEVANCE_LABELS,
  JOB_SKILL_REQUIREMENT_LABELS,
  JOB_STATUS_LABELS,
  JOB_WORK_MODE_LABELS,
  PROVINCES,
} from './jobLabels';
import type { CatalogOptionDto } from '@/types/profile';
import type { JobDto } from '@/types/job';
import type {
  JobEmploymentType,
  JobLevel,
  JobMajorRelevance,
  JobSkillRequirement,
  Proficiency,
  WorkMode,
} from '@/types/enums';

interface SkillEntry {
  skillId: number;
  requirementType: JobSkillRequirement;
  minProficiency: Proficiency | null;
}

interface MajorEntry {
  majorId: number;
  relevance: JobMajorRelevance;
}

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
const SKILL_REQUIREMENT_OPTIONS = (Object.keys(JOB_SKILL_REQUIREMENT_LABELS) as JobSkillRequirement[]).map(
  (value) => ({ value, label: JOB_SKILL_REQUIREMENT_LABELS[value] }),
);
const MAJOR_RELEVANCE_OPTIONS = (Object.keys(JOB_MAJOR_RELEVANCE_LABELS) as JobMajorRelevance[]).map((value) => ({
  value,
  label: JOB_MAJOR_RELEVANCE_LABELS[value],
}));
const PROFICIENCY_OPTIONS: { value: Proficiency | ''; label: string }[] = [
  { value: '', label: 'Không yêu cầu' },
  { value: 'BEGINNER', label: 'Mới bắt đầu' },
  { value: 'INTERMEDIATE', label: 'Trung bình' },
  { value: 'ADVANCED', label: 'Thành thạo' },
  { value: 'EXPERT', label: 'Chuyên gia' },
];

/**
 * Biểu mẫu tạo/chỉnh sửa tin tuyển dụng (T08.1 / UC08): gán kỹ năng (`job_skills`)
 * và ngành học phù hợp (`job_majors`), cảnh báo khi rời trang lúc chưa lưu.
 */
export function JobFormSection({
  initial,
  industries,
  skills,
  majors,
}: {
  initial: JobDto | null;
  industries: CatalogOptionDto[];
  skills: CatalogOptionDto[];
  majors: CatalogOptionDto[];
}) {
  const router = useRouter();
  const toast = useToast();
  const savedRef = useRef(false);

  const [title, setTitle] = useState(initial?.title ?? '');
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [description, setDescription] = useState(initial?.description ?? '');
  const [requirements, setRequirements] = useState(initial?.requirements ?? '');
  const [benefits, setBenefits] = useState(initial?.benefits ?? '');
  const [industryId, setIndustryId] = useState(initial ? String(initial.industryId) : '');
  const [employmentType, setEmploymentType] = useState<JobEmploymentType>(initial?.employmentType ?? 'INTERNSHIP');
  const [workMode, setWorkMode] = useState<WorkMode>(initial?.workMode ?? 'ONSITE');
  const [jobLevel, setJobLevel] = useState<JobLevel>(initial?.jobLevel ?? 'INTERN');
  const [salaryMin, setSalaryMin] = useState(initial?.salaryMin != null ? String(initial.salaryMin) : '');
  const [salaryMax, setSalaryMax] = useState(initial?.salaryMax != null ? String(initial.salaryMax) : '');
  const [salaryCurrency, setSalaryCurrency] = useState(initial?.salaryCurrency ?? 'VND');
  const [isSalaryNegotiable, setIsSalaryNegotiable] = useState(initial?.isSalaryNegotiable ?? false);
  const [quantity, setQuantity] = useState(String(initial?.quantity ?? 1));
  const [location, setLocation] = useState(initial?.location ?? '');
  const [province, setProvince] = useState(initial?.province ?? '');
  const [deadline, setDeadline] = useState(initial?.deadline ?? '');
  const [skillEntries, setSkillEntries] = useState<SkillEntry[]>(initial?.skills.map((skill) => ({
    skillId: skill.skillId,
    requirementType: skill.requirementType,
    minProficiency: skill.minProficiency,
  })) ?? []);
  const [majorEntries, setMajorEntries] = useState<MajorEntry[]>(initial?.majors.map((major) => ({
    majorId: major.majorId,
    relevance: major.relevance,
  })) ?? []);

  const [fieldErrors, setFieldErrors] = useState<ApiFieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  // Cảnh báo khi người dùng rời/đóng trang còn dữ liệu chưa lưu (checklist T08).
  useEffect(() => {
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (!isDirty || savedRef.current) return;
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const industryOptions = useMemo(
    () => industries.map((industry) => ({ value: String(industry.id), label: industry.name })),
    [industries],
  );
  const provinceOptions = useMemo(() => PROVINCES.map((name) => ({ value: name, label: name })), []);
  const skillOptions = useMemo(
    () =>
      skills
        .filter((skill) => !skillEntries.some((entry) => entry.skillId === skill.id))
        .map((skill) => ({ value: String(skill.id), label: skill.name })),
    [skills, skillEntries],
  );
  const majorOptions = useMemo(
    () =>
      majors
        .filter((major) => !majorEntries.some((entry) => entry.majorId === major.id))
        .map((major) => ({ value: String(major.id), label: major.name })),
    [majors, majorEntries],
  );

  function markDirty() {
    setIsDirty(true);
  }

  function skillName(skillId: number): string {
    return skills.find((skill) => skill.id === skillId)?.name ?? `Kỹ năng #${skillId}`;
  }

  function majorName(majorId: number): string {
    return majors.find((major) => major.id === majorId)?.name ?? `Ngành #${majorId}`;
  }

  function addSkill(value: string) {
    if (!value) return;
    const skillId = Number(value);
    if (!Number.isInteger(skillId)) return;
    setSkillEntries((prev) => [...prev, { skillId, requirementType: 'REQUIRED', minProficiency: null }]);
    markDirty();
  }

  function addMajor(value: string) {
    if (!value) return;
    const majorId = Number(value);
    if (!Number.isInteger(majorId)) return;
    setMajorEntries((prev) => [...prev, { majorId, relevance: 'RELATED' }]);
    markDirty();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    setFieldErrors({});

    const body = {
      title,
      slug,
      description,
      requirements,
      benefits,
      industryId: industryId ? Number(industryId) : 0,
      employmentType,
      jobLevel,
      workMode,
      salaryMin: salaryMin === '' ? null : Number(salaryMin),
      salaryMax: salaryMax === '' ? null : Number(salaryMax),
      salaryCurrency,
      isSalaryNegotiable,
      quantity: quantity === '' ? 1 : Number(quantity),
      location,
      province,
      deadline,
      skills: skillEntries,
      majors: majorEntries,
    };

    try {
      const saved = await apiRequest<JobDto>(initial ? `/api/jobs/${initial.id}` : '/api/jobs', {
        method: initial ? 'PUT' : 'POST',
        body,
      });
      savedRef.current = true;
      setIsDirty(false);
      toast.success(
        initial ? 'Đã lưu tin tuyển dụng' : 'Đã tạo tin tuyển dụng',
        initial
          ? 'Thay đổi của bạn đã được cập nhật.'
          : `${saved.title} đã được lưu ở trạng thái bản nháp. Hãy gửi duyệt để hiển thị với ứng viên.`,
      );
      router.push('/company/jobs');
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setFieldErrors(error.fields ?? {});
        toast.error('Không lưu được tin tuyển dụng', error.message);
      } else {
        toast.error('Không lưu được tin tuyển dụng', 'Đã xảy ra lỗi. Vui lòng thử lại.');
      }
    } finally {
      setIsSaving(false);
    }
  }

  function handleCancel() {
    if (isDirty && !window.confirm('Bạn có thay đổi chưa lưu. Bạn chắc chắn muốn rời trang?')) return;
    savedRef.current = true;
    router.push('/company/jobs');
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-h3 font-semibold text-text-primary">
            {initial ? 'Chỉnh sửa tin tuyển dụng' : 'Tạo tin tuyển dụng mới'}
          </h2>
          <p className="text-body-sm text-text-secondary">
            Điền đầy đủ thông tin để ứng viên hiểu rõ về vị trí đang tuyển dụng.
          </p>
        </div>
        {initial ? <StatusBadge status={initial.status} label={JOB_STATUS_LABELS[initial.status]} /> : null}
      </div>

      {initial?.status === 'REJECTED' && initial.rejectionReason ? (
        <Card className="flex items-start gap-3 border-error/30 bg-error-bg">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-error" aria-hidden="true" />
          <div className="flex flex-col gap-1">
            <p className="text-body font-semibold text-error">Tin tuyển dụng bị từ chối</p>
            <p className="text-body-sm text-text-secondary">{initial.rejectionReason}</p>
          </div>
        </Card>
      ) : null}

      <Card className="flex flex-col gap-4">
        <h3 className="text-h4 font-semibold text-text-primary">Thông tin cơ bản</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Tiêu đề tin tuyển dụng"
            required
            containerClassName="sm:col-span-2"
            value={title}
            error={fieldErrors.title}
            onChange={(event) => {
              setTitle(event.target.value);
              if (!slugTouched) setSlug(slugify(event.target.value));
              markDirty();
            }}
          />
          <Input
            label="Định danh (slug)"
            hint="Dùng cho đường dẫn công khai, chỉ gồm chữ thường, số và dấu gạch nối."
            value={slug}
            error={fieldErrors.slug}
            onChange={(event) => {
              setSlug(event.target.value);
              setSlugTouched(true);
              markDirty();
            }}
          />
          <Select
            label="Lĩnh vực hoạt động"
            required
            placeholder="Chọn lĩnh vực"
            value={industryId}
            error={fieldErrors.industryId}
            options={industryOptions}
            onChange={(event) => {
              setIndustryId(event.target.value);
              markDirty();
            }}
          />
        </div>
        <Textarea
          label="Mô tả công việc"
          required
          rows={6}
          value={description}
          error={fieldErrors.description}
          onChange={(event) => {
            setDescription(event.target.value);
            markDirty();
          }}
        />
        <Textarea
          label="Yêu cầu ứng viên"
          rows={5}
          value={requirements}
          error={fieldErrors.requirements}
          onChange={(event) => {
            setRequirements(event.target.value);
            markDirty();
          }}
        />
        <Textarea
          label="Quyền lợi"
          rows={5}
          value={benefits}
          error={fieldErrors.benefits}
          onChange={(event) => {
            setBenefits(event.target.value);
            markDirty();
          }}
        />
      </Card>

      <Card className="flex flex-col gap-4">
        <h3 className="text-h4 font-semibold text-text-primary">Hình thức & cấp bậc</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Select
            label="Hình thức làm việc"
            options={EMPLOYMENT_TYPE_OPTIONS}
            value={employmentType}
            error={fieldErrors.employmentType}
            onChange={(event) => {
              setEmploymentType(event.target.value as JobEmploymentType);
              markDirty();
            }}
          />
          <Select
            label="Cấp bậc"
            options={JOB_LEVEL_OPTIONS}
            value={jobLevel}
            error={fieldErrors.jobLevel}
            onChange={(event) => {
              setJobLevel(event.target.value as JobLevel);
              markDirty();
            }}
          />
          <Select
            label="Hình thức làm việc (địa điểm)"
            options={WORK_MODE_OPTIONS}
            value={workMode}
            error={fieldErrors.workMode}
            onChange={(event) => {
              setWorkMode(event.target.value as WorkMode);
              markDirty();
            }}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Địa điểm làm việc"
            placeholder="Ví dụ: Tòa nhà ABC, Quận 1"
            value={location}
            error={fieldErrors.location}
            onChange={(event) => {
              setLocation(event.target.value);
              markDirty();
            }}
          />
          <Select
            label="Tỉnh/Thành phố"
            placeholder="Chọn tỉnh/thành phố"
            value={province}
            error={fieldErrors.province}
            options={provinceOptions}
            onChange={(event) => {
              setProvince(event.target.value);
              markDirty();
            }}
          />
          <Input
            label="Số lượng tuyển"
            type="number"
            min={1}
            max={9999}
            value={quantity}
            error={fieldErrors.quantity}
            onChange={(event) => {
              setQuantity(event.target.value);
              markDirty();
            }}
          />
          <Input
            label="Hạn ứng tuyển"
            type="date"
            required
            value={deadline}
            error={fieldErrors.deadline}
            onChange={(event) => {
              setDeadline(event.target.value);
              markDirty();
            }}
          />
        </div>
      </Card>

      <Card className="flex flex-col gap-4">
        <h3 className="text-h4 font-semibold text-text-primary">Mức lương</h3>
        <Checkbox
          label="Lương thỏa thuận"
          description="Chọn nếu mức lương sẽ trao đổi khi phỏng vấn."
          checked={isSalaryNegotiable}
          onChange={(event) => {
            setIsSalaryNegotiable(event.target.checked);
            markDirty();
          }}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="Lương tối thiểu"
            type="number"
            min={0}
            disabled={isSalaryNegotiable}
            value={salaryMin}
            error={fieldErrors.salaryMin}
            onChange={(event) => {
              setSalaryMin(event.target.value);
              markDirty();
            }}
          />
          <Input
            label="Lương tối đa"
            type="number"
            min={0}
            disabled={isSalaryNegotiable}
            value={salaryMax}
            error={fieldErrors.salaryMax}
            onChange={(event) => {
              setSalaryMax(event.target.value);
              markDirty();
            }}
          />
          <Input
            label="Đơn vị tiền tệ"
            value={salaryCurrency}
            error={fieldErrors.salaryCurrency}
            onChange={(event) => {
              setSalaryCurrency(event.target.value.toUpperCase());
              markDirty();
            }}
          />
        </div>
      </Card>

      <Card className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h3 className="text-h4 font-semibold text-text-primary">Kỹ năng yêu cầu</h3>
          <p className="text-body-sm text-text-secondary">Chọn kỹ năng và mức độ yêu cầu cho từng kỹ năng.</p>
        </div>
        {fieldErrors.skills ? <p className="text-body-sm text-error">{fieldErrors.skills}</p> : null}
        {skillEntries.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {skillEntries.map((entry) => (
              <li
                key={entry.skillId}
                className="flex flex-col gap-2 rounded-md border border-border p-3 sm:flex-row sm:items-center"
              >
                <span className="flex-1 text-body font-medium text-text-primary">{skillName(entry.skillId)}</span>
                <Select
                  aria-label="Mức yêu cầu"
                  containerClassName="sm:w-40"
                  options={SKILL_REQUIREMENT_OPTIONS}
                  value={entry.requirementType}
                  onChange={(event) => {
                    const value = event.target.value as JobSkillRequirement;
                    setSkillEntries((prev) =>
                      prev.map((item) => (item.skillId === entry.skillId ? { ...item, requirementType: value } : item)),
                    );
                    markDirty();
                  }}
                />
                <Select
                  aria-label="Trình độ tối thiểu"
                  containerClassName="sm:w-44"
                  options={PROFICIENCY_OPTIONS.map((option) => ({ value: option.value, label: option.label }))}
                  value={entry.minProficiency ?? ''}
                  onChange={(event) => {
                    const value = (event.target.value || null) as Proficiency | null;
                    setSkillEntries((prev) =>
                      prev.map((item) => (item.skillId === entry.skillId ? { ...item, minProficiency: value } : item)),
                    );
                    markDirty();
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  iconOnly
                  aria-label={`Xóa kỹ năng ${skillName(entry.skillId)}`}
                  onClick={() => {
                    setSkillEntries((prev) => prev.filter((item) => item.skillId !== entry.skillId));
                    markDirty();
                  }}
                >
                  <Trash2 className="h-4 w-4 text-error" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-body-sm text-text-tertiary">Chưa chọn kỹ năng nào.</p>
        )}
        <Select
          aria-label="Thêm kỹ năng"
          placeholder="+ Thêm kỹ năng"
          options={skillOptions}
          value=""
          onChange={(event) => addSkill(event.target.value)}
        />
      </Card>

      <Card className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h3 className="text-h4 font-semibold text-text-primary">Ngành học phù hợp</h3>
          <p className="text-body-sm text-text-secondary">Gợi ý ngành học phù hợp với vị trí tuyển dụng.</p>
        </div>
        {fieldErrors.majors ? <p className="text-body-sm text-error">{fieldErrors.majors}</p> : null}
        {majorEntries.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {majorEntries.map((entry) => (
              <li
                key={entry.majorId}
                className="flex flex-col gap-2 rounded-md border border-border p-3 sm:flex-row sm:items-center"
              >
                <span className="flex-1 text-body font-medium text-text-primary">{majorName(entry.majorId)}</span>
                <Select
                  aria-label="Mức liên quan"
                  containerClassName="sm:w-44"
                  options={MAJOR_RELEVANCE_OPTIONS}
                  value={entry.relevance}
                  onChange={(event) => {
                    const value = event.target.value as JobMajorRelevance;
                    setMajorEntries((prev) =>
                      prev.map((item) => (item.majorId === entry.majorId ? { ...item, relevance: value } : item)),
                    );
                    markDirty();
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  iconOnly
                  aria-label={`Xóa ngành ${majorName(entry.majorId)}`}
                  onClick={() => {
                    setMajorEntries((prev) => prev.filter((item) => item.majorId !== entry.majorId));
                    markDirty();
                  }}
                >
                  <Trash2 className="h-4 w-4 text-error" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-body-sm text-text-tertiary">Chưa chọn ngành học nào.</p>
        )}
        <Select
          aria-label="Thêm ngành học"
          placeholder="+ Thêm ngành học"
          options={majorOptions}
          value=""
          onChange={(event) => addMajor(event.target.value)}
        />
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" isLoading={isSaving} leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}>
          {initial ? 'Lưu thay đổi' : 'Tạo tin tuyển dụng'}
        </Button>
        <Button type="button" variant="outline" onClick={handleCancel} disabled={isSaving}>
          Hủy
        </Button>
      </div>
    </form>
  );
}
