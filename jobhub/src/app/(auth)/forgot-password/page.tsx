'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
  useToast,
} from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { fadeInUp } from '@/lib/motion';
import { hasErrors, validateEmailInput, type FieldErrors } from '@/lib/validation';

/**
 * T03.3 — Yêu cầu đặt lại mật khẩu: gửi OTP PASSWORD_RESET qua email.
 * Luôn phản hồi trung lập để không tiết lộ email có tồn tại hay không.
 */
export default function ForgotPasswordPage() {
  const router = useRouter();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { values, errors: validationErrors } = validateEmailInput({ email });
    setErrors(validationErrors);
    if (hasErrors(validationErrors)) return;

    setSubmitting(true);
    try {
      await apiRequest('/api/forgot-password', { method: 'POST', body: values });
      toast.success('Đã gửi mã đặt lại mật khẩu', 'Vui lòng kiểm tra email để nhận mã xác thực gồm 6 chữ số.');
      router.push(`/reset-password?email=${encodeURIComponent(values.email)}`);
    } catch (error) {
      if (error instanceof ApiRequestError) {
        if (error.fields) setErrors(error.fields);
        toast.error('Không thể gửi yêu cầu', error.message);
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
          <CardTitle>Quên mật khẩu</CardTitle>
          <CardDescription>
            Nhập email đã đăng ký, chúng tôi sẽ gửi mã xác thực để bạn đặt lại mật khẩu mới.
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

          <Button type="submit" variant="primary" size="lg" fullWidth isLoading={submitting}>
            Gửi mã đặt lại mật khẩu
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
