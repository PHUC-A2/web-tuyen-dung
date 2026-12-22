import { describe, expect, it } from 'vitest';
import {
  hasErrors,
  isValidUrl,
  validateAdminAuditLogListQuery,
  validateAdminCatalogListQuery,
  validateAdminCompanyListQuery,
  validateAdminJobListQuery,
  validateAdminReportListQuery,
  validateAdminStatisticsQuery,
  validateAdminUserListQuery,
  validateAdminUserUpdateInput,
  validateApplicationInput,
  validateApplicationListQuery,
  validateApplicationStatusInput,
  validateCatalogInput,
  validateCatalogTypeParam,
  validateCompanyVerificationInput,
  validateEducationInput,
  validateExperienceInput,
  validateInvitationInput,
  validateInvitationListQuery,
  validateInvitationResponseInput,
  validateJobModerationInput,
  validateMatchingCandidateSuggestionQuery,
  validateMatchingConfigInput,
  validateMatchingSuggestionQuery,
  validateNotificationListQuery,
  validateProfileInput,
  validateProjectInput,
  validateReportHandleInput,
  validateSavedCandidateInput,
  validateSavedCandidateListQuery,
  validateStudentSkillInput,
  validateWorkModeInput,
  validateWorkPreferenceInput,
} from './validation';

/**
 * Unit test cho toàn bộ validator nghiệp vụ T04 (hồ sơ, học vấn) và T05 (kỹ năng,
 * kinh nghiệm, dự án, hình thức làm việc). Bao phủ case thành công, case biên và case lỗi.
 */

describe('T04.1 — validateProfileInput', () => {
  const base = {
    fullName: 'Nguyễn Văn A',
    profileVisibility: 'PUBLIC',
    salaryCurrency: 'VND',
  };

  it('chấp nhận hồ sơ hợp lệ', () => {
    const { errors } = validateProfileInput({ ...base, desiredSalaryMin: 5, desiredSalaryMax: 10 });
    expect(hasErrors(errors)).toBe(false);
  });

  it('bắt buộc họ tên', () => {
    const { errors } = validateProfileInput({ ...base, fullName: '   ' });
    expect(errors.fullName).toBe('Vui lòng nhập họ và tên.');
  });

  it('chặn số điện thoại sai định dạng', () => {
    const { errors } = validateProfileInput({ ...base, phone: 'abc' });
    expect(errors.phone).toBe('Số điện thoại không hợp lệ.');
  });

  it('chặn lương tối thiểu lớn hơn lương tối đa', () => {
    const { errors } = validateProfileInput({ ...base, desiredSalaryMin: 20, desiredSalaryMax: 10 });
    expect(errors.desiredSalaryMax).toBe(
      'Mức lương tối đa phải lớn hơn hoặc bằng mức lương tối thiểu.',
    );
  });

  it('chặn enum chế độ hiển thị không hợp lệ', () => {
    const { errors } = validateProfileInput({ ...base, profileVisibility: 'SECRET' });
    expect(errors.profileVisibility).toBe('Chế độ hiển thị hồ sơ không hợp lệ.');
  });

  it('chuẩn hoá visibility viết thường thành chữ hoa', () => {
    const { values } = validateProfileInput({ ...base, profileVisibility: 'private' });
    expect(values.profileVisibility).toBe('PRIVATE');
  });
});

