'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, CircleAlert, Plus, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Checkbox, Input, Skeleton, Spinner, StatusBadge, Textarea, useToast } from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import { ANALYSIS_STATUS_LABELS } from './cvLabels';
import type {
  ExtractedEducation,
  ExtractedExperience,
  ExtractedProject,
  ResumeAnalysisDto,
  ResumeConfirmResultDto,
  ResumeExtractedData,
} from '@/types/resume';
import type { ResumeAnalysisStatus } from '@/types/enums';

const STEPS: { key: ResumeAnalysisStatus; label: string }[] = [
  { key: 'PENDING', label: 'Chờ xử lý' },
  { key: 'PROCESSING', label: 'Đang phân tích' },
  { key: 'COMPLETED', label: 'Đã phân tích' },
  { key: 'CONFIRMED', label: 'Đã xác nhận' },
];

/** Khối xem & xác nhận dữ liệu trích xuất từ CV (T06.3 / UC06.2–UC06.3, BR06). */
export function ResumeAnalysisPanel({ resumeId }: { resumeId: number }) {
  const toast = useToast();
  const [analysis, setAnalysis] = useState<ResumeAnalysisDto | null>(null);
  const [draft, setDraft] = useState<ResumeExtractedData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasAnalysis, setHasAnalysis] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [result, setResult] = useState<ResumeConfirmResultDto['applied'] | null>(null);
  const [skipped, setSkipped] = useState<string[]>([]);

  const applyAnalysis = useCallback((next: ResumeAnalysisDto) => {
    setAnalysis(next);
    setDraft(next.status === 'COMPLETED' ? next.extractedData : next.confirmedData ?? next.extractedData);
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest<ResumeAnalysisDto>(`/api/resumes/${resumeId}/analysis`)
      .then((data) => {
        if (!active) return;
        setHasAnalysis(true);
        applyAnalysis(data);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiRequestError && error.status === 404) {
          setHasAnalysis(false);
          setAnalysis(null);
        } else {
          toast.error(
            'Không tải được kết quả phân tích',
            error instanceof ApiRequestError ? error.message : 'Vui lòng thử lại.',
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyAnalysis, resumeId, toast]);

  async function runAnalyze() {
    setIsAnalyzing(true);
    try {
      const data = await apiRequest<ResumeAnalysisDto>(`/api/resumes/${resumeId}/analyze`, { method: 'POST' });
      applyAnalysis(data);
      setResult(null);
      setSkipped([]);
      if (data.status === 'FAILED') {
        toast.warning('Không trích xuất được dữ liệu', data.errorMessage ?? 'Vui lòng thử lại với tệp khác.');
      } else {
        toast.success('Đã phân tích CV', 'Vui lòng kiểm tra và xác nhận dữ liệu trích xuất.');
      }
    } catch (error) {
      toast.error('Không phân tích được CV', error instanceof ApiRequestError ? error.message : 'Vui lòng thử lại.');
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleConfirm() {
    if (!draft) return;
    setIsConfirming(true);
    try {
      const data = await apiRequest<ResumeConfirmResultDto>(`/api/resumes/${resumeId}/confirm`, {
        method: 'POST',
        body: { confirmedData: draft },
      });
      setAnalysis(data.analysis);
      setResult(data.applied);
      setSkipped(data.skipped);
      toast.success('Đã cập nhật hồ sơ', 'Dữ liệu trích xuất đã được ghi vào hồ sơ của bạn.');
    } catch (error) {
      toast.error('Không xác nhận được', error instanceof ApiRequestError ? error.message : 'Vui lòng thử lại.');
    } finally {
      setIsConfirming(false);
    }
  }

  if (isLoading) {
    return (
      <Card className="flex flex-col gap-4">
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </Card>
    );
  }

  const status: ResumeAnalysisStatus = analysis?.status ?? 'PENDING';

  return (
    <Card className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-h4 font-semibold text-text-primary">Dữ liệu trích xuất từ CV</h2>
          <p className="text-body-sm text-text-secondary">
            Kiểm tra, chỉnh sửa và xác nhận để cập nhật vào hồ sơ. Hồ sơ chỉ thay đổi sau khi bạn xác nhận.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {analysis ? <StatusBadge status={status} label={ANALYSIS_STATUS_LABELS[status]} /> : null}
          <Button
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
            isLoading={isAnalyzing}
            onClick={runAnalyze}
          >
            {hasAnalysis ? 'Phân tích lại' : 'Phân tích CV'}
          </Button>
        </div>
      </div>

      {analysis ? <AnalysisProgress status={status} /> : null}

      {!hasAnalysis ? (
        <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-border bg-surface-secondary px-6 py-8 text-center">
          <Sparkles className="h-6 w-6 text-text-muted" aria-hidden="true" />
          <p className="text-body text-text-secondary">
            CV này chưa có kết quả phân tích. Nhấn “Phân tích CV” để trích xuất dữ liệu.
          </p>
        </div>
      ) : status === 'FAILED' ? (
        <div className="flex items-start gap-3 rounded-md border border-error/30 bg-error-bg p-4">
          <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-error" aria-hidden="true" />
          <div className="flex flex-col gap-1">
            <p className="text-body-sm font-semibold text-error">Không trích xuất được dữ liệu</p>
            <p className="text-body-sm text-text-secondary">
              {analysis?.errorMessage ?? 'Tệp có thể là bản scan/ảnh. Vui lòng tải lên PDF/DOCX có lớp văn bản.'}
            </p>
          </div>
        </div>
      ) : status === 'PENDING' || status === 'PROCESSING' ? (
        <div className="flex items-center gap-3 rounded-md border border-border bg-surface-secondary p-4">
          <Spinner size="sm" />
          <p className="text-body-sm text-text-secondary">Hệ thống đang phân tích CV, vui lòng chờ trong giây lát…</p>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {status === 'CONFIRMED' ? (
            <motion.div
              key="confirmed"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DURATION.page, ease: EASE_OUT }}
              className="flex flex-col gap-4"
            >
              <div className="flex items-start gap-3 rounded-md border border-success/30 bg-success-bg p-4">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
                <p className="text-body-sm text-text-secondary">
                  Dữ liệu trích xuất đã được xác nhận và cập nhật vào hồ sơ của bạn.
                </p>
              </div>
              {result ? <AppliedSummary applied={result} /> : null}
              {skipped.length > 0 ? <SkippedList items={skipped} /> : null}
            </motion.div>
          ) : (
            <motion.div
              key="editable"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DURATION.page, ease: EASE_OUT }}
              className="flex flex-col gap-6"
            >
              {analysis?.confidenceData ? (
                <div className="flex flex-wrap items-center gap-2 text-caption text-text-tertiary">
                  <span>Độ tin cậy:</span>
                  {Object.entries(analysis.confidenceData).map(([key, value]) => (
                    <Badge key={key} variant="neutral">
                      {key}: {Math.round(value * 100)}%
                    </Badge>
                  ))}
                </div>
              ) : null}

              {draft ? <ExtractedEditor data={draft} onChange={setDraft} /> : null}

              <div className="flex flex-wrap items-center gap-3">
                <Button isLoading={isConfirming} onClick={handleConfirm}>
                  Xác nhận &amp; cập nhật hồ sơ
                </Button>
                <span className="text-body-sm text-text-tertiary">
                  Bỏ trống hoặc xóa mục không dùng trước khi xác nhận.
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </Card>
  );
}

function AnalysisProgress({ status }: { status: ResumeAnalysisStatus }) {
  const activeIndex = status === 'FAILED' ? -1 : STEPS.findIndex((step) => step.key === status);

  return (
    <ol className="flex flex-wrap items-center gap-2">
      {STEPS.map((step, index) => {
        const done = activeIndex >= index && activeIndex !== -1;
        const failed = status === 'FAILED' && index === 2;
        return (
          <li key={step.key} className="flex items-center gap-2">
            <span
              className={cnStep(done, failed)}
              aria-hidden="true"
            >
              {index + 1}
            </span>
            <span className={done ? 'text-body-sm font-medium text-primary-700' : 'text-body-sm text-text-tertiary'}>
              {step.label}
            </span>
            {index < STEPS.length - 1 ? <span className="mx-1 h-px w-6 bg-border" aria-hidden="true" /> : null}
          </li>
        );
      })}
    </ol>
  );
}

function cnStep(done: boolean, failed: boolean): string {
  const base = 'inline-flex h-6 w-6 items-center justify-center rounded-full text-caption font-semibold';
  if (failed) return `${base} bg-error-bg text-error`;
  return done ? `${base} bg-primary-600 text-text-inverse` : `${base} bg-surface-secondary text-text-tertiary`;
}

function AppliedSummary({ applied }: { applied: ResumeConfirmResultDto['applied'] }) {
  const items = [
    { label: 'Học vấn', value: applied.education },
    { label: 'Kỹ năng', value: applied.skill },
    { label: 'Kinh nghiệm', value: applied.experience },
    { label: 'Dự án', value: applied.project },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-md border border-border bg-surface-secondary px-4 py-3">
          <p className="text-caption text-text-tertiary">{item.label}</p>
          <p className="text-h4 font-bold text-text-primary">{item.value}</p>
        </div>
      ))}
    </div>
  );
}

function SkippedList({ items }: { items: string[] }) {
  return (
    <div className="flex flex-col gap-2 rounded-md border border-warning/30 bg-warning-bg p-4">
      <p className="text-body-sm font-semibold text-warning">Mục bị bỏ qua ({items.length})</p>
      <ul className="flex flex-col gap-1 text-body-sm text-text-secondary">
        {items.map((item, index) => (
          <li key={index}>• {item}</li>
        ))}
      </ul>
    </div>
  );
}

function ExtractedEditor({
  data,
  onChange,
}: {
  data: ResumeExtractedData;
  onChange: (next: ResumeExtractedData) => void;
}) {
  function patch<K extends keyof ResumeExtractedData>(key: K, value: ResumeExtractedData[K]) {
    onChange({ ...data, [key]: value });
  }

  function updateEducation(index: number, p: Partial<ExtractedEducation>) {
    patch('educations', data.educations.map((item, i) => (i === index ? { ...item, ...p } : item)));
  }

  function updateExperience(index: number, p: Partial<ExtractedExperience>) {
    patch('experiences', data.experiences.map((item, i) => (i === index ? { ...item, ...p } : item)));
  }

  function updateProject(index: number, p: Partial<ExtractedProject>) {
    patch('projects', data.projects.map((item, i) => (i === index ? { ...item, ...p } : item)));
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input label="Họ và tên" value={data.fullName ?? ''} onChange={(e) => patch('fullName', e.target.value || null)} />
        <Input label="Email" value={data.email ?? ''} onChange={(e) => patch('email', e.target.value || null)} />
        <Input label="Số điện thoại" value={data.phone ?? ''} onChange={(e) => patch('phone', e.target.value || null)} />
        <Textarea
          label="Giới thiệu"
          containerClassName="sm:col-span-2"
          value={data.summary ?? ''}
          onChange={(e) => patch('summary', e.target.value || null)}
        />
      </div>

      <SubSection title={`Học vấn (${data.educations.length})`}>
        {data.educations.map((item, index) => (
          <Row key={`edu-${index}`} label={`Học vấn ${index + 1}`} onRemove={() => patch('educations', data.educations.filter((_, i) => i !== index))}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input label="Trường" value={item.school} onChange={(e) => updateEducation(index, { school: e.target.value })} />
              <Input label="Ngành" value={item.major} onChange={(e) => updateEducation(index, { major: e.target.value })} />
              <Input label="Bằng cấp" value={item.degree ?? ''} onChange={(e) => updateEducation(index, { degree: e.target.value || null })} />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Năm bắt đầu"
                  type="number"
                  value={item.startYear ?? ''}
                  onChange={(e) => updateEducation(index, { startYear: e.target.value ? Number(e.target.value) : null })}
                />
                <Input
                  label="Năm kết thúc"
                  type="number"
                  disabled={item.isCurrent}
                  value={item.endYear ?? ''}
                  onChange={(e) => updateEducation(index, { endYear: e.target.value ? Number(e.target.value) : null })}
                />
              </div>
            </div>
            <Checkbox
              label="Đang theo học"
              checked={item.isCurrent}
              onChange={(e) => updateEducation(index, { isCurrent: e.target.checked, endYear: e.target.checked ? null : item.endYear })}
            />
          </Row>
        ))}
      </SubSection>

      <SubSection
        title={`Kỹ năng (${data.skills.length})`}
        onAdd={() => patch('skills', [...data.skills, { name: '' }])}
      >
        <div className="flex flex-col gap-3">
          {data.skills.map((item, index) => (
            <div key={`skill-${index}`} className="flex items-end gap-2">
              <Input
                label={`Kỹ năng ${index + 1}`}
                containerClassName="flex-1"
                value={item.name}
                onChange={(e) => patch('skills', data.skills.map((s, i) => (i === index ? { name: e.target.value } : s)))}
              />
              <Button
                variant="ghost"
                size="sm"
                iconOnly
                aria-label={`Xóa kỹ năng ${index + 1}`}
                onClick={() => patch('skills', data.skills.filter((_, i) => i !== index))}
              >
                <Trash2 className="h-4 w-4 text-error" aria-hidden="true" />
              </Button>
            </div>
          ))}
        </div>
      </SubSection>

      <SubSection title={`Kinh nghiệm (${data.experiences.length})`}>
        {data.experiences.map((item, index) => (
          <Row key={`exp-${index}`} label={`Kinh nghiệm ${index + 1}`} onRemove={() => patch('experiences', data.experiences.filter((_, i) => i !== index))}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input label="Công ty" value={item.companyName} onChange={(e) => updateExperience(index, { companyName: e.target.value })} />
              <Input label="Vị trí" value={item.position} onChange={(e) => updateExperience(index, { position: e.target.value })} />
              <Input label="Ngày bắt đầu" type="date" value={item.startDate ?? ''} onChange={(e) => updateExperience(index, { startDate: e.target.value || null })} />
              <Input
                label="Ngày kết thúc"
                type="date"
                disabled={item.isCurrent}
                value={item.endDate ?? ''}
                onChange={(e) => updateExperience(index, { endDate: e.target.value || null })}
              />
            </div>
            <Textarea label="Mô tả" rows={2} value={item.description ?? ''} onChange={(e) => updateExperience(index, { description: e.target.value || null })} />
            <Checkbox
              label="Đang làm việc tại đây"
              checked={item.isCurrent}
              onChange={(e) => updateExperience(index, { isCurrent: e.target.checked, endDate: e.target.checked ? null : item.endDate })}
            />
          </Row>
        ))}
      </SubSection>

      <SubSection title={`Dự án (${data.projects.length})`}>
        {data.projects.map((item, index) => (
          <Row key={`proj-${index}`} label={`Dự án ${index + 1}`} onRemove={() => patch('projects', data.projects.filter((_, i) => i !== index))}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input label="Tên dự án" value={item.name} onChange={(e) => updateProject(index, { name: e.target.value })} />
              <Input label="Vai trò" value={item.role ?? ''} onChange={(e) => updateProject(index, { role: e.target.value || null })} />
            </div>
            <Textarea label="Mô tả" rows={2} value={item.description ?? ''} onChange={(e) => updateProject(index, { description: e.target.value || null })} />
          </Row>
        ))}
      </SubSection>
    </div>
  );
}

function SubSection({ title, onAdd, children }: { title: string; onAdd?: () => void; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-body-lg font-semibold text-text-primary">{title}</h3>
        {onAdd ? (
          <Button variant="ghost" size="sm" onClick={onAdd} leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>
            Thêm
          </Button>
        ) : null}
      </div>
      <div className="flex flex-col gap-3">{children}</div>
    </div>
  );
}

function Row({ label, onRemove, children }: { label: string; onRemove: () => void; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4">
      <div className="flex items-center justify-between">
        <span className="text-body-sm font-medium text-text-secondary">{label}</span>
        <Button variant="ghost" size="xs" iconOnly aria-label={`Xóa ${label}`} onClick={onRemove}>
          <Trash2 className="h-4 w-4 text-error" aria-hidden="true" />
        </Button>
      </div>
      {children}
    </div>
  );
}
