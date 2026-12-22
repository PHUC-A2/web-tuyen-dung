'use client';

import { Suspense, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { KeyRound, Mail } from 'lucide-react';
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
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { fadeInUp } from '@/lib/motion';
import { hasErrors, validateResetPasswordInput, type FieldErrors } from '@/lib/validation';

/** T03.3 — Đặt lại mật khẩu bằng OTP đã xác thực; thu hồi mọi phiên cũ sau khi thành công. */
function ResetPasswordForm() {
  const router = useRouter();
  const toast = useToast();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState(searchParams.get('email') ?? '');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { values, errors: validationErrors } = validateResetPasswordInput({
      email,
      code,
      newPassword,
      confirmPassword,
    });
    setErrors(validationErrors);
    if (hasErrors(validationErrors)) return;

    setSubmitting(true);
    try {
      await apiRequest('/api/reset-password', { method: 'POST', body: values });
      toast.success('Đặt lại mật khẩu thành công', 'Bạn có thể đăng nhập bằng mật khẩu mới.');
      router.push('/login');
    } catch (error) {
      if (error instanceof ApiRequestError) {
        if (error.fields) setErrors(error.fields);
        toast.error('Đặt lại mật khẩu thất bại', error.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible">
      <Card padding="lg">
        <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
          <KeyRound className="h-6 w-6" aria-hidden="true" />
        </div>
        <CardHeader>
          <CardTitle>Đặt lại mật khẩu</CardTitle>
          <CardDescription>
            Nhập mã xác thực đã nhận qua email và mật khẩu mới cho tài khoản của bạn.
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

          <Input
            label="Mã xác thực (OTP)"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="Nhập 6 chữ số"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
            error={errors.code}
            required
          />

          <PasswordInput
            label="Mật khẩu mới"
            autoComplete="new-password"
            placeholder="Tối thiểu 8 ký tự, gồm chữ và số"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            error={errors.newPassword}
            required
          />

          <PasswordInput
            label="Xác nhận mật khẩu mới"
            autoComplete="new-password"
            placeholder="Nhập lại mật khẩu mới"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            error={errors.confirmPassword}
            required
          />

          <Button type="submit" variant="primary" size="lg" fullWidth isLoading={submitting}>
            Đặt lại mật khẩu
          </Button>
        </form>

        <CardFooter className="justify-center text-body-sm text-text-secondary">
          <span>
            Nhớ ra mật khẩu?{' '}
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

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