describe('T04.2 — validateEducationInput', () => {
  it('chấp nhận học vấn hợp lệ', () => {
    const { values, errors } = validateEducationInput({
      universityId: 1,
      majorId: 2,
      startYear: 2019,
      endYear: 2024,
    });
    expect(hasErrors(errors)).toBe(false);
    expect(values.startYear).toBe(2019);
    expect(values.endYear).toBe(2024);
  });

  it('bắt buộc chọn trường và ngành', () => {
    const { errors } = validateEducationInput({ startYear: 2020, endYear: 2024 });
    expect(errors.universityId).toBe('Vui lòng chọn trường học.');
    expect(errors.majorId).toBe('Vui lòng chọn ngành học.');
  });

  it('chặn năm kết thúc nhỏ hơn năm bắt đầu', () => {
    const { errors } = validateEducationInput({
      universityId: 1,
      majorId: 2,
      startYear: 2022,
      endYear: 2020,
    });
    expect(errors.endYear).toBe('Năm kết thúc phải lớn hơn hoặc bằng năm bắt đầu.');
  });

  it('đang theo học thì bỏ qua năm kết thúc và không báo lỗi', () => {
    const { values, errors } = validateEducationInput({
      universityId: 1,
      majorId: 2,
      startYear: 2021,
      isCurrent: true,
    });
    expect(hasErrors(errors)).toBe(false);
    expect(values.isCurrent).toBe(true);
    expect(values.endYear).toBeNull();
  });

  it('không theo học mà thiếu năm kết thúc thì báo lỗi', () => {
    const { errors } = validateEducationInput({ universityId: 1, majorId: 2, startYear: 2021 });
    expect(errors.endYear).toBe('Vui lòng nhập năm kết thúc hoặc đánh dấu đang theo học.');
  });
});

describe('T05.1 — validateStudentSkillInput', () => {
  it('chấp nhận kỹ năng hợp lệ', () => {
    const { values, errors } = validateStudentSkillInput({
      skillId: 3,
      proficiency: 'ADVANCED',
      yearsExperience: 2,
    });
    expect(hasErrors(errors)).toBe(false);
    expect(values.proficiency).toBe('ADVANCED');
  });

  it('bắt buộc chọn kỹ năng', () => {
    const { errors } = validateStudentSkillInput({ proficiency: 'BEGINNER', yearsExperience: 0 });
    expect(errors.skillId).toBe('Vui lòng chọn kỹ năng.');
  });

  it('chặn trình độ không hợp lệ', () => {
    const { errors } = validateStudentSkillInput({
      skillId: 1,
      proficiency: 'GOD',
      yearsExperience: 1,
    });
    expect(errors.proficiency).toBe('Trình độ kỹ năng không hợp lệ.');
  });

  it('chặn số năm kinh nghiệm âm', () => {
    const { errors } = validateStudentSkillInput({
      skillId: 1,
      proficiency: 'BEGINNER',
      yearsExperience: -1,
    });
    expect(errors.yearsExperience).toBe('Số năm kinh nghiệm phải là số từ 0 đến 60.');
  });
});

describe('T05.2 — validateExperienceInput', () => {
  const base = {
    companyName: 'Công ty ABC',
    position: 'Thực tập sinh',
    employmentType: 'INTERNSHIP',
    startDate: '2023-01-01',
  };

  it('chấp nhận kinh nghiệm hợp lệ', () => {
    const { errors } = validateExperienceInput({ ...base, endDate: '2023-06-30' });
    expect(hasErrors(errors)).toBe(false);
  });

  it('chặn enum hình thức làm việc không hợp lệ', () => {
    const { errors } = validateExperienceInput({ ...base, employmentType: 'CONTRACT', endDate: '2023-06-30' });
    expect(errors.employmentType).toBe('Hình thức làm việc không hợp lệ.');
  });

  it('chặn ngày kết thúc nhỏ hơn ngày bắt đầu', () => {
    const { errors } = validateExperienceInput({ ...base, endDate: '2022-12-31' });
    expect(errors.endDate).toBe('Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.');
  });

  it('đang làm việc thì loại trừ end_date', () => {
    const { values, errors } = validateExperienceInput({ ...base, isCurrent: true });
    expect(hasErrors(errors)).toBe(false);
    expect(values.endDate).toBeNull();
    expect(values.isCurrent).toBe(true);
  });

  it('không đang làm việc mà thiếu ngày kết thúc thì báo lỗi', () => {
    const { errors } = validateExperienceInput(base);
    expect(errors.endDate).toBe('Vui lòng nhập ngày kết thúc hoặc đánh dấu đang làm việc.');
  });
});

