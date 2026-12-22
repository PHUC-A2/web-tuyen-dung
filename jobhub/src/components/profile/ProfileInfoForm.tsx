'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Save, Upload } from 'lucide-react';
import {
  Avatar,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  Select,
  Textarea,
  useToast,
} from '@/components/ui';
import { PROFILE_VISIBILITY_LABELS } from './labels';
import { ApiRequestError, apiRequest, type ApiFieldErrors } from '@/lib/api-client';
import { PROFILE_VISIBILITIES, type ProfileVisibility } from '@/types/enums';
import type { ProfileDetailDto } from '@/types/profile';

const VISIBILITY_OPTIONS = PROFILE_VISIBILITIES.map((value) => ({
  value,
  label: PROFILE_VISIBILITY_LABELS[value],
}));

function toInput(value: number | null): string {
  return value === null ? '' : String(value);
}

/** Biểu mẫu hồ sơ cá nhân sinh viên (T04.1 / UC03). */
export function ProfileInfoForm({ initial }: { initial: ProfileDetailDto }) {
  const toast = useToast();
  const [detail, setDetail] = useState(initial);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(initial.user.avatarUrl);
  const [isSaving, setIsSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<ApiFieldErrors>({});

  const profile = detail.profile;
  const [form, setForm] = useState({
    fullName: detail.user.fullName,
    phone: detail.user.phone ?? '',
    headline: profile?.headline ?? '',
    bio: profile?.bio ?? '',
    address: profile?.address ?? '',
    province: profile?.province ?? '',
    desiredPosition: profile?.desiredPosition ?? '',
    desiredSalaryMin: toInput(profile?.desiredSalaryMin ?? null),
    desiredSalaryMax: toInput(profile?.desiredSalaryMax ?? null),
    salaryCurrency: profile?.salaryCurrency ?? 'VND',
    profileVisibility: profile?.profileVisibility ?? ('EMPLOYERS' as ProfileVisibility),
  });

  function setField(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setAvatarFile(file);
    if (file) {
      setAvatarPreview(URL.createObjectURL(file));
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    setFieldErrors({});

    const formData = new FormData();
    Object.entries(form).forEach(([key, value]) => formData.append(key, value));
    if (avatarFile) formData.append('avatar', avatarFile);

    try {
      const updated = await apiRequest<ProfileDetailDto>('/api/profile', {
        method: 'PUT',
        body: formData,
      });
      setDetail(updated);
      setAvatarPreview(updated.user.avatarUrl);
      setAvatarFile(null);
      toast.success('Đã lưu hồ sơ', 'Thông tin cá nhân của bạn đã được cập nhật.');
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setFieldErrors(error.fields ?? {});
        toast.error('Không lưu được hồ sơ', error.message);
      } else {
        toast.error('Không lưu được hồ sơ', 'Đã xảy ra lỗi. Vui lòng thử lại.');
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Ảnh đại diện</CardTitle>
          <CardDescription>Chỉ nhận ảnh JPG, PNG hoặc WEBP, dung lượng tối đa 2MB.</CardDescription>
        </CardHeader>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Avatar size="xl" src={avatarPreview} name={detail.user.fullName} />
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border-strong bg-surface px-4 py-2.5 text-body font-semibold text-primary-700 transition-colors duration-150 ease-out hover:bg-primary-50">
            <Upload className="h-4 w-4" aria-hidden="true" />
            Chọn ảnh
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleAvatarChange} className="sr-only" />
          </label>
          {fieldErrors.avatar ? <p className="text-body-sm text-error">{fieldErrors.avatar}</p> : null}
          {fieldErrors.avatarUrl ? <p className="text-body-sm text-error">{fieldErrors.avatarUrl}</p> : null}
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Thông tin cơ bản</CardTitle>
          <CardDescription>Email dùng để đăng nhập, không thể thay đổi tại đây.</CardDescription>
        </CardHeader>
        <CardContent className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Họ và tên" required value={form.fullName} error={fieldErrors.fullName}
            onChange={(event) => setField('fullName', event.target.value)} />
          <Input label="Email" value={detail.user.email} disabled />
          <Input label="Số điện thoại" value={form.phone} error={fieldErrors.phone}
            placeholder="Ví dụ: 0901234567" onChange={(event) => setField('phone', event.target.value)} />
          <Input label="Tiêu đề hồ sơ" value={form.headline} error={fieldErrors.headline}
            placeholder="Ví dụ: Sinh viên năm 3 Công nghệ thông tin"
            onChange={(event) => setField('headline', event.target.value)} />
          <Textarea label="Giới thiệu bản thân" containerClassName="sm:col-span-2"
            value={form.bio} error={fieldErrors.bio}
            onChange={(event) => setField('bio', event.target.value)} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Định hướng nghề nghiệp</CardTitle>
          <CardDescription>Dùng để gợi ý việc làm phù hợp với bạn.</CardDescription>
        </CardHeader>
        <CardContent className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Địa chỉ" value={form.address} error={fieldErrors.address}
            onChange={(event) => setField('address', event.target.value)} />
          <Input label="Tỉnh/Thành phố" value={form.province} error={fieldErrors.province}
            onChange={(event) => setField('province', event.target.value)} />
          <Input label="Vị trí mong muốn" value={form.desiredPosition} error={fieldErrors.desiredPosition}
            onChange={(event) => setField('desiredPosition', event.target.value)} />
          <Input label="Đơn vị tiền tệ" value={form.salaryCurrency} error={fieldErrors.salaryCurrency}
            hint="Mã 3 ký tự, ví dụ VND" maxLength={3}
            onChange={(event) => setField('salaryCurrency', event.target.value.toUpperCase())} />
          <Input label="Lương mong muốn tối thiểu" type="number" min={0}
            value={form.desiredSalaryMin} error={fieldErrors.desiredSalaryMin}
            onChange={(event) => setField('desiredSalaryMin', event.target.value)} />
          <Input label="Lương mong muốn tối đa" type="number" min={0}
            value={form.desiredSalaryMax} error={fieldErrors.desiredSalaryMax}
            onChange={(event) => setField('desiredSalaryMax', event.target.value)} />
          <Select label="Chế độ hiển thị hồ sơ" options={VISIBILITY_OPTIONS}
            value={form.profileVisibility} error={fieldErrors.profileVisibility}
            onChange={(event) => setField('profileVisibility', event.target.value)} />
        </CardContent>
        <CardFooter>
          <Button type="submit" isLoading={isSaving} leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}>
            Lưu hồ sơ
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
