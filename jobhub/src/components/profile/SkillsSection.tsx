'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Select,
  useToast,
} from '@/components/ui';
import { PROFICIENCY_LABELS, SKILL_CATEGORY_LABELS } from './labels';
import { ApiRequestError, apiRequest, type ApiFieldErrors } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import { PROFICIENCIES, SKILL_CATEGORIES, type Proficiency, type SkillCategory } from '@/types/enums';
import type { CatalogOptionDto, StudentSkillDto } from '@/types/profile';

interface SkillFormState {
  skillId: string;
  proficiency: Proficiency;
  yearsExperience: string;
}

const EMPTY_FORM: SkillFormState = { skillId: '', proficiency: 'BEGINNER', yearsExperience: '0' };

const CATEGORY_FILTERS: { value: 'ALL' | SkillCategory; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  ...SKILL_CATEGORIES.map((value) => ({ value, label: SKILL_CATEGORY_LABELS[value] })),
];

/** Danh sách & biểu mẫu kỹ năng của sinh viên (T05.1 / UC04). */
export function SkillsSection({
  initial,
  skills,
}: {
  initial: StudentSkillDto[];
  skills: CatalogOptionDto[];
}) {
  const toast = useToast();
  const [items, setItems] = useState(initial);
  const [category, setCategory] = useState<'ALL' | SkillCategory>('ALL');
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<SkillFormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<ApiFieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const skillOptions = skills.map((skill) => ({
    value: String(skill.id),
    label: `${skill.name} (${SKILL_CATEGORY_LABELS[skill.category ?? 'TECHNICAL']})`,
  }));

  const visibleItems = useMemo(
    () => (category === 'ALL' ? items : items.filter((item) => item.skillCategory === category)),
    [items, category],
  );

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setOpen(true);
  }

  function openEdit(item: StudentSkillDto) {
    setEditingId(item.id);
    setForm({
      skillId: String(item.skillId),
      proficiency: item.proficiency,
      yearsExperience: String(item.yearsExperience),
    });
    setFieldErrors({});
    setOpen(true);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    setFieldErrors({});

    try {
      if (editingId === null) {
        const created = await apiRequest<StudentSkillDto>('/api/profile/skills', {
          method: 'POST',
          body: { skillId: form.skillId, proficiency: form.proficiency, yearsExperience: form.yearsExperience },
        });
        setItems((prev) => [...prev, created]);
        toast.success('Đã thêm kỹ năng', `${created.skillName} đã được thêm vào hồ sơ.`);
      } else {
        const updated = await apiRequest<StudentSkillDto>(`/api/profile/skills/${editingId}`, {
          method: 'PUT',
          body: { proficiency: form.proficiency, yearsExperience: form.yearsExperience },
        });
        setItems((prev) => prev.map((item) => (item.id === editingId ? updated : item)));
        toast.success('Đã cập nhật kỹ năng', 'Thay đổi của bạn đã được lưu.');
      }
      setOpen(false);
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setFieldErrors(error.fields ?? {});
        toast.error('Không lưu được kỹ năng', error.message);
      } else {
        toast.error('Không lưu được kỹ năng', 'Đã xảy ra lỗi. Vui lòng thử lại.');
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(item: StudentSkillDto) {
    setDeletingId(item.id);
    try {
      await apiRequest(`/api/profile/skills/${item.id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((entry) => entry.id !== item.id));
      toast.success('Đã xóa kỹ năng', `${item.skillName} đã được xóa khỏi hồ sơ.`);
    } catch (error) {
      toast.error('Không xóa được kỹ năng', error instanceof ApiRequestError ? error.message : 'Vui lòng thử lại.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <Card padding="none">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-h4 font-semibold text-text-primary">Kỹ năng</h2>
          <p className="text-body-sm text-text-secondary">Mỗi kỹ năng chỉ thêm được một lần và dùng cho tính điểm phù hợp.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Select aria-label="Lọc theo nhóm kỹ năng" className="min-w-[160px]"
            options={CATEGORY_FILTERS} value={category}
            onChange={(event) => setCategory(event.target.value as 'ALL' | SkillCategory)} />
          <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>
            Thêm kỹ năng
          </Button>
        </div>
      </div>

      {visibleItems.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-6 w-6" aria-hidden="true" />}
          title={items.length === 0 ? 'Chưa có kỹ năng nào' : 'Không có kỹ năng trong nhóm này'}
          description={
            items.length === 0
              ? 'Thêm kỹ năng kỹ thuật, kỹ năng mềm hoặc ngoại ngữ của bạn.'
              : 'Chọn nhóm khác hoặc thêm kỹ năng mới.'
          }
          action={<Button onClick={openCreate}>Thêm kỹ năng</Button>}
        />
      ) : (
        <ul className="flex flex-wrap gap-3 p-6">
          <AnimatePresence initial={false}>
            {visibleItems.map((item) => (
              <motion.li
                key={item.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: DURATION.hover, ease: EASE_OUT }}
              >
                <Card variant="interactive" padding="sm" className="flex items-center gap-3">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="text-body font-semibold text-text-primary">{item.skillName}</span>
                      <Badge variant="primary">{SKILL_CATEGORY_LABELS[item.skillCategory]}</Badge>
                    </div>
                    <span className="text-body-sm text-text-tertiary">
                      {PROFICIENCY_LABELS[item.proficiency]} · {item.yearsExperience} năm
                    </span>
                  </div>
                  <div className="flex items-center">
                    <Button variant="ghost" size="xs" iconOnly aria-label={`Sửa kỹ năng ${item.skillName}`}
                      onClick={() => openEdit(item)}>
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button variant="ghost" size="xs" iconOnly aria-label={`Xóa kỹ năng ${item.skillName}`}
                      isLoading={deletingId === item.id} onClick={() => handleDelete(item)}>
                      <Trash2 className="h-4 w-4 text-error" aria-hidden="true" />
                    </Button>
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
        title={editingId === null ? 'Thêm kỹ năng' : 'Cập nhật kỹ năng'}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={isSaving}>
              Hủy
            </Button>
            <Button type="submit" form="skill-form" isLoading={isSaving}>
              {editingId === null ? 'Thêm kỹ năng' : 'Lưu thay đổi'}
            </Button>
          </>
        }
      >
        <form id="skill-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Select label="Kỹ năng" required placeholder="Chọn kỹ năng" options={skillOptions}
            value={form.skillId} error={fieldErrors.skillId} disabled={editingId !== null}
            onChange={(event) => setForm((prev) => ({ ...prev, skillId: event.target.value }))} />
          <Select label="Trình độ" required
            options={PROFICIENCIES.map((value) => ({ value, label: PROFICIENCY_LABELS[value] }))}
            value={form.proficiency} error={fieldErrors.proficiency}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, proficiency: event.target.value as Proficiency }))
            } />
          <Input label="Số năm kinh nghiệm" type="number" min={0} max={60} step={0.5}
            value={form.yearsExperience} error={fieldErrors.yearsExperience}
            onChange={(event) => setForm((prev) => ({ ...prev, yearsExperience: event.target.value }))} />
        </form>
      </Modal>
    </Card>
  );
}