describe('T05.3 — validateProjectInput', () => {
  it('chấp nhận dự án hợp lệ và loại bỏ kỹ năng trùng', () => {
    const { values, errors } = validateProjectInput({
      name: 'JobHub',
      githubUrl: 'https://github.com/example/jobhub',
      skillIds: [1, 1, 2, '3', 0, 'x'],
      isFeatured: true,
    });
    expect(hasErrors(errors)).toBe(false);
    expect(values.skillIds).toEqual([1, 2, 3]);
    expect(values.isFeatured).toBe(true);
  });

  it('chặn URL GitHub sai định dạng', () => {
    const { errors } = validateProjectInput({ name: 'X', githubUrl: 'khong-phai-url' });
    expect(errors.githubUrl).toBe('Liên kết GitHub không hợp lệ.');
  });

  it('cho phép ảnh nội bộ /uploads và chặn ảnh sai định dạng', () => {
    const ok = validateProjectInput({ name: 'X', imageUrl: '/uploads/du-an.png' });
    expect(hasErrors(ok.errors)).toBe(false);

    const bad = validateProjectInput({ name: 'X', imageUrl: 'du-an.png' });
    expect(bad.errors.imageUrl).toBe('Ảnh dự án không hợp lệ.');
  });

  it('chặn ngày kết thúc nhỏ hơn ngày bắt đầu', () => {
    const { errors } = validateProjectInput({
      name: 'X',
      startDate: '2024-01-01',
      endDate: '2023-01-01',
    });
    expect(errors.endDate).toBe('Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.');
  });
});

describe('T05.4 — validateWorkPreferenceInput / validateWorkModeInput', () => {
  it('cho phép nhiều hình thức và tự loại bỏ trùng', () => {
    const { values, errors } = validateWorkPreferenceInput({
      workModes: ['ONSITE', 'REMOTE', 'onsite'],
    });
    expect(hasErrors(errors)).toBe(false);
    expect(values.workModes).toEqual(['ONSITE', 'REMOTE']);
  });

  it('báo lỗi khi có hình thức không hợp lệ', () => {
    const { values, errors } = validateWorkPreferenceInput({ workModes: ['ONSITE', 'FOO'] });
    expect(errors.workModes).toBe('Hình thức làm việc không hợp lệ.');
    expect(values.workModes).toEqual(['ONSITE']);
  });

  it('validateWorkModeInput chuẩn hoá chữ hoa và bắt lỗi', () => {
    const ok = validateWorkModeInput({ workMode: 'hybrid' });
    expect(hasErrors(ok.errors)).toBe(false);
    expect(ok.values.workMode).toBe('HYBRID');

    const bad = validateWorkModeInput({ workMode: 'nope' });
    expect(bad.errors.workMode).toBe('Hình thức làm việc không hợp lệ.');
  });
});

describe('isValidUrl', () => {
  it('chấp nhận http(s) và đường dẫn nội bộ khi được bật', () => {
    expect(isValidUrl('https://example.com')).toBe(true);
    expect(isValidUrl('ftp://example.com')).toBe(false);
    expect(isValidUrl('/uploads/a.png')).toBe(false);
    expect(isValidUrl('/uploads/a.png', true)).toBe(true);
  });
});

describe('T12/T13 — validateMatchingSuggestionQuery / validateMatchingCandidateSuggestionQuery', () => {
  it('mặc định page=1, pageSize=9 khi truy vấn rỗng', () => {
    expect(validateMatchingSuggestionQuery(new URLSearchParams())).toEqual({ page: 1, pageSize: 9 });
  });

  it('nhận mức phù hợp hợp lệ (không phân biệt hoa/thường) kèm phân trang', () => {
    expect(validateMatchingSuggestionQuery(new URLSearchParams('level=good&page=3&pageSize=6'))).toEqual({
      level: 'GOOD',
      page: 3,
      pageSize: 6,
    });
  });

  it('bỏ qua mức phù hợp và số trang không hợp lệ', () => {
    expect(
      validateMatchingSuggestionQuery(new URLSearchParams('level=UNKNOWN&page=0&pageSize=abc')),
    ).toEqual({ page: 1, pageSize: 9 });
  });

  it('giới hạn pageSize tối đa 50', () => {
    expect(validateMatchingSuggestionQuery(new URLSearchParams('pageSize=999')).pageSize).toBe(50);
  });

  it('validateMatchingCandidateSuggestionQuery kèm jobId (null khi thiếu)', () => {
    expect(validateMatchingCandidateSuggestionQuery(new URLSearchParams('jobId=7&level=FAIR'))).toEqual({
      jobId: 7,
      level: 'FAIR',
      page: 1,
      pageSize: 9,
    });
    expect(validateMatchingCandidateSuggestionQuery(new URLSearchParams()).jobId).toBeNull();
  });
});

