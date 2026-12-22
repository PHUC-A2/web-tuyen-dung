import { describe, expect, it } from 'vitest';
import {
  hasErrors,
  isValidUrl,
  validateEducationInput,
  validateExperienceInput,
  validateMatchingCandidateSuggestionQuery,
  validateMatchingSuggestionQuery,
  validateProfileInput,
  validateProjectInput,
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
