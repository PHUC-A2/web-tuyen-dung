'use client';

import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { GraduationCap, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  Input,
  Modal,
  Select,
  Textarea,
  useToast,
} from '@/components/ui';
import { ApiRequestError, apiRequest, type ApiFieldErrors } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import type { CatalogOptionDto, EducationDto } from '@/types/profile';

interface EducationFormState {
  universityId: string;
  majorId: string;
  degree: string;
  studyYear: string;
  startYear: string;
  endYear: string;
  isCurrent: boolean;
  description: string;
}

const EMPTY_FORM: EducationFormState = {
  universityId: '',
  majorId: '',
  degree: '',
  studyYear: '',
  startYear: '',
  endYear: '',
  isCurrent: false,
  description: '',
};

function toForm(item: EducationDto): EducationFormState {
  return {
    universityId: String(item.universityId),
    majorId: String(item.majorId),
    degree: item.degree ?? '',
    studyYear: item.studyYear === null ? '' : String(item.studyYear),
    startYear: String(item.startYear),
    endYear: item.endYear === null ? '' : String(item.endYear),
    isCurrent: item.isCurrent,
    description: item.description ?? '',
  };
}

/** Danh sách & biểu mẫu quá trình học vấn (T04.2 / UC03). */
export function EducationSection({
  initial,
  universities,
  majors,
}: {
  initial: EducationDto[];
  universities: CatalogOptionDto[];
  majors: CatalogOptionDto[];
}) {
  const toast = useToast();
  const [items, setItems] = useState(initial);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<EducationFormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<ApiFieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const universityOptions = universities.map((item) => ({ value: String(item.id), label: item.name }));
  const majorOptions = majors.map((item) => ({ value: String(item.id), label: item.name }));

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setOpen(true);
  }

  function openEdit(item: EducationDto) {
    setEditingId(item.id);
    setForm(toForm(item));
    setFieldErrors({});
    setOpen(true);
  }

  function setField<K extends keyof EducationFormState>(key: K, value: EducationFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    setFieldErrors({});

    const payload = {
      universityId: form.universityId,
      majorId: form.majorId,
      degree: form.degree,
      studyYear: form.studyYear,
      startYear: form.startYear,
      endYear: form.isCurrent ? '' : form.endYear,
      isCurrent: form.isCurrent,
      description: form.description,
    };

    try {
      if (editingId === null) {
        const created = await apiRequest<EducationDto>('/api/profile/educations', {
          method: 'POST',
          body: payload,
        });
        setItems((prev) => [created, ...prev]);
        toast.success('Đã thêm học vấn', 'Thông tin học vấn mới đã được lưu.');
      } else {
        const updated = await apiRequest<EducationDto>(`/api/profile/educations/${editingId}`, {
          method: 'PUT',
          body: payload,
        });
        setItems((prev) => prev.map((item) => (item.id === editingId ? updated : item)));
        toast.success('Đã cập nhật học vấn', 'Thay đổi của bạn đã được lưu.');
      }
      setOpen(false);
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setFieldErrors(error.fields ?? {});
        toast.error('Không lưu được học vấn', error.message);
      } else {
        toast.error('Không lưu được học vấn', 'Đã xảy ra lỗi. Vui lòng thử lại.');
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(id: number) {
    setDeletingId(id);
    try {
      await apiRequest(`/api/profile/educations/${id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((item) => item.id !== id));
      toast.success('Đã xóa học vấn', 'Mục học vấn đã được xóa khỏi hồ sơ.');
    } catch (error) {
      toast.error('Không xóa được học vấn', error instanceof ApiRequestError ? error.message : 'Vui lòng thử lại.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <Card padding="none">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-h4 font-semibold text-text-primary">Quá trình học vấn</h2>
          <p className="text-body-sm text-text-secondary">Có thể thêm nhiều mục; chỉ một mục được đánh dấu đang theo học.</p>
        </div>
        <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>
          Thêm học vấn
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<GraduationCap className="h-6 w-6" aria-hidden="true" />}
          title="Chưa có thông tin học vấn"
          description="Thêm trường học và ngành học để hoàn thiện hồ sơ của bạn."
          action={<Button onClick={openCreate}>Thêm học vấn</Button>}
        />
      ) : (
        <ul className="flex flex-col gap-4 p-6">
          <AnimatePresence initial={false}>
            {items.map((item) => (
              <motion.li
                key={item.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: DURATION.hover, ease: EASE_OUT }}
              >
                <Card variant="interactive" padding="md">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-body-lg font-semibold text-text-primary">
                          {item.universityName ?? 'Trường học'}
                        </h3>
                        {item.isCurrent ? <Badge variant="success">Đang theo học</Badge> : null}
                      </div>
                      <p className="text-body text-text-secondary">{item.majorName ?? 'Ngành học'}</p>
                      <p className="text-body-sm text-text-tertiary">
                        {item.studyYear ? `Năm ${item.studyYear} · ` : ''}
                        {item.startYear} – {item.isCurrent ? 'nay' : (item.endYear ?? '')}
                        {item.degree ? ` · ${item.degree}` : ''}
                      </p>
                      {item.description ? (
                        <p className="mt-1 text-body-sm text-text-secondary">{item.description}</p>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="sm" iconOnly aria-label="Sửa học vấn"
                        onClick={() => openEdit(item)}>
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button variant="ghost" size="sm" iconOnly aria-label="Xóa học vấn"
                        isLoading={deletingId === item.id} onClick={() => handleDelete(item.id)}>
                        <Trash2 className="h-4 w-4 text-error" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editingId === null ? 'Thêm học vấn' : 'Cập nhật học vấn'}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={isSaving}>
              Hủy
            </Button>
            <Button type="submit" form="education-form" isLoading={isSaving}>
              {editingId === null ? 'Thêm học vấn' : 'Lưu thay đổi'}
            </Button>
          </>
        }
      >
        <form id="education-form" onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select label="Trường học" required placeholder="Chọn trường" options={universityOptions}
            value={form.universityId} error={fieldErrors.universityId}
            onChange={(event) => setField('universityId', event.target.value)} />
          <Select label="Ngành học" required placeholder="Chọn ngành" options={majorOptions}
            value={form.majorId} error={fieldErrors.majorId}
            onChange={(event) => setField('majorId', event.target.value)} />
          <Input label="Bằng cấp" value={form.degree} error={fieldErrors.degree}
            placeholder="Ví dụ: Cử nhân" onChange={(event) => setField('degree', event.target.value)} />
          <Input label="Năm học hiện tại" type="number" min={1} max={10}
            value={form.studyYear} error={fieldErrors.studyYear}
            onChange={(event) => setField('studyYear', event.target.value)} />
          <Input label="Năm bắt đầu" type="number" required
            value={form.startYear} error={fieldErrors.startYear}
            onChange={(event) => setField('startYear', event.target.value)} />
          <Input label="Năm kết thúc" type="number" disabled={form.isCurrent}
            value={form.isCurrent ? '' : form.endYear} error={fieldErrors.endYear}
            onChange={(event) => setField('endYear', event.target.value)} />
          <div className="sm:col-span-2">
            <Checkbox label="Tôi đang theo học tại đây"
              checked={form.isCurrent}
              onChange={(event) => setField('isCurrent', event.target.checked)} />
          </div>
          <Textarea label="Mô tả" containerClassName="sm:col-span-2"
            value={form.description} error={fieldErrors.description}
            onChange={(event) => setField('description', event.target.value)} />
        </form>
      </Modal>
    </Card>
  );
}