describe('T14.1 — validateApplicationInput', () => {
  it('chấp nhận tin hợp lệ, CV tùy chọn và thư giới thiệu', () => {
    const result = validateApplicationInput({ jobId: '7', resumeId: '3', coverLetter: '  Mong được ứng tuyển  ' });

    expect(result.errors).toEqual({});
    expect(result.values).toEqual({ jobId: 7, resumeId: 3, coverLetter: 'Mong được ứng tuyển' });
  });

  it('cho phép bỏ trống CV (mặc định dùng CV chính) và thư giới thiệu', () => {
    const result = validateApplicationInput({ jobId: 7 });

    expect(result.errors).toEqual({});
    expect(result.values).toEqual({ jobId: 7, resumeId: null, coverLetter: null });
  });

  it('báo lỗi khi thiếu tin tuyển dụng', () => {
    const result = validateApplicationInput({});
    expect(hasErrors(result.errors)).toBe(true);
    expect(result.errors.jobId).toBeDefined();
  });

  it('báo lỗi khi CV được cung cấp nhưng không hợp lệ', () => {
    const result = validateApplicationInput({ jobId: 7, resumeId: 'abc' });
    expect(result.errors.resumeId).toBe('CV không hợp lệ.');
  });
});

describe('T14.3 — validateApplicationStatusInput', () => {
  it('nhận trạng thái xử lý hợp lệ (không phân biệt hoa/thường) kèm ghi chú', () => {
    const result = validateApplicationStatusInput({ status: 'interview', note: '  Hẹn vòng 1  ' });

    expect(result.errors).toEqual({});
    expect(result.values).toEqual({ status: 'INTERVIEW', note: 'Hẹn vòng 1' });
  });

  it('từ chối trạng thái không nằm trong danh sách xử lý của nhà tuyển dụng', () => {
    expect(hasErrors(validateApplicationStatusInput({ status: 'WITHDRAWN' }).errors)).toBe(true);
    expect(hasErrors(validateApplicationStatusInput({ status: 'SUBMITTED' }).errors)).toBe(true);
  });
});

describe('T14 — validateApplicationListQuery', () => {
  it('mặc định page=1, pageSize=10 khi truy vấn rỗng', () => {
    expect(validateApplicationListQuery(new URLSearchParams())).toEqual({ page: 1, pageSize: 10 });
  });

  it('đọc trạng thái, jobId và phân trang hợp lệ', () => {
    expect(validateApplicationListQuery(new URLSearchParams('status=reviewing&jobId=5&page=2&pageSize=20'))).toEqual({
      status: 'REVIEWING',
      jobId: 5,
      page: 2,
      pageSize: 20,
    });
  });

  it('bỏ qua giá trị không hợp lệ và giới hạn pageSize tối đa 50', () => {
    const query = validateApplicationListQuery(new URLSearchParams('status=UNKNOWN&page=0&pageSize=999'));
    expect(query.status).toBeUndefined();
    expect(query.page).toBe(1);
    expect(query.pageSize).toBe(50);
  });
});

describe('T15.1 — validateSavedCandidateInput / validateSavedCandidateListQuery', () => {
  it('bắt buộc có studentId hợp lệ', () => {
    expect(validateSavedCandidateInput({ studentId: '9' }).values).toEqual({ studentId: 9 });
    expect(hasErrors(validateSavedCandidateInput({ studentId: 'abc' }).errors)).toBe(true);
    expect(hasErrors(validateSavedCandidateInput({}).errors)).toBe(true);
  });

  it('mặc định phân trang danh sách đã lưu và giới hạn pageSize', () => {
    expect(validateSavedCandidateListQuery(new URLSearchParams())).toEqual({ page: 1, pageSize: 12 });
    expect(validateSavedCandidateListQuery(new URLSearchParams('keyword=  Nguyễn  ')).keyword).toBe('Nguyễn');
    expect(validateSavedCandidateListQuery(new URLSearchParams('pageSize=999')).pageSize).toBe(50);
  });
});

