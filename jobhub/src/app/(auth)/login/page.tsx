'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Mail } from 'lucide-react';
import {
  Button,
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  PasswordInput,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/components/shared';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { dashboardPathForRole } from '@/lib/auth-nav';
import { fadeInUp } from '@/lib/motion';
import { hasErrors, validateLoginInput, type FieldErrors } from '@/lib/validation';
import type { PublicUser } from '@/types/auth';

/** UC02 — Đăng nhập bằng email/mật khẩu; điều hướng theo vai trò sau khi thành công. */
export default function LoginPage() {
  const router = useRouter();
  const toast = useToast();
  const { refresh } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { values, errors: validationErrors } = validateLoginInput({ email, password });
    setErrors(validationErrors);
    if (hasErrors(validationErrors)) return;

    setSubmitting(true);
    try {
      const data = await apiRequest<{ user: PublicUser }>('/api/login', {
        method: 'POST',
        body: values,
      });
      await refresh();
      toast.success('Đăng nhập thành công', `Chào mừng ${data.user.fullName} quay trở lại!`);
      router.push(dashboardPathForRole(data.user.role));
    } catch (error) {
      if (error instanceof ApiRequestError) {
        if (error.fields) setErrors(error.fields);
        toast.error('Đăng nhập thất bại', error.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible">
      <Card padding="lg">
        <CardHeader>
          <CardTitle>Đăng nhập</CardTitle>
          <CardDescription>
            Tiếp tục hành trình nghề nghiệp của bạn cùng Student Career Connect.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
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

          <PasswordInput
            label="Mật khẩu"
            autoComplete="current-password"
            placeholder="Nhập mật khẩu"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={errors.password}
            required
          />

          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="text-body-sm font-medium text-text-link transition-colors duration-150 ease-out hover:text-text-link-hover hover:underline underline-offset-4"
            >
              Quên mật khẩu?
            </Link>
          </div>

          <Button type="submit" variant="primary" size="lg" fullWidth isLoading={submitting}>
            Đăng nhập
          </Button>
        </form>

        <CardFooter className="justify-center text-body-sm text-text-secondary">
          <span>
            Chưa có tài khoản?{' '}
            <Link
              href="/register"
              className="font-semibold text-text-link transition-colors duration-150 ease-out hover:text-text-link-hover hover:underline underline-offset-4"
            >
              Đăng ký ngay
            </Link>
          </span>
        </CardFooter>
      </Card>
    </motion.div>
  );
}
