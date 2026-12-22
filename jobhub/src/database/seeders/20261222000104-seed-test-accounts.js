'use strict';

/**
 * T02.5 — Seeder bộ tài khoản kiểm thử chuẩn cho hệ thống.
 *
 * Tạo sẵn 2 tài khoản có mật khẩu dùng chung (mặc định "Test@12345",
 * đổi qua biến môi trường SEED_TEST_PASSWORD):
 *   - STUDENT  : student@jobhub.vn  — kèm hồ sơ sinh viên đầy đủ để test tìm kiếm ứng viên.
 *   - EMPLOYER : employer@jobhub.vn — kèm công ty đã xác minh để test tuyển dụng.
 *
 * Tài khoản ADMIN do seeder 20261222000102 + cơ chế đồng bộ `.env` quản lý.
 * Idempotent: chạy lại chỉ đặt lại mật khẩu/chuẩn hóa dữ liệu, không tạo trùng.
 */

// eslint-disable-next-line @typescript-eslint/no-require-imports -- sequelize-cli nạp seeder theo CommonJS
const bcrypt = require('bcryptjs');

const TEST_PASSWORD = process.env.SEED_TEST_PASSWORD || 'Test@12345';

const STUDENT = {
  email: 'student@jobhub.vn',
  fullName: 'Sinh viên Kiểm thử',
  headline: 'Sinh viên CNTT | Thực tập sinh Frontend',
  bio: 'Đam mê lập trình web với JavaScript, React và Node.js. Đang tìm cơ hội thực tập Frontend.',
  province: 'Hà Nội',
  desiredPosition: 'Frontend Developer',
  universityId: 1,
  majorId: 1,
  degree: 'Kỹ sư',
  startYear: 2022,
  studyYear: 4,
  companyName: 'Công ty Cổ phần Công nghệ Demo',
  position: 'Thực tập sinh Frontend',
  projectName: 'Website quản lý công việc (Todo App)',
};

const EMPLOYER = {
  email: 'employer@jobhub.vn',
  fullName: 'Nhà tuyển dụng Kiểm thử',
  companyName: 'Công ty Kiểm thử JobHub',
  companySlug: 'cong-ty-kiem-thu-jobhub',
  companyProvince: 'Hà Nội',
  industryId: 1,
};

/** Tạo/cập nhật user theo email; trả về id. */
async function upsertUser(sequelize, { email, fullName, role, passwordHash }) {
  const [rows] = await sequelize.query('SELECT id FROM users WHERE email = ? LIMIT 1', {
    replacements: [email],
  });

  if (rows.length > 0) {
    await sequelize.query(
      `UPDATE users
         SET password_hash = ?, full_name = ?, role = ?, status = 'ACTIVE',
             email_verified_at = COALESCE(email_verified_at, NOW(3)), updated_at = NOW(3)
       WHERE id = ?`,
      { replacements: [passwordHash, fullName, role, rows[0].id] },
    );
  } else {
    await sequelize.query(
      `INSERT INTO users (email, password_hash, full_name, role, status, email_verified_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'ACTIVE', NOW(3), NOW(3), NOW(3))`,
      { replacements: [email, passwordHash, fullName, role] },
    );
  }

  const [after] = await sequelize.query('SELECT id FROM users WHERE email = ? LIMIT 1', {
    replacements: [email],
  });
  return after[0].id;
}