describe('T15.2 — validateInvitationInput', () => {
  it('chấp nhận ứng viên + tin hợp lệ, mặc định hạn phản hồi 14 ngày', () => {
    const result = validateInvitationInput({ studentId: '7', jobId: '3', message: '  Mời bạn ứng tuyển  ' });

    expect(result.errors).toEqual({});
    expect(result.values).toEqual({
      studentId: 7,
      jobId: 3,
      message: 'Mời bạn ứng tuyển',
      expiresInDays: 14,
    });
  });

  it('báo lỗi khi thiếu ứng viên và/hoặc tin tuyển dụng', () => {
    const result = validateInvitationInput({});
    expect(result.errors.studentId).toBeDefined();
    expect(result.errors.jobId).toBeDefined();
  });

  it('từ chối hạn phản hồi ngoài khoảng 1–90 ngày', () => {
    expect(validateInvitationInput({ studentId: 7, jobId: 3, expiresInDays: 0 }).errors.expiresInDays).toBeDefined();
    expect(
      validateInvitationInput({ studentId: 7, jobId: 3, expiresInDays: 120 }).errors.expiresInDays,
    ).toBeDefined();
  });
});

describe('T15.2/T15.3 — validateInvitationListQuery / validateInvitationResponseInput', () => {
  it('đọc bộ lọc trạng thái và phân trang lời mời', () => {
    expect(validateInvitationListQuery(new URLSearchParams())).toEqual({ page: 1, pageSize: 10 });
    expect(validateInvitationListQuery(new URLSearchParams('status=accepted&page=2'))).toEqual({
      status: 'ACCEPTED',
      page: 2,
      pageSize: 10,
    });
  });

  it('chuẩn hóa hành động phản hồi ACCEPT/DECLINE', () => {
    expect(validateInvitationResponseInput({ action: 'accept' }).values).toEqual({ accept: true });
    expect(validateInvitationResponseInput({ action: 'DECLINE' }).values).toEqual({ accept: false });
    expect(hasErrors(validateInvitationResponseInput({ action: 'MAYBE' }).errors)).toBe(true);
  });
});

describe('T16.2 — validateNotificationListQuery', () => {
  it('mặc định phân trang và đọc bộ lọc trạng thái đã đọc', () => {
    expect(validateNotificationListQuery(new URLSearchParams())).toEqual({ page: 1, pageSize: 20 });
    expect(validateNotificationListQuery(new URLSearchParams('isRead=false'))).toEqual({
      isRead: false,
      page: 1,
      pageSize: 20,
    });
    expect(validateNotificationListQuery(new URLSearchParams('isRead=TRUE&page=2'))).toEqual({
      isRead: true,
      page: 2,
      pageSize: 20,
    });
  });

  it('giới hạn pageSize tối đa 50 và bỏ qua giá trị isRead không hợp lệ', () => {
    expect(validateNotificationListQuery(new URLSearchParams('pageSize=999')).pageSize).toBe(50);
    expect(validateNotificationListQuery(new URLSearchParams('isRead=maybe')).isRead).toBeUndefined();
  });
});

describe('T17.1 — validateAdminUserListQuery', () => {
  it('mặc định phân trang 12 và đọc role/status/keyword', () => {
    expect(validateAdminUserListQuery(new URLSearchParams())).toEqual({ page: 1, pageSize: 12 });
    expect(
      validateAdminUserListQuery(new URLSearchParams('role=employer&status=locked&keyword=  Acme  ')),
    ).toEqual({
      role: 'EMPLOYER',
      status: 'LOCKED',
      keyword: 'Acme',
      page: 1,
      pageSize: 12,
    });
  });

  it('bỏ qua giá trị vai trò/trạng thái không hợp lệ và giới hạn phân trang', () => {
    const query = validateAdminUserListQuery(new URLSearchParams('role=ROOT&status=GHOST&pageSize=999&page=0'));
    expect(query.role).toBeUndefined();
    expect(query.status).toBeUndefined();
    expect(query.page).toBe(1);
    expect(query.pageSize).toBe(50);
  });
});

