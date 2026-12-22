'use client';

import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FolderGit2, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  Input,
  Modal,
  Textarea,
  useToast,
} from '@/components/ui';
import { SKILL_CATEGORY_LABELS, formatMonthYear } from './labels';
import { ApiRequestError, apiRequest, type ApiFieldErrors } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import { SKILL_CATEGORIES } from '@/types/enums';
import type { CatalogOptionDto, ProjectDto } from '@/types/profile';

interface ProjectFormState {
  name: string;
  description: string;
  role: string;
  githubUrl: string;
  demoUrl: string;
  imageUrl: string;
  startDate: string;
  endDate: string;
  isFeatured: boolean;
  skillIds: number[];
}

const EMPTY_FORM: ProjectFormState = {
  name: '',
  description: '',
  role: '',
  githubUrl: '',
  demoUrl: '',
  imageUrl: '',
  startDate: '',
  endDate: '',
  isFeatured: false,
  skillIds: [],
};

/** Danh sách & biểu mẫu dự án / Portfolio (T05.3 / UC04). */
export function ProjectsSection({
  initial,
  skills,
}: {
  initial: ProjectDto[];
  skills: CatalogOptionDto[];
}) {
  const toast = useToast();
  const [items, setItems] = useState(initial);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ProjectFormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<ApiFieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setOpen(true);
  }

  function openEdit(item: ProjectDto) {
    setEditingId(item.id);
    setForm({
      name: item.name,
      description: item.description ?? '',
      role: item.role ?? '',
      githubUrl: item.githubUrl ?? '',
      demoUrl: item.demoUrl ?? '',
      imageUrl: item.imageUrl ?? '',
      startDate: item.startDate ?? '',
      endDate: item.endDate ?? '',
      isFeatured: item.isFeatured,
      skillIds: item.skillIds,
    });
    setFieldErrors({});
    setOpen(true);
  }

  function setField<K extends keyof ProjectFormState>(key: K, value: ProjectFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function toggleSkill(skillId: number, checked: boolean) {
    setForm((prev) => ({
      ...prev,
      skillIds: checked ? [...prev.skillIds, skillId] : prev.skillIds.filter((id) => id !== skillId),
    }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    setFieldErrors({});

    try {
      if (editingId === null) {
        const created = await apiRequest<ProjectDto>('/api/profile/projects', { method: 'POST', body: form });
        setItems((prev) => [created, ...prev]);
        toast.success('Đã thêm dự án', `${created.name} đã được thêm vào Portfolio.`);
      } else {
        const updated = await apiRequest<ProjectDto>(`/api/profile/projects/${editingId}`, {
          method: 'PUT',
          body: form,
        });
        setItems((prev) => prev.map((item) => (item.id === editingId ? updated : item)));
        toast.success('Đã cập nhật dự án', 'Thay đổi của bạn đã được lưu.');
      }
      setOpen(false);
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setFieldErrors(error.fields ?? {});
        toast.error('Không lưu được dự án', error.message);
      } else {
        toast.error('Không lưu được dự án', 'Đã xảy ra lỗi. Vui lòng thử lại.');
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(item: ProjectDto) {
    setDeletingId(item.id);
    try {
      await apiRequest(`/api/profile/projects/${item.id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((entry) => entry.id !== item.id));
      toast.success('Đã xóa dự án', `${item.name} đã được xóa khỏi Portfolio.`);
    } catch (error) {
      toast.error('Không xóa được dự án', error instanceof ApiRequestError ? error.message : 'Vui lòng thử lại.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <Card padding="none">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-h4 font-semibold text-text-primary">Dự án & Portfolio</h2>
          <p className="text-body-sm text-text-secondary">Gắn kỹ năng và đánh dấu dự án nổi bật để gây ấn tượng.</p>
        </div>
        <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>
          Thêm dự án
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<FolderGit2 className="h-6 w-6" aria-hidden="true" />}
          title="Chưa có dự án nào"
          description="Thêm dự án cá nhân hoặc đồ án để thể hiện năng lực của bạn."
          action={<Button onClick={openCreate}>Thêm dự án</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2">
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
                <Card variant={item.isFeatured ? 'highlighted' : 'interactive'} className="flex h-full flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-body-lg font-semibold text-text-primary">{item.name}</h3>
                      {item.isFeatured ? (
                        <Badge variant="warning" icon={<Star className="h-3 w-3" aria-hidden="true" />}>
                          Nổi bật
                        </Badge>
                      ) : null}
                    </div>
                    <div className="flex items-center">
                      <Button variant="ghost" size="xs" iconOnly aria-label={`Sửa dự án ${item.name}`}
                        onClick={() => openEdit(item)}>
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button variant="ghost" size="xs" iconOnly aria-label={`Xóa dự án ${item.name}`}
                        isLoading={deletingId === item.id} onClick={() => handleDelete(item)}>
                        <Trash2 className="h-4 w-4 text-error" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  {item.role ? <p className="text-body-sm text-text-secondary">Vai trò: {item.role}</p> : null}
                  {item.description ? <p className="text-body-sm text-text-secondary">{item.description}</p> : null}
                  <p className="text-body-sm text-text-tertiary">
                    {formatMonthYear(item.startDate)}
                    {item.startDate || item.endDate ? ` – ${formatMonthYear(item.endDate) || 'nay'}` : ''}
                  </p>

                  {item.skillNames.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {item.skillNames.map((name) => (
                        <Badge key={name} variant="primary">
                          {name}
                        </Badge>
                      ))}
                    </div>
                  ) : null}

                  {item.githubUrl || item.demoUrl ? (
                    <div className="mt-auto flex flex-wrap gap-4 pt-2">
                      {item.githubUrl ? (
                        <a href={item.githubUrl} target="_blank" rel="noreferrer"
                          className="text-body-sm font-medium text-text-link hover:underline">
                          GitHub
                        </a>
                      ) : null}
                      {item.demoUrl ? (
                        <a href={item.demoUrl} target="_blank" rel="noreferrer"
                          className="text-body-sm font-medium text-text-link hover:underline">
                          Xem demo
                        </a>
                      ) : null}
                    </div>
                  ) : null}
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editingId === null ? 'Thêm dự án' : 'Cập nhật dự án'}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={isSaving}>
              Hủy
            </Button>
            <Button type="submit" form="project-form" isLoading={isSaving}>
              {editingId === null ? 'Thêm dự án' : 'Lưu thay đổi'}
            </Button>
          </>
        }
      >
        <form id="project-form" onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Tên dự án" required containerClassName="sm:col-span-2"
            value={form.name} error={fieldErrors.name}
            onChange={(event) => setField('name', event.target.value)} />
          <Input label="Vai trò" value={form.role} error={fieldErrors.role}
            onChange={(event) => setField('role', event.target.value)} />
          <Input label="Liên kết GitHub" value={form.githubUrl} error={fieldErrors.githubUrl}
            placeholder="https://github.com/..." onChange={(event) => setField('githubUrl', event.target.value)} />
          <Input label="Liên kết demo" value={form.demoUrl} error={fieldErrors.demoUrl}
            placeholder="https://..." onChange={(event) => setField('demoUrl', event.target.value)} />
          <Input label="Ảnh dự án (URL)" value={form.imageUrl} error={fieldErrors.imageUrl}
            placeholder="https://... hoặc /uploads/..." onChange={(event) => setField('imageUrl', event.target.value)} />
          <Input label="Ngày bắt đầu" type="date" value={form.startDate} error={fieldErrors.startDate}
            onChange={(event) => setField('startDate', event.target.value)} />
          <Input label="Ngày kết thúc" type="date" value={form.endDate} error={fieldErrors.endDate}
            onChange={(event) => setField('endDate', event.target.value)} />
          <Textarea label="Mô tả dự án" containerClassName="sm:col-span-2"
            value={form.description} error={fieldErrors.description}
            onChange={(event) => setField('description', event.target.value)} />

          <div className="flex flex-col gap-2 sm:col-span-2">
            <span className="text-body-sm font-medium text-text-secondary">Kỹ năng sử dụng</span>
            <div className="max-h-56 space-y-3 overflow-y-auto rounded-md border border-border p-3">
              {SKILL_CATEGORIES.map((category) => {
                const group = skills.filter((skill) => skill.category === category);
                if (group.length === 0) return null;
                return (
                  <div key={category} className="flex flex-col gap-2">
                    <p className="text-caption font-semibold uppercase tracking-wide text-text-tertiary">
                      {SKILL_CATEGORY_LABELS[category]}
                    </p>
                    <div className="flex flex-wrap gap-x-6 gap-y-2">
                      {group.map((skill) => (
                        <Checkbox key={skill.id} label={skill.name}
                          checked={form.skillIds.includes(skill.id)}
                          onChange={(event) => toggleSkill(skill.id, event.target.checked)} />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            {fieldErrors.skillIds ? <p className="text-body-sm text-error">{fieldErrors.skillIds}</p> : null}
          </div>

          <div className="sm:col-span-2">
            <Checkbox label="Đánh dấu là dự án nổi bật"
              description="Dự án nổi bật được ưu tiên hiển thị trên Portfolio."
              checked={form.isFeatured}
              onChange={(event) => setField('isFeatured', event.target.checked)} />
          </div>
        </form>
      </Modal>
    </Card>
  );
}
