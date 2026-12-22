import { sendMail } from '@/lib/mail';
import { env } from '@/lib/env';
import { ApiError } from '@/lib/http';
import { generateOtpCode } from '@/lib/jwt';
import { hashOtp, verifyOtp } from '@/lib/password';
import { OtpRepository } from '@/repositories';
import type { EmailOtpChallenge, User } from '@/models';
import type { OtpPurpose } from '@/types/enums';
import type { RequestContext } from '@/types/auth';

/**
 * Nghiệp vụ OTP dùng chung cho xác thực email và đặt lại mật khẩu.
 * Quy tắc: OTP chỉ lưu dạng băm, dùng một lần, có thời hạn, giới hạn số lần nhập sai và số lần gửi lại
 * (pttk-csdl.md mục 4.1/4.3 và quy tắc dữ liệu #5).
 */

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

function buildOtpEmail(purpose: OtpPurpose, code: string) {
  const title =
    purpose === 'EMAIL_VERIFICATION' ? 'Xác thực email của bạn' : 'Đặt lại mật khẩu';
  const intro =
    purpose === 'EMAIL_VERIFICATION'
      ? 'Cảm ơn bạn đã đăng ký tài khoản tại Student Career Connect. Vui lòng dùng mã dưới đây để xác thực email.'
      : 'Bạn (hoặc ai đó) vừa yêu cầu đặt lại mật khẩu. Vui lòng dùng mã dưới đây để tiếp tục. Nếu không phải bạn, hãy bỏ qua email này.';

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#1f2937">
      <h2 style="color:#0f766e;margin:0 0 12px">${title}</h2>
      <p style="line-height:1.6;margin:0 0 16px">${intro}</p>
      <p style="font-size:32px;font-weight:700;letter-spacing:8px;margin:0 0 16px">${code}</p>
      <p style="line-height:1.6;margin:0 0 8px">Mã có hiệu lực trong ${env.otp.ttlMinutes} phút.</p>
      <p style="color:#6b7280;font-size:13px;margin:0">Vì lý do bảo mật, tuyệt đối không chia sẻ mã này với bất kỳ ai.</p>
    </div>
  `.trim();

  const text = `${title}\n\n${intro}\n\nMã xác thực: ${code}\nMã có hiệu lực trong ${env.otp.ttlMinutes} phút.`;

  return {
    subject: purpose === 'EMAIL_VERIFICATION' ? 'Mã xác thực email - Student Career Connect' : 'Mã đặt lại mật khẩu - Student Career Connect',
    html,
    text,
  };
}

async function sendOtpEmail(to: string, purpose: OtpPurpose, code: string): Promise<void> {
  try {
    await sendMail({ to, ...buildOtpEmail(purpose, code) });
  } catch (error) {
    console.error('[otp] Không gửi được email OTP:', error);
    throw new ApiError(502, 'Không thể gửi email mã xác thực. Vui lòng thử lại sau.');
  }
}

export class OtpService {
  /** Phát hành OTP mới, vô hiệu hóa mọi OTP cũ cùng purpose rồi gửi email. */
  static async issueOtp(user: User, purpose: OtpPurpose, context: RequestContext): Promise<void> {
    const now = new Date();
    await OtpRepository.invalidateActive(user.id, purpose, now);

    const code = generateOtpCode();
    const otpHash = await hashOtp(code);

    await OtpRepository.create({
      userId: user.id,
      email: user.email,
      purpose,
      otpHash,
      expiresAt: addMinutes(now, env.otp.ttlMinutes),
      maxAttempts: env.otp.maxAttempts,
      lastSentAt: now,
      requestIp: context.ipAddress ?? null,
    });

    await sendOtpEmail(user.email, purpose, code);
  }

  /** Gửi lại OTP cho challenge đang hiệu lực, có kiểm soát thời gian chờ và số lần gửi lại. */
  static async resendOtp(user: User, purpose: OtpPurpose, context: RequestContext): Promise<void> {
    const now = new Date();
    const challenge = await OtpRepository.findActive(user.id, purpose, now);

    if (!challenge) {
      await OtpService.issueOtp(user, purpose, context);
      return;
    }

    const elapsedSeconds = (now.getTime() - new Date(challenge.lastSentAt).getTime()) / 1000;
    if (elapsedSeconds < env.otp.resendCooldownSeconds) {
      const waitSeconds = Math.ceil(env.otp.resendCooldownSeconds - elapsedSeconds);
      throw new ApiError(429, `Vui lòng chờ ${waitSeconds} giây trước khi yêu cầu gửi lại mã.`);
    }

    if (challenge.resendCount >= env.otp.maxResend) {
      throw new ApiError(429, 'Bạn đã yêu cầu gửi lại mã quá nhiều lần. Vui lòng thử lại sau.');
    }

    const code = generateOtpCode();
    const otpHash = await hashOtp(code);

    await OtpRepository.refreshOtp(challenge.id, {
      otpHash,
      expiresAt: addMinutes(now, env.otp.ttlMinutes),
      lastSentAt: now,
    });

    await sendOtpEmail(user.email, purpose, code);
  }

  /**
   * Xác thực OTP đang hiệu lực. Ném ApiError khi sai/hết hạn/quá số lần.
   * Trả về challenge đã đánh dấu `verified_at` để tầng gọi xử lý tiếp và đánh dấu `consumed_at`.
   */
  static async verifyOtp(user: User, purpose: OtpPurpose, code: string): Promise<EmailOtpChallenge> {
    const now = new Date();
    const challenge = await OtpRepository.findActive(user.id, purpose, now);

    if (!challenge) {
      throw new ApiError(400, 'Mã xác thực không hợp lệ hoặc đã hết hạn.');
    }

    if (challenge.attempts >= challenge.maxAttempts) {
      await OtpRepository.consume(challenge.id, now);
      throw new ApiError(429, 'Bạn đã nhập sai quá số lần cho phép. Vui lòng yêu cầu mã mới.');
    }

    const matched = await verifyOtp(code, challenge.otpHash);
    if (!matched) {
      await OtpRepository.incrementAttempts(challenge.id);
      throw new ApiError(400, 'Mã xác thực không đúng.');
    }

    await OtpRepository.markVerified(challenge.id, now);
    return challenge;
  }

  /** Đánh dấu OTP đã dùng (không thể dùng lại). */
  static async consume(challengeId: number): Promise<void> {
    await OtpRepository.consume(challengeId, new Date());
  }
}