describe('T17.1 — validateAdminUserUpdateInput', () => {
  it('chấp nhận họ tên + số điện thoại hợp lệ', () => {
    const result = validateAdminUserUpdateInput({ fullName: '  Nguyễn Văn A  ', phone: '0912345678' });
    expect(result.errors).toEqual({});
    expect(result.values).toEqual({ fullName: 'Nguyễn Văn A', phone: '0912345678' });
  });

  it('bắt buộc họ tên và từ chối số điện thoại sai định dạng', () => {
    expect(validateAdminUserUpdateInput({ fullName: '   ' }).errors.fullName).toBe('Vui lòng nhập họ và tên.');
    expect(validateAdminUserUpdateInput({ fullName: 'A', phone: 'abc' }).errors.phone).toBe(
      'Số điện thoại không hợp lệ.',
    );
  });

  it('điện thoại để trống trả về null', () => {
    expect(validateAdminUserUpdateInput({ fullName: 'A' }).values.phone).toBeNull();
  });
});

describe('T17.2 — validateAdminCompanyListQuery', () => {
  it('mặc định phân trang 12 và đọc trạng thái xác minh + từ khóa', () => {
    expect(validateAdminCompanyListQuery(new URLSearchParams())).toEqual({ page: 1, pageSize: 12 });
    expect(validateAdminCompanyListQuery(new URLSearchParams('verificationStatus=verified&keyword=Acme'))).toEqual({
      verificationStatus: 'VERIFIED',
      keyword: 'Acme',
      page: 1,
      pageSize: 12,
    });
  });

  it('bỏ qua trạng thái xác minh không hợp lệ', () => {
    expect(
      validateAdminCompanyListQuery(new URLSearchParams('verificationStatus=NOPE')).verificationStatus,
    ).toBeUndefined();
  });
});

describe('T17.2 — validateCompanyVerificationInput', () => {
  it('chấp nhận duyệt mà không cần lý do', () => {
    const result = validateCompanyVerificationInput({ decision: 'verified' });
    expect(result.errors).toEqual({});
    expect(result.values).toEqual({ decision: 'VERIFIED', rejectionReason: null });
  });

  it('bắt buộc lý do khi từ chối', () => {
    expect(validateCompanyVerificationInput({ decision: 'REJECTED' }).errors.rejectionReason).toBe(
      'Vui lòng nhập lý do từ chối xác minh.',
    );
  });

  it('chấp nhận từ chối kèm lý do (đã trim)', () => {
    const result = validateCompanyVerificationInput({ decision: 'REJECTED', rejectionReason: '  Thiếu MST  ' });
    expect(result.errors).toEqual({});
    expect(result.values).toEqual({ decision: 'REJECTED', rejectionReason: 'Thiếu MST' });
  });

  it('báo lỗi khi quyết định xác minh không hợp lệ', () => {
    expect(validateCompanyVerificationInput({ decision: 'MAYBE' }).errors.decision).toBe(
      'Quyết định xác minh không hợp lệ.',
    );
  });
});

describe('T18.1 — validateAdminJobListQuery', () => {
  it('mặc định phân trang 12 và đọc trạng thái + từ khóa', () => {
    expect(validateAdminJobListQuery(new URLSearchParams())).toEqual({ page: 1, pageSize: 12 });
    expect(validateAdminJobListQuery(new URLSearchParams('status=pending_approval&keyword=React'))).toEqual({
      status: 'PENDING_APPROVAL',
      keyword: 'React',
      page: 1,
      pageSize: 12,
    });
  });

  it('bỏ qua trạng thái tin không hợp lệ', () => {
    expect(validateAdminJobListQuery(new URLSearchParams('status=NOPE')).status).toBeUndefined();
  });
});

