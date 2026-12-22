import { ApiError } from '@/lib/http';
import { hasErrors, validateProfileInput } from '@/lib/validation';
import { StudentProfileRepository, UserRepository } from '@/repositories';
import { toProfileUserDto, toStudentProfileDto } from './profileMappers';
import type { ProfileDetailDto } from '@/types/profile';

/**
 * Nghiệp vụ hồ sơ cá nhân sinh viên (T04.1 / UC03):
 * đọc & cập nhật `student_profiles` cùng `full_name/phone/avatar_url` trên `users`.
 * BR02: chỉ chủ hồ sơ được sửa — userId luôn lấy từ phiên đăng nhập.
 */
export class ProfileService {
  static async getDetail(userId: number): Promise<ProfileDetailDto> {
    const user = await UserRepository.findById(userId);
    if (!user) {
      throw new ApiError(404, 'Không tìm thấy người dùng.');
    }

    const profile = await StudentProfileRepository.findByUserId(userId);
    return { user: toProfileUserDto(user), profile: toStudentProfileDto(profile) };
  }

  static async updateProfile(
    userId: number,
    input: Record<string, unknown>,
  ): Promise<ProfileDetailDto> {
    const { values, errors } = validateProfileInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu hồ sơ không hợp lệ.', errors);
    }

    // `avatarUrl` do controller chuẩn hoá sau khi lưu tệp tải lên (nếu có).
    let avatarUrl: string | null | undefined;
    if (typeof input.avatarUrl === 'string') {
      avatarUrl = input.avatarUrl;
    } else if (input.avatarUrl === null) {
      avatarUrl = null;
    }

    await UserRepository.updateProfileInfo(userId, {
      fullName: values.fullName,
      phone: values.phone,
      avatarUrl,
    });

    await StudentProfileRepository.upsert(userId, {
      headline: values.headline,
      bio: values.bio,
      address: values.address,
      province: values.province,
      desiredPosition: values.desiredPosition,
      desiredSalaryMin: values.desiredSalaryMin,
      desiredSalaryMax: values.desiredSalaryMax,
      salaryCurrency: values.salaryCurrency,
      profileVisibility: values.profileVisibility,
    });

    return ProfileService.getDetail(userId);
  }
}
