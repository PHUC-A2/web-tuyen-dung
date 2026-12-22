'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { RotateCcw, Save, SlidersHorizontal } from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  useToast,
} from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { MatchingConfigDto } from '@/types/matching';
import { formatAdminDateTime } from './adminLabels';

type WeightKey = 'skill' | 'major' | 'level' | 'workMode' | 'location' | 'portfolio';

const WEIGHT_FIELDS: { key: WeightKey; label: string; description: string }[] = [
  { key: 'skill', label: 'Kỹ năng', description: 'Mức khớp giữa kỹ năng của sinh viên và yêu cầu của tin.' },
  { key: 'major', label: 'Ngành học', description: 'Độ liên quan giữa ngành học và ngành yêu cầu.' },
  { key: 'level', label: 'Cấp bậc', description: 'Khoảng cách giữa cấp bậc sinh viên và cấp bậc tuyển dụng.' },
  { key: 'workMode', label: 'Hình thức làm việc', description: 'Khớp giữa mong muốn làm việc và hình thức của tin.' },
  { key: 'location', label: 'Địa điểm', description: 'Mức khớp giữa địa điểm mong muốn và địa điểm tin.' },
  { key: 'portfolio', label: 'Dự án cá nhân', description: 'Mức đóng góp của dự án cá nhân vào điểm phù hợp.' },
];

const THRESHOLD_FIELDS: { key: 'veryHigh' | 'good' | 'fair'; label: string; description: string }[] = [
  { key: 'veryHigh', label: 'Ngưỡng “Rất phù hợp”', description: 'Điểm tối thiểu để xếp mức Rất phù hợp.' },
  { key: 'good', label: 'Ngưỡng “Phù hợp”', description: 'Điểm tối thiểu để xếp mức Phù hợp.' },
  { key: 'fair', label: 'Ngưỡng “Tạm được”', description: 'Điểm tối thiểu để xếp mức Tạm được (dưới ngưỡng này là Chưa phù hợp).' },
];

/**
 * Biểu mẫu cấu hình Matching (T19.1 / UC24):
 * 6 trọng số tiêu chí (tổng động bắt buộc = 100%) và 3 ngưỡng phân loại giảm dần.
 * Mỗi lần lưu tạo một phiên bản mới và vô hiệu hóa bản cũ.
 */