async function seedStudentProfile(sequelize, studentId) {
  await sequelize.query(
    `INSERT INTO student_profiles
       (user_id, headline, bio, province, desired_position, salary_currency, profile_visibility, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'VND', 'PUBLIC', NOW(3), NOW(3))
     ON DUPLICATE KEY UPDATE
       headline = VALUES(headline), bio = VALUES(bio), province = VALUES(province),
       desired_position = VALUES(desired_position), profile_visibility = 'PUBLIC', updated_at = NOW(3)`,
    {
      replacements: [
        studentId,
        STUDENT.headline,
        STUDENT.bio,
        STUDENT.province,
        STUDENT.desiredPosition,
      ],
    },
  );

  await sequelize.query(
    `INSERT INTO student_educations
       (student_id, university_id, major_id, degree, study_year, start_year, is_current, created_at, updated_at)
     SELECT ?, ?, ?, ?, ?, ?, 1, NOW(3), NOW(3)
     WHERE NOT EXISTS (
       SELECT 1 FROM student_educations WHERE student_id = ? AND university_id = ? AND major_id = ?
     )`,
    {
      replacements: [
        studentId,
        STUDENT.universityId,
        STUDENT.majorId,
        STUDENT.degree,
        STUDENT.studyYear,
        STUDENT.startYear,
        studentId,
        STUDENT.universityId,
        STUDENT.majorId,
      ],
    },
  );

  // Kỹ năng (JavaScript, React, Node.js) — chỉ thêm nếu chưa có.
  await sequelize.query(
    `INSERT INTO student_skills (student_id, skill_id, proficiency, years_experience, created_at)
     SELECT ?, s.id, 'INTERMEDIATE', 1.0, NOW(3)
       FROM skills s
      WHERE s.name IN ('JavaScript', 'React', 'Node.js')
        AND NOT EXISTS (
          SELECT 1 FROM student_skills ss WHERE ss.student_id = ? AND ss.skill_id = s.id
        )`,
    { replacements: [studentId, studentId] },
  );

  await sequelize.query(
    `INSERT INTO student_experiences
       (student_id, company_name, position, employment_type, start_date, is_current, created_at, updated_at)
     SELECT ?, ?, ?, 'INTERNSHIP', '2024-06-01', 0, NOW(3), NOW(3)
     WHERE NOT EXISTS (
       SELECT 1 FROM student_experiences WHERE student_id = ? AND position = ?
     )`,
    { replacements: [studentId, STUDENT.companyName, STUDENT.position, studentId, STUDENT.position] },
  );

  await sequelize.query(
    `INSERT INTO student_projects
       (student_id, name, description, role, is_featured, created_at, updated_at)
     SELECT ?, ?, 'Ứng dụng quản lý công việc dùng React và Node.js.', 'Frontend Developer', 1, NOW(3), NOW(3)
     WHERE NOT EXISTS (
       SELECT 1 FROM student_projects WHERE student_id = ? AND name = ?
     )`,
    { replacements: [studentId, STUDENT.projectName, studentId, STUDENT.projectName] },
  );

  await sequelize.query(
    `INSERT IGNORE INTO student_work_preferences (student_id, work_mode) VALUES (?, 'HYBRID')`,
    { replacements: [studentId] },
  );
}

async function seedEmployerCompany(sequelize, employerId) {
  await sequelize.query(
    `INSERT INTO companies
       (owner_user_id, industry_id, name, slug, email, province, verification_status, verified_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 'VERIFIED', NOW(3), NOW(3), NOW(3))
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), industry_id = VALUES(industry_id), email = VALUES(email),
       province = VALUES(province), verification_status = 'VERIFIED', verified_at = NOW(3), updated_at = NOW(3)`,
    {
      replacements: [
        employerId,
        EMPLOYER.industryId,
        EMPLOYER.companyName,
        EMPLOYER.companySlug,
        EMPLOYER.email,
        EMPLOYER.companyProvince,
      ],
    },
  );
}

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const { sequelize } = queryInterface;
    const passwordHash = await bcrypt.hash(TEST_PASSWORD, 10);

    const studentId = await upsertUser(sequelize, {
      email: STUDENT.email,
      fullName: STUDENT.fullName,
      role: 'STUDENT',
      passwordHash,
    });
    await seedStudentProfile(sequelize, studentId);

    const employerId = await upsertUser(sequelize, {
      email: EMPLOYER.email,
      fullName: EMPLOYER.fullName,
      role: 'EMPLOYER',
      passwordHash,
    });
    await seedEmployerCompany(sequelize, employerId);
  },

  async down(queryInterface) {
    const { sequelize } = queryInterface;

    for (const email of [STUDENT.email, EMPLOYER.email]) {
      const [rows] = await sequelize.query('SELECT id FROM users WHERE email = ? LIMIT 1', {
        replacements: [email],
      });
      if (rows.length === 0) continue;
      const id = rows[0].id;

      await sequelize.query('DELETE FROM student_skills WHERE student_id = ?', { replacements: [id] });
      await sequelize.query('DELETE FROM student_educations WHERE student_id = ?', {
        replacements: [id],
      });
      await sequelize.query('DELETE FROM student_experiences WHERE student_id = ?', {
        replacements: [id],
      });
      await sequelize.query('DELETE FROM student_projects WHERE student_id = ?', {
        replacements: [id],
      });
      await sequelize.query('DELETE FROM student_work_preferences WHERE student_id = ?', {
        replacements: [id],
      });
      await sequelize.query('DELETE FROM student_profiles WHERE user_id = ?', { replacements: [id] });
      await sequelize.query('DELETE FROM companies WHERE owner_user_id = ?', { replacements: [id] });
      await sequelize.query('DELETE FROM users WHERE id = ?', { replacements: [id] });
    }
  },
};
