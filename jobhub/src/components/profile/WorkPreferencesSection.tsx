'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Building2, Check, Home, Repeat } from 'lucide-react';
import { Button, Card, useToast } from '@/components/ui';
import { WORK_MODE_LABELS } from './labels';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import { WORK_MODES, type WorkMode } from '@/types/enums';
import type { WorkPreferenceDto } from '@/types/profile';
import { cn } from '@/lib/utils';

const WORK_MODE_ICONS: Record<WorkMode, typeof Building2> = {
  ONSITE: Building2,
  REMOTE: Home,
  HYBRID: Repeat,
};

const WORK_MODE_DESCRIPTIONS: Record<WorkMode, string> = {
  ONSITE: 'Làm việc trực tiếp tại văn phòng của công ty.',
  REMOTE: 'Làm việc từ xa, không cần tới văn phòng.',
  HYBRID: 'Kết hợp linh hoạt giữa văn phòng và từ xa.',
};

/** Hình thức làm việc mong muốn (T05.4 / UC04) — chọn nhiều, không trùng. */
export function WorkPreferencesSection({ initial }: { initial: WorkPreferenceDto[] }) {
  const toast = useToast();
  const [selected, setSelected] = useState<WorkMode[]>(initial.map((item) => item.workMode));
  const [isSaving, setIsSaving] = useState(false);

  const isDirty =
    selected.length !== initial.length ||
    selected.some((mode) => !initial.some((item) => item.workMode === mode));

  function toggle(mode: WorkMode) {
    setSelected((prev) => (prev.includes(mode) ? prev.filter((item) => item !== mode) : [...prev, mode]));
  }

  async function handleSave() {
    setIsSaving(true);
    try {
      const updated = await apiRequest<WorkPreferenceDto[]>('/api/profile/work-preferences', {
        method: 'PUT',
        body: { workModes: selected },
      });
      setSelected(updated.map((item) => item.workMode));
      toast.success('Đã lưu hình thức làm việc', 'Nhà tuyển dụng sẽ thấy lựa chọn của bạn.');
    } catch (error) {
      toast.error(
        'Không lưu được hình thức làm việc',
        error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card padding="none">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-h4 font-semibold text-text-primary">Hình thức làm việc mong muốn</h2>
          <p className="text-body-sm text-text-secondary">
            Chọn một hoặc nhiều hình thức bạn sẵn sàng làm việc.
          </p>
        </div>
        <Button onClick={handleSave} isLoading={isSaving} disabled={!isDirty}>
          Lưu thay đổi
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
        {WORK_MODES.map((mode) => {
          const Icon = WORK_MODE_ICONS[mode];
          const isActive = selected.includes(mode);
          return (
            <motion.button
              key={mode}
              type="button"
              onClick={() => toggle(mode)}
              aria-pressed={isActive}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.99 }}
              transition={{ duration: DURATION.hover, ease: EASE_OUT }}
              className={cn(
                'flex items-start gap-3 rounded-lg border p-4 text-left transition-colors duration-150 ease-out',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus',
                isActive
                  ? 'border-primary-400 bg-primary-50'
                  : 'border-border bg-surface hover:border-border-hover',
              )}
            >
              <span
                className={cn(
                  'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                  isActive ? 'bg-primary-600 text-text-inverse' : 'bg-neutral-bg text-text-secondary',
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="flex flex-col gap-1">
                <span className="flex items-center gap-2">
                  <span className="text-body font-semibold text-text-primary">{WORK_MODE_LABELS[mode]}</span>
                  {isActive ? <Check className="h-4 w-4 text-primary-600" aria-hidden="true" /> : null}
                </span>
                <span className="text-body-sm text-text-tertiary">{WORK_MODE_DESCRIPTIONS[mode]}</span>
              </span>
            </motion.button>
          );
        })}
      </div>
    </Card>
  );
}
