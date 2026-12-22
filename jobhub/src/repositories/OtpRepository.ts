import { Op } from 'sequelize';
import { EmailOtpChallenge } from '@/models';
import type { OtpPurpose } from '@/types/enums';

/**
 * Repository cho bảng `email_otp_challenges` — OTP xác thực email / đặt lại mật khẩu.
 * OTP chỉ lưu dạng băm, dùng một lần.
 */

export interface CreateOtpChallengeInput {
  userId: number;
  email: string;
  purpose: OtpPurpose;
  otpHash: string;
  expiresAt: Date;
  maxAttempts: number;
  lastSentAt: Date;
  requestIp?: string | null;
}

export class OtpRepository {
  /** OTP còn hiệu lực gần nhất: chưa dùng, chưa hết hạn. */
  static findActive(userId: number, purpose: OtpPurpose, now: Date): Promise<EmailOtpChallenge | null> {
    return EmailOtpChallenge.findOne({
      where: {
        userId,
        purpose,
        consumedAt: null,
        expiresAt: { [Op.gt]: now },
      },
      order: [['id', 'DESC']],
    });
  }

  static create(input: CreateOtpChallengeInput): Promise<EmailOtpChallenge> {
    return EmailOtpChallenge.create({
      userId: input.userId,
      email: input.email,
      purpose: input.purpose,
      otpHash: input.otpHash,
      expiresAt: input.expiresAt,
      maxAttempts: input.maxAttempts,
      lastSentAt: input.lastSentAt,
      requestIp: input.requestIp ?? null,
    });
  }

  /** Vô hiệu hóa (đánh dấu đã dùng) mọi OTP cũ cùng purpose của người dùng. */
  static async invalidateActive(userId: number, purpose: OtpPurpose, at: Date): Promise<void> {
    await EmailOtpChallenge.update(
      { consumedAt: at },
      { where: { userId, purpose, consumedAt: null } },
    );
  }

  static async incrementAttempts(id: number): Promise<void> {
    await EmailOtpChallenge.increment('attempts', { where: { id } });
  }

  /** Cập nhật OTP mới khi người dùng yêu cầu gửi lại (giữ nguyên bản ghi, tăng resend_count). */
  static async refreshOtp(
    id: number,
    data: { otpHash: string; expiresAt: Date; lastSentAt: Date },
  ): Promise<void> {
    await EmailOtpChallenge.update(
      {
        otpHash: data.otpHash,
        expiresAt: data.expiresAt,
        lastSentAt: data.lastSentAt,
        attempts: 0,
      },
      { where: { id } },
    );
    await EmailOtpChallenge.increment('resendCount', { where: { id } });
  }

  static async markVerified(id: number, at: Date): Promise<void> {
    await EmailOtpChallenge.update({ verifiedAt: at }, { where: { id } });
  }

  static async consume(id: number, at: Date): Promise<void> {
    await EmailOtpChallenge.update({ consumedAt: at }, { where: { id } });
  }
}