describe('T18.1 — validateJobModerationInput', () => {
  it('chấp nhận duyệt mà không cần lý do', () => {
    const result = validateJobModerationInput({ decision: 'published' });
    expect(result.errors).toEqual({});
    expect(result.values).toEqual({ decision: 'PUBLISHED', rejectionReason: null });
  });

  it('bắt buộc lý do khi từ chối', () => {
    expect(validateJobModerationInput({ decision: 'REJECTED' }).errors.rejectionReason).toBe(
      'Vui lòng nhập lý do từ chối tin tuyển dụng.',
    );
  });

  it('chấp nhận từ chối kèm lý do (đã trim)', () => {
    const result = validateJobModerationInput({ decision: 'REJECTED', rejectionReason: '  Thiếu lương  ' });
    expect(result.errors).toEqual({});
    expect(result.values.rejectionReason).toBe('Thiếu lương');
  });

  it('báo lỗi khi quyết định không hợp lệ', () => {
    expect(validateJobModerationInput({ decision: 'MAYBE' }).errors.decision).toBe(
      'Quyết định kiểm duyệt không hợp lệ.',
    );
  });
});

describe('T18.2 — validateCatalogTypeParam', () => {
  it('chấp nhận 4 loại danh mục hợp lệ và từ chối loại khác', () => {
    expect(validateCatalogTypeParam('universities')).toBe('universities');
    expect(validateCatalogTypeParam('majors')).toBe('majors');
    expect(validateCatalogTypeParam('skills')).toBe('skills');
    expect(validateCatalogTypeParam('industries')).toBe('industries');
    expect(validateCatalogTypeParam('unknown')).toBeNull();
  });
});

describe('T18.2 — validateAdminCatalogListQuery', () => {
  it('mặc định phân trang 12 và đọc từ khóa + trạng thái hoạt động', () => {
    expect(validateAdminCatalogListQuery(new URLSearchParams())).toEqual({ page: 1, pageSize: 12 });
    expect(validateAdminCatalogListQuery(new URLSearchParams('isActive=false&keyword=CNTT'))).toEqual({
      isActive: false,
      keyword: 'CNTT',
      page: 1,
      pageSize: 12,
    });
  });
});

describe('T18.2 — validateCatalogInput', () => {
  it('bắt buộc tên và giới hạn độ dài theo từng loại', () => {
    expect(validateCatalogInput('majors', { name: '' }).errors.name).toBe('Vui lòng nhập tên danh mục.');
    expect(validateCatalogInput('majors', { name: 'a'.repeat(151) }).errors.name).toBe(
      'Tên danh mục không được vượt quá 150 ký tự.',
    );
    expect(validateCatalogInput('universities', { name: 'a'.repeat(200) }).errors.name).toBeUndefined();
  });

  it('chỉ bắt buộc nhóm kỹ năng với danh mục kỹ năng', () => {
    expect(validateCatalogInput('skills', { name: 'React' }).errors.category).toBe('Vui lòng chọn nhóm kỹ năng.');
    expect(validateCatalogInput('skills', { name: 'React', category: 'TECHNICAL' }).errors).toEqual({});
    expect(validateCatalogInput('majors', { name: 'CNTT' }).errors).toEqual({});
  });

  it('mặc định isActive = true khi không truyền', () => {
    expect(validateCatalogInput('majors', { name: 'CNTT' }).values.isActive).toBe(true);
    expect(validateCatalogInput('majors', { name: 'CNTT', isActive: false }).values.isActive).toBe(false);
  });
});

describe('T19.1 — validateMatchingConfigInput', () => {
  const VALID = {
    weights: { skill: 40, major: 20, level: 15, workMode: 10, location: 10, portfolio: 5 },
    thresholds: { veryHigh: 85, good: 70, fair: 50 },
  };

  it('chấp nhận cấu hình hợp lệ (tổng trọng số = 100, ngưỡng giảm dần)', () => {
    const result = validateMatchingConfigInput(VALID);
    expect(result.errors).toEqual({});
    expect(result.values.weights).toEqual(VALID.weights);
    expect(result.values.thresholds).toEqual(VALID.thresholds);
  });

  it('báo lỗi khi tổng trọng số khác 100', () => {
    const result = validateMatchingConfigInput({ ...VALID, weights: { ...VALID.weights, skill: 50 } });
    expect(result.errors.weights).toBe('Tổng trọng số của 6 tiêu chí phải bằng 100%.');
  });

  it('báo lỗi khi ngưỡng không giảm dần', () => {
    const result = validateMatchingConfigInput({ ...VALID, thresholds: { veryHigh: 60, good: 70, fair: 50 } });
    expect(result.errors.thresholds).toBe(
      'Ngưỡng phân loại phải giảm dần: Rất phù hợp > Phù hợp > Tạm được.',
    );
  });

  it('báo lỗi khi trọng số ngoài khoảng 0–100', () => {
    const result = validateMatchingConfigInput({ ...VALID, weights: { ...VALID.weights, skill: 200 } });
    expect(result.errors['weights.skill']).toBe('Trọng số kỹ năng phải từ 0 đến 100.');
  });
});

