'use client';

import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, Pencil, Plus, Trash2 } from 'lucide-react';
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
import { EMPLOYMENT_TYPE_LABELS, formatMonthYear } from './labels';
import { ApiRequestError, apiRequest, type ApiFieldErrors } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import {
  EXPERIENCE_EMPLOYMENT_TYPES,
  type ExperienceEmploymentType,
} from '@/types/enums';
import type { ExperienceDto } from '@/types/profile';

interface ExperienceFormState {
  companyName: string;
  position: string;
  employmentType: ExperienceEmploymentType;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  description: string;
}

const EMPTY_FORM: ExperienceFormState = {
  companyName: '',
  position: '',
  employmentType: 'INTERNSHIP',
  startDate: '',
  endDate: '',
  isCurrent: false,
  description: '',
};

/** Danh sách & biểu mẫu kinh nghiệm làm việc (T05.2 / UC04). */
export function ExperiencesSection({ initial }: { initial: ExperienceDto[] }) {
  const toast = useToast();
  const [items, setItems] = useState(initial);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ExperienceFormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<ApiFieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setOpen(true);
  }

  function openEdit(item: ExperienceDto) {
    setEditingId(item.id);
    setForm({
      companyName: item.companyName,
      position: item.position,
      employmentType: item.employmentType,
      startDate: item.startDate,
      endDate: item.endDate ?? '',
      isCurrent: item.isCurrent,
      description: item.description ?? '',
    });
    setFieldErrors({});
    setOpen(true);
  }

  function setField<K extends keyof ExperienceFormState>(key: K, value: ExperienceFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    setFieldErrors({});

    const payload = { ...form, endDate: form.isCurrent ? '' : form.endDate };

    try {
      if (editingId === null) {
        const created = await apiRequest<ExperienceDto>('/api/profile/experiences', {
          method: 'POST',
          body: payload,
        });
        setItems((prev) => [created, ...prev]);
        toast.success('Đã thêm kinh nghiệm', 'Kinh nghiệm làm việc đã được lưu.');
      } else {
        const updated = await apiRequest<ExperienceDto>(`/api/profile/experiences/${editingId}`, {
          method: 'PUT',
          body: payload,
        });
        setItems((prev) => prev.map((item) => (item.id === editingId ? updated : item)));
        toast.success('Đã cập nhật kinh nghiệm', 'Thay đổi của bạn đã được lưu.');
      }
      setOpen(false);
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setFieldErrors(error.fields ?? {});
        toast.error('Không lưu được kinh nghiệm', error.message);
      } else {
        toast.error('Không lưu được kinh nghiệm', 'Đã xảy ra lỗi. Vui lòng thử lại.');
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(item: ExperienceDto) {
    setDeletingId(item.id);
    try {
      await apiRequest(`/api/profile/experiences/${item.id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((entry) => entry.id !== item.id));
      toast.success('Đã xóa kinh nghiệm', `${item.position} tại ${item.companyName} đã được xóa.`);
    } catch (error) {
      toast.error('Không xóa được kinh nghiệm', error instanceof ApiRequestError ? error.message : 'Vui lòng thử lại.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <Card padding="none">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-h4 font-semibold text-text-primary">Kinh nghiệm làm việc</h2>
          <p className="text-body-sm text-text-secondary">Kể cả thực tập, bán thời gian hoặc công việc tự do.</p>
        </div>
        <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>
          Thêm kinh nghiệm
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-6 w-6" aria-hidden="true" />}
          title="Chưa có kinh nghiệm làm việc"
          description="Thêm quá trình thực tập hoặc làm việc để hồ sơ nổi bật hơn."
          action={<Button onClick={openCreate}>Thêm kinh nghiệm</Button>}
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
                <Card variant="interactive">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-body-lg font-semibold text-text-primary">{item.position}</h3>
                        <Badge variant="info">{EMPLOYMENT_TYPE_LABELS[item.employmentType]}</Badge>
                        {item.isCurrent ? <Badge variant="success">Đang làm việc</Badge> : null}
                      </div>
                      <p className="text-body text-text-secondary">{item.companyName}</p>
                      <p className="text-body-sm text-text-tertiary">
                        {formatMonthYear(item.startDate)} – {item.isCurrent ? 'nay' : formatMonthYear(item.endDate)}
                      </p>
                      {item.description ? (
                        <p className="mt-1 text-body-sm text-text-secondary">{item.description}</p>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="sm" iconOnly aria-label="Sửa kinh nghiệm"
                        onClick={() => openEdit(item)}>
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button variant="ghost" size="sm" iconOnly aria-label="Xóa kinh nghiệm"
                        isLoading={deletingId === item.id} onClick={() => handleDelete(item)}>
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
        title={editingId === null ? 'Thêm kinh nghiệm' : 'Cập nhật kinh nghiệm'}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={isSaving}>
              Hủy
            </Button>
            <Button type="submit" form="experience-form" isLoading={isSaving}>
              {editingId === null ? 'Thêm kinh nghiệm' : 'Lưu thay đổi'}
            </Button>
          </>
        }
      >
        <form id="experience-form" onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Tên công ty" required value={form.companyName} error={fieldErrors.companyName}
            onChange={(event) => setField('companyName', event.target.value)} />
          <Input label="Vị trí" required value={form.position} error={fieldErrors.position}
            onChange={(event) => setField('position', event.target.value)} />
          <Select label="Hình thức làm việc" required
            options={EXPERIENCE_EMPLOYMENT_TYPES.map((value) => ({ value, label: EMPLOYMENT_TYPE_LABELS[value] }))}
            value={form.employmentType} error={fieldErrors.employmentType}
            onChange={(event) => setField('employmentType', event.target.value as ExperienceEmploymentType)} />
          <Input label="Ngày bắt đầu" type="date" required
            value={form.startDate} error={fieldErrors.startDate}
            onChange={(event) => setField('startDate', event.target.value)} />
          <Input label="Ngày kết thúc" type="date" disabled={form.isCurrent}
            value={form.isCurrent ? '' : form.endDate} error={fieldErrors.endDate}
            onChange={(event) => setField('endDate', event.target.value)} />
          <div className="flex items-center sm:col-span-2">
            <Checkbox label="Tôi đang làm việc tại đây"
              checked={form.isCurrent}
              onChange={(event) => setField('isCurrent', event.target.checked)} />
          </div>
          <Textarea label="Mô tả công việc" containerClassName="sm:col-span-2"
            value={form.description} error={fieldErrors.description}
            onChange={(event) => setField('description', event.target.value)} />
        </form>
      </Modal>
    </Card>
  );
}
