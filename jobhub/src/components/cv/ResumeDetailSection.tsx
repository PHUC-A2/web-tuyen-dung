'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Download, Pencil, Star, Trash2 } from 'lucide-react';
import { Badge, Button, Card, StatusBadge, useToast } from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { ResumePreview } from './ResumePreview';
import { ResumeAnalysisPanel } from './ResumeAnalysisPanel';
import { RESUME_SOURCE_LABELS, RESUME_STATUS_LABELS, formatResumeDate } from './cvLabels';
import type { ResumeDto } from '@/types/resume';

/** Chi tiết một CV (T06.1–T06.3): xem trước, xuất PDF, đặt mặc định, xử lý dữ liệu trích xuất. */
export function ResumeDetailSection({ initial }: { initial: ResumeDto }) {
  const router = useRouter();
  const toast = useToast();
  const [resume, setResume] = useState(initial);
  const [isExporting, setIsExporting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDefaulting, setIsDefaulting] = useState(false);

  const isBuilt = resume.sourceType === 'BUILT';

  async function handleExport() {
    setIsExporting(true);
    try {
      const updated = await apiRequest<ResumeDto>(`/api/resumes/${resume.id}/export`, { method: 'POST' });
      setResume(updated);
      toast.success('Đã xuất PDF', 'Tệp PDF đã sẵn sàng để tải xuống.');
      if (updated.generatedFileUrl) {
        window.open(updated.generatedFileUrl, '_blank', 'noopener');
      }
    } catch (error) {
      toast.error('Không xuất được PDF', error instanceof ApiRequestError ? error.message : 'Vui lòng thử lại.');
    } finally {
      setIsExporting(false);
    }
  }

  async function handleSetDefault() {
    setIsDefaulting(true);
    try {
      const updated = await apiRequest<ResumeDto>(`/api/resumes/${resume.id}`, {
        method: 'PUT',
        body: { title: resume.title, content: resume.content, isDefault: true },
      });
      setResume(updated);
      toast.success('Đã đặt CV mặc định', `${resume.title} sẽ được dùng khi ứng tuyển.`);
    } catch (error) {
      toast.error('Không đặt được CV mặc định', error instanceof ApiRequestError ? error.message : 'Vui lòng thử lại.');
    } finally {
      setIsDefaulting(false);
    }
  }

  async function handleDelete() {
    setIsDeleting(true);
    try {
      await apiRequest(`/api/resumes/${resume.id}`, { method: 'DELETE' });
      toast.success('Đã xóa CV', `${resume.title} đã được xóa.`);
      router.push('/cv');
    } catch (error) {
      toast.error('Không xóa được CV', error instanceof ApiRequestError ? error.message : 'Vui lòng thử lại.');
      setIsDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Button
            variant="link"
            size="sm"
            className="self-start"
            leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            onClick={() => router.push('/cv')}
          >
            Danh sách CV
          </Button>
          <h1 className="text-h2 font-bold text-text-primary">{resume.title}</h1>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">{RESUME_SOURCE_LABELS[resume.sourceType]}</Badge>
            <StatusBadge status={resume.status} label={RESUME_STATUS_LABELS[resume.status]} />
            {resume.isDefault ? (
              <Badge variant="warning" icon={<Star className="h-3 w-3" aria-hidden="true" />}>
                Mặc định
              </Badge>
            ) : null}
            <span className="text-caption text-text-tertiary">Cập nhật: {formatResumeDate(resume.updatedAt)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isBuilt ? (
            <Button
              variant="outline"
              leftIcon={<Pencil className="h-4 w-4" aria-hidden="true" />}
              onClick={() => router.push(`/cv/builder?id=${resume.id}`)}
            >
              Chỉnh sửa
            </Button>
          ) : null}
          {resume.originalFileUrl ? (
            <Button
              variant="outline"
              leftIcon={<Download className="h-4 w-4" aria-hidden="true" />}
              onClick={() => window.open(resume.originalFileUrl ?? '#', '_blank', 'noopener')}
            >
              Tệp gốc
            </Button>
          ) : null}
          {resume.content ? (
            <Button
              leftIcon={<Download className="h-4 w-4" aria-hidden="true" />}
              isLoading={isExporting}
              onClick={handleExport}
            >
              Xuất PDF
            </Button>
          ) : null}
          {!resume.isDefault ? (
            <Button variant="secondary" isLoading={isDefaulting} onClick={handleSetDefault}>
              Đặt mặc định
            </Button>
          ) : null}
          <Button
            variant="ghost"
            iconOnly
            aria-label={`Xóa CV ${resume.title}`}
            isLoading={isDeleting}
            onClick={handleDelete}
          >
            <Trash2 className="h-4 w-4 text-error" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {resume.content ? (
        <Card padding="none" className="bg-background p-4 sm:p-6">
          <ResumePreview content={resume.content} />
        </Card>
      ) : null}

      {resume.sourceType === 'UPLOADED' ? <ResumeAnalysisPanel resumeId={resume.id} /> : null}
    </div>
  );
}
