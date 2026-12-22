import { StudentProfile } from '@/models';
import type { Transaction } from 'sequelize';
import type { ProfileVisibility } from '@/types/enums';

/**
 * Repository cho bảng `student_profiles` (T04.1) — khóa chính là `user_id`.
 */

export interface UpsertStudentProfileInput {
  headline: string | null;
  bio: string | null;
  address: string | null;
  province: string | null;
  desiredPosition: string | null;
  desiredSalaryMin: number | null;
  desiredSalaryMax: number | null;
  salaryCurrency: string;
  profileVisibility: ProfileVisibility;
}

/** DECIMAL lưu dạng chuỗi để giữ đúng kiểu dữ liệu của model. */
function toDecimal(value: number | null): string | null {
  return value === null ? null : value.toFixed(2);
}

export class StudentProfileRepository {
  static findByUserId(userId: number): Promise<StudentProfile | null> {
    return StudentProfile.findByPk(userId);
  }

  /** Tạo mới hoặc cập nhật hồ sơ theo khóa chính `user_id`. */
  static async upsert(
    userId: number,
    input: UpsertStudentProfileInput,
    transaction?: Transaction,
  ): Promise<StudentProfile> {
    const [profile] = await StudentProfile.upsert(
      {
        userId,
        headline: input.headline,
        bio: input.bio,
        address: input.address,
        province: input.province,
        desiredPosition: input.desiredPosition,
        desiredSalaryMin: toDecimal(input.desiredSalaryMin),
        desiredSalaryMax: toDecimal(input.desiredSalaryMax),
        salaryCurrency: input.salaryCurrency,
        profileVisibility: input.profileVisibility,
      },
      { transaction },
    );

    return profile;
  }
}