describe('T19.2 — validateAdminReportListQuery', () => {
  it('mặc định phân trang 12 và đọc trạng thái + loại đối tượng', () => {
    expect(validateAdminReportListQuery(new URLSearchParams())).toEqual({ page: 1, pageSize: 12 });
    expect(validateAdminReportListQuery(new URLSearchParams('status=resolved&targetType=company'))).toEqual({
      status: 'RESOLVED',
      targetType: 'COMPANY',
      page: 1,
      pageSize: 12,
    });
  });
});

describe('T19.2 — validateReportHandleInput', () => {
  it('bắt buộc ghi chú xử lý', () => {
    expect(validateReportHandleInput({ decision: 'RESOLVED' }).errors.resolutionNote).toBe(
      'Vui lòng nhập ghi chú xử lý báo cáo.',
    );
  });

  it('chấp nhận ghi chú hợp lệ (đã trim)', () => {
    const result = validateReportHandleInput({ decision: 'resolved', resolutionNote: '  Đã xử lý  ' });
    expect(result.errors).toEqual({});
    expect(result.values).toEqual({ decision: 'RESOLVED', resolutionNote: 'Đã xử lý' });
  });

  it('báo lỗi khi quyết định không hợp lệ', () => {
    expect(validateReportHandleInput({ decision: 'MAYBE', resolutionNote: 'x' }).errors.decision).toBe(
      'Quyết định xử lý báo cáo không hợp lệ.',
    );
  });
});

describe('T20.1 — validateAdminStatisticsQuery', () => {
  it('mặc định khoảng 12 tháng gần nhất khi bỏ trống', () => {
    const result = validateAdminStatisticsQuery(new URLSearchParams());
    expect(result.from).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(result.to).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(result.from <= result.to).toBe(true);
  });

  it('đọc khoảng thời gian hợp lệ từ query', () => {
    expect(validateAdminStatisticsQuery(new URLSearchParams('from=2026-01-01&to=2026-06-30'))).toEqual({
      from: '2026-01-01',
      to: '2026-06-30',
    });
  });

  it('bỏ qua giá trị ngày không hợp lệ và đảo ngược khoảng', () => {
    const invalid = validateAdminStatisticsQuery(new URLSearchParams('from=01/01/2026&to=abc'));
    expect(invalid.from).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    const reversed = validateAdminStatisticsQuery(new URLSearchParams('from=2026-06-30&to=2026-01-01'));
    expect(reversed.from <= reversed.to).toBe(true);
  });
});

describe('T20.2 — validateAdminAuditLogListQuery', () => {
  it('mặc định phân trang 20 khi bỏ trống', () => {
    expect(validateAdminAuditLogListQuery(new URLSearchParams())).toEqual({ page: 1, pageSize: 20 });
  });

  it('đọc bộ lọc hành động/đối tượng/người thực hiện và khoảng thời gian', () => {
    expect(
      validateAdminAuditLogListQuery(
        new URLSearchParams('userId=3&action=JOB_PUBLISHED&entityType=job&from=2026-01-01&to=2026-02-01&page=2'),
      ),
    ).toEqual({
      userId: 3,
      action: 'JOB_PUBLISHED',
      entityType: 'job',
      from: '2026-01-01',
      to: '2026-02-01',
      page: 2,
      pageSize: 20,
    });
  });

  it('bỏ qua userId không hợp lệ và giới hạn pageSize tối đa 50', () => {
    expect(validateAdminAuditLogListQuery(new URLSearchParams('userId=0')).userId).toBeUndefined();
    expect(validateAdminAuditLogListQuery(new URLSearchParams('userId=-2')).userId).toBeUndefined();
    expect(validateAdminAuditLogListQuery(new URLSearchParams('pageSize=999')).pageSize).toBe(50);
  });
});
