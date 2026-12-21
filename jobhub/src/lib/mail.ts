import nodemailer, { type Transporter } from 'nodemailer';
import { env } from './env';

/**
 * Dịch vụ gửi email qua SMTP (dùng cho OTP xác thực email / đặt lại mật khẩu).
 */
export const mailTransporter: Transporter = nodemailer.createTransport({
  host: env.smtp.host,
  port: env.smtp.port,
  secure: env.smtp.port === 465,
  auth: {
    user: env.smtp.user,
    pass: env.smtp.password,
  },
});

export type SendMailInput = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export async function sendMail({ to, subject, html, text }: SendMailInput) {
  return mailTransporter.sendMail({
    from: env.smtp.user,
    to,
    subject,
    html,
    text,
  });
}

export type MailStatus = {
  ok: boolean;
  message?: string;
};

/** Kiểm tra kết nối SMTP, luôn trả về kết quả thay vì ném lỗi. */
export async function verifyMailConnection(): Promise<MailStatus> {
  try {
    await mailTransporter.verify();
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : 'Không xác thực được kết nối SMTP',
    };
  }
}
