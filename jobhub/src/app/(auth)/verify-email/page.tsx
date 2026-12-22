'use client';

import { Suspense, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Mail, ShieldCheck } from 'lucide-react';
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
import { hasErrors, validateEmailInput, validateVerifyEmailInput, type FieldErrors } from '@/lib/validation';

/** Nhập mã OTP để xác thực email → kích hoạt tài khoản ACTIVE (T03.1). */
function VerifyEmailForm() {
  const router = useRouter();
  const toast = useToast();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState(searchParams.get('email') ?? '');
  const [code, setCode] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { values, errors: validationErrors } = validateVerifyEmailInput({ email, code });
    setErrors(validationErrors);
    if (hasErrors(validationErrors)) return;

    setSubmitting(true);
    try {
      await apiRequest('/api/verify-email', { method: 'POST', body: values });
      toast.success('Xác thực thành công', 'Tài khoản của bạn đã được kích hoạt. Hãy đăng nhập để tiếp tục.');
      router.push('/login');
    } catch (error) {
      if (error instanceof ApiRequestError) {
        if (error.fields) setErrors(error.fields);
        toast.error('Xác thực thất bại', error.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    const { values, errors: validationErrors } = validateEmailInput({ email });
    setErrors((prev) => ({ ...prev, email: validationErrors.email ?? '' }));
    if (hasErrors(validationErrors)) return;

    setResending(true);
    try {
      await apiRequest('/api/resend-otp', { method: 'POST', body: values });
      toast.success('Đã gửi lại mã', 'Vui lòng kiểm tra hộp thư để nhận mã xác thực mới.');
    } catch (error) {
      if (error instanceof ApiRequestError) {
        toast.error('Không thể gửi lại mã', error.message);
      }
    } finally {
      setResending(false);
    }
  }

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible">
      <Card padding="lg">
        <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <CardHeader>
          <CardTitle>Xác thực email</CardTitle>
          <CardDescription>
            Chúng tôi đã gửi mã xác thực gồm 6 chữ số tới email của bạn. Nhập mã bên dưới để kích hoạt tài khoản.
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
            hint="Mã có hiệu lực trong 10 phút."
            required
          />

          <Button type="submit" variant="primary" size="lg" fullWidth isLoading={submitting}>
            Xác thực tài khoản
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="md"
            fullWidth
            isLoading={resending}
            onClick={handleResend}
          >
            Gửi lại mã xác thực
          </Button>
        </form>

        <CardFooter className="justify-center text-body-sm text-text-secondary">
          <span>
            Đã xác thực?{' '}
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

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailForm />
    </Suspense>
  );
}
