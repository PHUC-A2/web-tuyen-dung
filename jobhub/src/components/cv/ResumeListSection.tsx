'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { FileText, Plus, Star, Trash2, Upload, Eye } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Modal, StatusBadge, useToast } from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import { ANALYSIS_STATUS_LABELS, RESUME_SOURCE_LABELS, RESUME_STATUS_LABELS, formatResumeDate } from './cvLabels';
import type { ResumeDto, ResumeUploadResultDto } from '@/types/resume';

const ACCEPT = '.pdf,.docx';

/** Danh sách CV của sinh viên (T06.1/T06.2) kèm tải lên và trạng thái phân tích. */
export function ResumeListSection({ initial }: { initial: ResumeDto[] }) {
  const router = useRouter();
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState(initial);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [defaultingId, setDefaultingId] = useState<number | null>(null);

  function openUpload() {
    setSelectedFile(null);
    setUploadOpen(true);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setSelectedFile(event.target.files?.[0] ?? null);
  }

  async function handleUpload() {
    if (!selectedFile) {
      toast.warning('Chưa chọn tệp', 'Vui lòng chọn tệp PDF hoặc DOCX để tải lên.');
      return;
    }

    setIsUploading(true);
    try {
      const form = new FormData();
      form.append('file', selectedFile);
      const result = await apiRequest<ResumeUploadResultDto>('/api/resumes/upload', {
        method: 'POST',
        body: form,
      });
      setItems((prev) => [result.resume, ...prev]);
      setUploadOpen(false);
      toast.success('Đã tải CV lên', 'Hệ thống đã trích xuất dữ liệu, vui lòng kiểm tra và xác nhận.');
      router.push(`/cv/${result.resume.id}`);
    } catch (error) {
      toast.error(
        'Không tải được CV',
        error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.',
      );
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSetDefault(item: ResumeDto) {
    setDefaultingId(item.id);
    try {
      const updated = await apiRequest<ResumeDto>(`/api/resumes/${item.id}`, {
        method: 'PUT',
        body: { title: item.title, content: item.content, isDefault: true },
      });
      setItems((prev) => prev.map((entry) => (entry.id === item.id ? updated : { ...entry, isDefault: false })));
      toast.success('Đã đặt CV mặc định', `${item.title} sẽ được dùng khi ứng tuyển.`);
    } catch (error) {
      toast.error(
        'Không đặt được CV mặc định',
        error instanceof ApiRequestError ? error.message : 'Vui lòng thử lại.',
      );
    } finally {
      setDefaultingId(null);
    }
  }

  async function handleDelete(item: ResumeDto) {
    setDeletingId(item.id);
    try {
      await apiRequest(`/api/resumes/${item.id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((entry) => entry.id !== item.id));
      toast.success('Đã xóa CV', `${item.title} đã được xóa khỏi danh sách.`);
    } catch (error) {
      toast.error('Không xóa được CV', error instanceof ApiRequestError ? error.message : 'Vui lòng thử lại.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-h3 font-semibold text-text-primary">CV của tôi</h2>
          <p className="text-body-sm text-text-secondary">
            Tạo CV từ hồ sơ hoặc tải lên CV có sẵn để hệ thống trích xuất dữ liệu.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={openUpload} leftIcon={<Upload className="h-4 w-4" aria-hidden="true" />}>
            Tải CV lên
          </Button>
          <Button onClick={() => router.push('/cv/builder')} leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>
            Tạo CV mới
          </Button>
        </div>
      </div>

      {items.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={<FileText className="h-6 w-6" aria-hidden="true" />}
            title="Chưa có CV nào"
            description="Tạo CV trực tuyến từ hồ sơ hoặc tải lên CV có sẵn để bắt đầu ứng tuyển."
            action={<Button onClick={() => router.push('/cv/builder')}>Tạo CV mới</Button>}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={false}>
            {items.map((item) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: DURATION.hover, ease: EASE_OUT }}
              >
                <Card variant="interactive" className="flex h-full flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-body-lg font-semibold text-text-primary">{item.title}</h3>
                    {item.isDefault ? (
                      <Badge variant="warning" icon={<Star className="h-3 w-3" aria-hidden="true" />}>
                        Mặc định
                      </Badge>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral">{RESUME_SOURCE_LABELS[item.sourceType]}</Badge>
                    <StatusBadge status={item.status} label={RESUME_STATUS_LABELS[item.status]} />
                    {item.analysisStatus ? (
                      <StatusBadge status={item.analysisStatus} label={ANALYSIS_STATUS_LABELS[item.analysisStatus]} />
                    ) : null}
                  </div>

                  <p className="text-caption text-text-tertiary">Cập nhật: {formatResumeDate(item.updatedAt)}</p>

                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Eye className="h-4 w-4" aria-hidden="true" />}
                      onClick={() => router.push(`/cv/${item.id}`)}
                    >
                      Xem
                    </Button>
                    {!item.isDefault ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        isLoading={defaultingId === item.id}
                        onClick={() => handleSetDefault(item)}
                      >
                        Đặt mặc định
                      </Button>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="sm"
                      iconOnly
                      aria-label={`Xóa CV ${item.title}`}
                      isLoading={deletingId === item.id}
                      onClick={() => handleDelete(item)}
                    >
                      <Trash2 className="h-4 w-4 text-error" aria-hidden="true" />
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Tải CV lên"
        description="Chỉ hỗ trợ tệp PDF hoặc DOCX, tối đa 5MB có lớp văn bản (không hỗ trợ bản scan)."
        footer={
          <>
            <Button variant="outline" onClick={() => setUploadOpen(false)} disabled={isUploading}>
              Hủy
            </Button>
            <Button isLoading={isUploading} onClick={handleUpload}>
              Tải lên & phân tích
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPT}
            onChange={handleFileChange}
            className="block w-full cursor-pointer rounded-md border border-border-strong bg-surface p-2 text-body-sm text-text-secondary file:mr-3 file:rounded-md file:border-0 file:bg-primary-50 file:px-3 file:py-1.5 file:text-body-sm file:font-semibold file:text-primary-700"
          />
          {selectedFile ? (
            <p className="text-body-sm text-text-secondary">
              Đã chọn: <span className="font-medium text-text-primary">{selectedFile.name}</span>
            </p>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
