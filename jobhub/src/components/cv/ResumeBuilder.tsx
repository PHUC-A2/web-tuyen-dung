'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Plus, Save, Trash2 } from 'lucide-react';
import { Button, Card, Checkbox, Input, Select, Textarea, useToast } from '@/components/ui';
import { ApiRequestError, apiRequest, type ApiFieldErrors } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import { RESUME_TEMPLATE_LABELS } from './cvLabels';
import { ResumePreview } from './ResumePreview';
import { RESUME_TEMPLATES, type ResumeContentDto, type ResumeDto } from '@/types/resume';

export interface ResumeBuilderProps {
  mode: 'create' | 'edit';
  resumeId?: number;
  initialTitle: string;
  initialContent: ResumeContentDto;
  initialIsDefault: boolean;
}

const TEMPLATE_OPTIONS = RESUME_TEMPLATES.map((value) => ({ value, label: RESUME_TEMPLATE_LABELS[value] }));

/** CV Builder (T06.1 / UC05): sinh CV từ hồ sơ, cho phép chỉnh sửa, chọn mẫu, lưu. */
export function ResumeBuilder({ mode, resumeId, initialTitle, initialContent, initialIsDefault }: ResumeBuilderProps) {
  const router = useRouter();
  const toast = useToast();
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState<ResumeContentDto>(initialContent);
  const [isDefault, setIsDefault] = useState(initialIsDefault);
  const [skillsText, setSkillsText] = useState(initialContent.skills.join(', '));
  const [fieldErrors, setFieldErrors] = useState<ApiFieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  function setField<K extends keyof ResumeContentDto>(key: K, value: ResumeContentDto[K]) {
    setContent((prev) => ({ ...prev, [key]: value }));
  }

  function updateListItem<K extends 'educations' | 'experiences' | 'projects'>(
    key: K,
    index: number,
    patch: Partial<ResumeContentDto[K][number]>,
  ) {
    setContent((prev) => ({
      ...prev,
      [key]: prev[key].map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));
  }

  function removeListItem(key: 'educations' | 'experiences' | 'projects', index: number) {
    setContent((prev) => ({ ...prev, [key]: prev[key].filter((_, i) => i !== index) }));
  }

  function addListItem(key: 'educations' | 'experiences' | 'projects') {
    if (key === 'educations') {
      setField('educations', [...content.educations, { school: '', major: '', degree: null, period: '' }]);
    } else if (key === 'experiences') {
      setField('experiences', [
        ...content.experiences,
        { company: '', position: '', period: '', description: null },
      ]);
    } else {
      setField('projects', [...content.projects, { name: '', role: null, description: null }]);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    setFieldErrors({});

    const payload = {
      title,
      content: {
        ...content,
        skills: skillsText
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
      },
      isDefault,
    };

    try {
      const saved =
        mode === 'edit' && resumeId
          ? await apiRequest<ResumeDto>(`/api/resumes/${resumeId}`, { method: 'PUT', body: payload })
          : await apiRequest<ResumeDto>('/api/resumes', { method: 'POST', body: payload });
      toast.success(mode === 'edit' ? 'Đã lưu CV' : 'Đã tạo CV', `${saved.title} đã sẵn sàng.`);
      router.push(`/cv/${saved.id}`);
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setFieldErrors(error.fields ?? {});
        toast.error('Không lưu được CV', error.message);
      } else {
        toast.error('Không lưu được CV', 'Đã xảy ra lỗi. Vui lòng thử lại.');
      }
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-6">
        <Card className="flex flex-col gap-4">
          <h2 className="text-h4 font-semibold text-text-primary">Thông tin CV</h2>
          <Input
            label="Tên CV"
            required
            value={title}
            error={fieldErrors.title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <Select
            label="Mẫu CV"
            value={content.template}
            options={TEMPLATE_OPTIONS}
            onChange={(event) => setField('template', event.target.value as ResumeContentDto['template'])}
          />
          <Checkbox
            label="Đặt làm CV mặc định"
            description="CV mặc định được dùng khi ứng tuyển nếu bạn không chọn CV khác."
            checked={isDefault}
            onChange={(event) => setIsDefault(event.target.checked)}
          />
        </Card>

        <Card className="flex flex-col gap-4">
          <h2 className="text-h4 font-semibold text-text-primary">Thông tin cá nhân</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Họ và tên"
              value={content.fullName}
              onChange={(event) => setField('fullName', event.target.value)}
            />
            <Input
              label="Tiêu đề hồ sơ"
              value={content.headline ?? ''}
              hint="Ví dụ: Sinh viên CNTT năm 4"
              onChange={(event) => setField('headline', event.target.value || null)}
            />
            <Input label="Email" type="email" value={content.email} onChange={(event) => setField('email', event.target.value)} />
            <Input label="Số điện thoại" value={content.phone ?? ''} onChange={(event) => setField('phone', event.target.value || null)} />
            <Input
              label="Địa chỉ"
              containerClassName="sm:col-span-2"
              value={content.address ?? ''}
              onChange={(event) => setField('address', event.target.value || null)}
            />
          </div>
          <Textarea
            label="Giới thiệu bản thân"
            value={content.summary ?? ''}
            onChange={(event) => setField('summary', event.target.value || null)}
          />
          <Input
            label="Kỹ năng"
            hint="Nhập các kỹ năng cách nhau bằng dấu phẩy."
            value={skillsText}
            onChange={(event) => setSkillsText(event.target.value)}
          />
        </Card>

        <ListEditor
          title="Học vấn"
          onAdd={() => addListItem('educations')}
          empty={content.educations.length === 0}
        >
          {content.educations.map((item, index) => (
            <Card key={`edu-${index}`} variant="standard" padding="sm" className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-body-sm font-medium text-text-secondary">Học vấn {index + 1}</span>
                <RemoveButton label="Xóa học vấn" onClick={() => removeListItem('educations', index)} />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input label="Trường" value={item.school} onChange={(e) => updateListItem('educations', index, { school: e.target.value })} />
                <Input label="Ngành" value={item.major} onChange={(e) => updateListItem('educations', index, { major: e.target.value })} />
                <Input label="Bằng cấp" value={item.degree ?? ''} onChange={(e) => updateListItem('educations', index, { degree: e.target.value || null })} />
                <Input label="Thời gian" placeholder="2021 - nay" value={item.period} onChange={(e) => updateListItem('educations', index, { period: e.target.value })} />
              </div>
            </Card>
          ))}
        </ListEditor>

        <ListEditor
          title="Kinh nghiệm làm việc"
          onAdd={() => addListItem('experiences')}
          empty={content.experiences.length === 0}
        >
          {content.experiences.map((item, index) => (
            <Card key={`exp-${index}`} variant="standard" padding="sm" className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-body-sm font-medium text-text-secondary">Kinh nghiệm {index + 1}</span>
                <RemoveButton label="Xóa kinh nghiệm" onClick={() => removeListItem('experiences', index)} />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input label="Công ty" value={item.company} onChange={(e) => updateListItem('experiences', index, { company: e.target.value })} />
                <Input label="Vị trí" value={item.position} onChange={(e) => updateListItem('experiences', index, { position: e.target.value })} />
                <Input label="Thời gian" placeholder="01/2023 - 06/2023" value={item.period} containerClassName="sm:col-span-2" onChange={(e) => updateListItem('experiences', index, { period: e.target.value })} />
              </div>
              <Textarea label="Mô tả" rows={2} value={item.description ?? ''} onChange={(e) => updateListItem('experiences', index, { description: e.target.value || null })} />
            </Card>
          ))}
        </ListEditor>

        <ListEditor title="Dự án" onAdd={() => addListItem('projects')} empty={content.projects.length === 0}>
          {content.projects.map((item, index) => (
            <Card key={`proj-${index}`} variant="standard" padding="sm" className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-body-sm font-medium text-text-secondary">Dự án {index + 1}</span>
                <RemoveButton label="Xóa dự án" onClick={() => removeListItem('projects', index)} />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input label="Tên dự án" value={item.name} onChange={(e) => updateListItem('projects', index, { name: e.target.value })} />
                <Input label="Vai trò" value={item.role ?? ''} onChange={(e) => updateListItem('projects', index, { role: e.target.value || null })} />
              </div>
              <Textarea label="Mô tả" rows={2} value={item.description ?? ''} onChange={(e) => updateListItem('projects', index, { description: e.target.value || null })} />
            </Card>
          ))}
        </ListEditor>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" isLoading={isSaving} leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}>
            {mode === 'edit' ? 'Lưu thay đổi' : 'Lưu CV'}
          </Button>
          <Button variant="outline" onClick={() => router.push('/cv')} disabled={isSaving}>
            Hủy
          </Button>
        </div>
      </div>

      <div className="lg:sticky lg:top-6 lg:self-start">
        <ResumePreview
          content={{
            ...content,
            skills: skillsText
              .split(',')
              .map((item) => item.trim())
              .filter(Boolean),
          }}
        />
      </div>
    </form>
  );
}

function ListEditor({
  title,
  onAdd,
  empty,
  children,
}: {
  title: string;
  onAdd: () => void;
  empty: boolean;
  children: ReactNode;
}) {
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-h4 font-semibold text-text-primary">{title}</h2>
        <Button variant="ghost" size="sm" onClick={onAdd} leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>
          Thêm
        </Button>
      </div>
      <div className="flex flex-col gap-3">
        {children}
        {empty ? <p className="text-body-sm text-text-tertiary">Chưa có mục nào. Nhấn “Thêm” để bổ sung.</p> : null}
      </div>
    </Card>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <motion.span whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} transition={{ duration: DURATION.hover, ease: EASE_OUT }}>
      <Button variant="ghost" size="xs" iconOnly aria-label={label} onClick={onClick}>
        <Trash2 className="h-4 w-4 text-error" aria-hidden="true" />
      </Button>
    </motion.span>
  );
}