export function AdminMatchingConfigSection({ config }: { config: MatchingConfigDto }) {
  const router = useRouter();
  const toast = useToast();

  const [weights, setWeights] = useState<Record<WeightKey, string>>({
    skill: String(config.weights.skill),
    major: String(config.weights.major),
    level: String(config.weights.level),
    workMode: String(config.weights.workMode),
    location: String(config.weights.location),
    portfolio: String(config.weights.portfolio),
  });
  const [thresholds, setThresholds] = useState({
    veryHigh: String(config.thresholds.veryHigh),
    good: String(config.thresholds.good),
    fair: String(config.thresholds.fair),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const totalWeight = WEIGHT_FIELDS.reduce((sum, field) => {
    const value = Number(weights[field.key]);
    return sum + (Number.isFinite(value) ? value : 0);
  }, 0);
  const totalValid = Math.abs(totalWeight - 100) < 0.001;

  function resetToConfig() {
    setWeights({
      skill: String(config.weights.skill),
      major: String(config.weights.major),
      level: String(config.weights.level),
      workMode: String(config.weights.workMode),
      location: String(config.weights.location),
      portfolio: String(config.weights.portfolio),
    });
    setThresholds({
      veryHigh: String(config.thresholds.veryHigh),
      good: String(config.thresholds.good),
      fair: String(config.thresholds.fair),
    });
    setErrors({});
  }

  async function handleSave() {
    const nextErrors: Record<string, string> = {};
    for (const field of WEIGHT_FIELDS) {
      const value = Number(weights[field.key]);
      if (weights[field.key].trim() === '' || !Number.isFinite(value)) {
        nextErrors[`weights.${field.key}`] = `Vui lòng nhập trọng số ${field.label.toLowerCase()}.`;
      } else if (value < 0 || value > 100) {
        nextErrors[`weights.${field.key}`] = `Trọng số ${field.label.toLowerCase()} phải từ 0 đến 100.`;
      }
    }
    if (Object.keys(nextErrors).length === 0 && !totalValid) {
      nextErrors.weights = 'Tổng trọng số của 6 tiêu chí phải bằng 100%.';
    }

    for (const field of THRESHOLD_FIELDS) {
      const value = Number(thresholds[field.key]);
      if (thresholds[field.key].trim() === '' || !Number.isFinite(value)) {
        nextErrors[`thresholds.${field.key}`] = `Vui lòng nhập ${field.label.toLowerCase()}.`;
      } else if (value < 0 || value > 100) {
        nextErrors[`thresholds.${field.key}`] = `Giá trị phải từ 0 đến 100.`;
      }
    }
    const veryHigh = Number(thresholds.veryHigh);
    const good = Number(thresholds.good);
    const fair = Number(thresholds.fair);
    if (
      Object.keys(nextErrors).filter((key) => key.startsWith('thresholds.')).length === 0 &&
      !(veryHigh > good && good > fair)
    ) {
      nextErrors.thresholds = 'Ngưỡng phân loại phải giảm dần: Rất phù hợp > Phù hợp > Tạm được.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error('Dữ liệu chưa hợp lệ', 'Vui lòng kiểm tra lại các trường được đánh dấu.');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiRequest('/api/admin/matching-config', {
        method: 'POST',
        body: {
          weights: {
            skill: Number(weights.skill),
            major: Number(weights.major),
            level: Number(weights.level),
            workMode: Number(weights.workMode),
            location: Number(weights.location),
            portfolio: Number(weights.portfolio),
          },
          thresholds: { veryHigh, good, fair },
        },
      });
      toast.success('Đã lưu cấu hình Matching', 'Phiên bản cấu hình mới đã được áp dụng cho toàn hệ thống.');
      setErrors({});
      router.refresh();
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.';
      if (error instanceof ApiRequestError && error.fields) setErrors(error.fields);
      toast.error('Lưu cấu hình thất bại', message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATION.page, ease: EASE_OUT }}
      className="flex flex-col gap-5"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-h3 font-semibold text-text-primary">Cấu hình Matching</h2>
        <p className="text-body-sm text-text-secondary">
          Điều chỉnh trọng số 6 tiêu chí và ngưỡng phân loại mức phù hợp. Mỗi lần lưu tạo một phiên bản mới.
        </p>
        <p className="text-body-sm text-text-tertiary">
          Phiên bản đang áp dụng: v{config.version} · Cập nhật lúc {formatAdminDateTime(config.createdAt)}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card padding="lg" className="lg:col-span-2">
          <CardHeader className="mb-4">
            <CardTitle className="flex items-center gap-2">
              <SlidersHorizontal className="h-5 w-5 text-primary-700" aria-hidden="true" />
              Trọng số tiêu chí
            </CardTitle>
            <CardDescription>
              Mỗi trọng số nằm trong khoảng 0–100. Tổng trọng số của 6 tiêu chí bắt buộc bằng 100%.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {WEIGHT_FIELDS.map((field) => (
              <Input
                key={field.key}
                type="number"
                min={0}
                max={100}
                step={1}
                label={field.label}
                hint={field.description}
                value={weights[field.key]}
                error={errors[`weights.${field.key}`]}
                onChange={(event) => {
                  setWeights((prev) => ({ ...prev, [field.key]: event.target.value }));
                  if (errors[`weights.${field.key}`]) {
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next[`weights.${field.key}`];
                      return next;
                    });
                  }
                }}
              />
            ))}
          </CardContent>
        </Card>

        <Card padding="lg">
          <CardHeader className="mb-4">
            <CardTitle>Tổng trọng số</CardTitle>
            <CardDescription>Tổng của 6 tiêu chí phải bằng đúng 100%.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div
              className={cn(
                'flex flex-col items-center justify-center gap-1 rounded-lg border p-5',
                totalValid ? 'border-success/30 bg-success-bg' : 'border-error/30 bg-error-bg',
              )}
            >
              <span className={cn('text-h2 font-bold', totalValid ? 'text-success' : 'text-error')}>
                {totalWeight}
                <span className="text-h4">%</span>
              </span>
              <span className="text-body-sm text-text-secondary">
                {totalValid ? 'Tổng trọng số hợp lệ' : 'Tổng trọng số phải bằng 100%'}
              </span>
            </div>
            {errors.weights ? <p className="text-body-sm text-error">{errors.weights}</p> : null}
            <div className="flex flex-col gap-1.5">
              {WEIGHT_FIELDS.map((field) => (
                <div key={field.key} className="flex items-center justify-between gap-2 text-body-sm">
                  <span className="text-text-secondary">{field.label}</span>
                  <span className="font-medium text-text-primary">{Number(weights[field.key]) || 0}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card padding="lg">
        <CardHeader className="mb-4">
          <CardTitle>Ngưỡng phân loại mức phù hợp</CardTitle>
          <CardDescription>
            Thang điểm Matching từ 0–100. Ngưỡng phải giảm dần: Rất phù hợp &gt; Phù hợp &gt; Tạm được.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {THRESHOLD_FIELDS.map((field) => (
            <Input
              key={field.key}
              type="number"
              min={0}
              max={100}
              step={1}
              label={field.label}
              hint={field.description}
              value={thresholds[field.key]}
              error={errors[`thresholds.${field.key}`]}
              onChange={(event) => {
                setThresholds((prev) => ({ ...prev, [field.key]: event.target.value }));
                if (errors[`thresholds.${field.key}`]) {
                  setErrors((prev) => {
                    const next = { ...prev };
                    delete next[`thresholds.${field.key}`];
                    return next;
                  });
                }
              }}
            />
          ))}
          {errors.thresholds ? (
            <p className="text-body-sm text-error sm:col-span-3">{errors.thresholds}</p>
          ) : null}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button
          variant="outline"
          leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
          onClick={resetToConfig}
          disabled={isSubmitting}
        >
          Khôi phục giá trị hiện tại
        </Button>
        <Button leftIcon={<Save className="h-4 w-4" aria-hidden="true" />} isLoading={isSubmitting} onClick={handleSave}>
          Lưu cấu hình mới
        </Button>
      </div>
    </motion.div>
  );
}
