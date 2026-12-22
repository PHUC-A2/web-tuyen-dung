'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Mail, User } from 'lucide-react';
import {
  Button,
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  PasswordInput,
  Select,
  useToast,
  type SelectOption,
} from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { fadeInUp } from '@/lib/motion';
import { hasErrors, validateRegisterInput, type FieldErrors } from '@/lib/validation';
import type { UserRole } from '@/types/enums';

const ROLE_OPTIONS: SelectOption[] = [
  { label: 'Sinh viên / Ứng viên tìm việc', value: 'STUDENT' },
  { label: 'Nhà tuyển dụng', value: 'EMPLOYER' },
];

/** UC01 — Đăng ký tài khoản (chỉ STUDENT/EMPLOYER); tài khoản tạo ở trạng thái PENDING_EMAIL. */
export default function RegisterPage() {
  const router = useRouter();
  const toast = useToast();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<UserRole>('STUDENT');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { values, errors: validationErrors } = validateRegisterInput({
      fullName,
      email,
      password,
      confirmPassword,
      role,
    });
    setErrors(validationErrors);
    if (hasErrors(validationErrors)) return;

    setSubmitting(true);
    try {
      await apiRequest('/api/register', { method: 'POST', body: values });
      toast.success('Đăng ký thành công', 'Vui lòng kiểm tra email để lấy mã xác thực gồm 6 chữ số.');
      router.push(`/verify-email?email=${encodeURIComponent(values.email)}`);
    } catch (error) {
      if (error instanceof ApiRequestError) {
        if (error.fields) setErrors(error.fields);
        toast.error('Đăng ký thất bại', error.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible">
      <Card padding="lg">
        <CardHeader>
          <CardTitle>Tạo tài khoản</CardTitle>
          <CardDescription>Chỉ mất một phút để bắt đầu kết nối với cơ hội nghề nghiệp.</CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
          <Input
            label="Họ và tên"
            autoComplete="name"
            placeholder="Nguyễn Minh Anh"
            leftIcon={<User className="h-[18px] w-[18px]" aria-hidden="true" />}
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            error={errors.fullName}
            required
          />

          <Input
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="ban@example.com"
            leftIcon={<Mail className="h-[18px] w-[18px]" aria-hidden="true" />}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={errors.email}
            required
          />

          <Select
            label="Loại tài khoản"
            placeholder="Chọn loại tài khoản"
            options={ROLE_OPTIONS}
            value={role}
            onChange={(event) => setRole(event.target.value as UserRole)}
            error={errors.role}
            required
          />

          <PasswordInput
            label="Mật khẩu"
            autoComplete="new-password"
            placeholder="Tối thiểu 8 ký tự, gồm chữ và số"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={errors.password}
            hint="Mật khẩu phải có ít nhất 8 ký tự và bao gồm cả chữ lẫn số."
            required
          />

          <PasswordInput
            label="Xác nhận mật khẩu"
            autoComplete="new-password"
            placeholder="Nhập lại mật khẩu"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            error={errors.confirmPassword}
            required
          />

          <Button type="submit" variant="primary" size="lg" fullWidth isLoading={submitting}>
            Đăng ký
          </Button>
        </form>

        <CardFooter className="justify-center text-body-sm text-text-secondary">
          <span>
            Đã có tài khoản?{' '}
            <Link
              href="/login"
              className="font-semibold text-text-link transition-colors duration-150 ease-out hover:text-text-link-hover hover:underline underline-offset-4"
            >
              Đăng nhập
            </Link>
          </span>
        </CardFooter>
      </Card>
    </motion.div>
  );
}
