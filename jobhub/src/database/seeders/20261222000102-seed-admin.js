'use strict';

/**
 * T02.5 — Seeder tài khoản ADMIN mặc định.
 * Idempotent: nếu đã có ADMIN thì cập nhật lại email/họ tên/mật khẩu theo `.env`,
 * nếu chưa có thì tạo mới. Mật khẩu chỉ lưu dạng băm (bcrypt).
 * Có thể cấu hình qua biến môi trường SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD / SEED_ADMIN_NAME.
 */

// eslint-disable-next-line @typescript-eslint/no-require-imports -- sequelize-cli nạp seeder theo CommonJS
const bcrypt = require('bcryptjs');

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@jobhub.vn';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';
const ADMIN_FULL_NAME = process.env.SEED_ADMIN_NAME || 'Quản trị viên hệ thống';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);

    // Tài khoản được quản lý là ADMIN cũ nhất (id nhỏ nhất) — tài khoản mặc định.
    const [existing] = await queryInterface.sequelize.query(
      "SELECT id FROM users WHERE role = 'ADMIN' ORDER BY id ASC LIMIT 1",
    );

    if (existing.length > 0) {
      await queryInterface.bulkUpdate(
        'users',
        {
          email: ADMIN_EMAIL,
          password_hash: passwordHash,
          full_name: ADMIN_FULL_NAME,
          role: 'ADMIN',
          status: 'ACTIVE',
        },
        { id: existing[0].id },
      );
      return;
    }

    await queryInterface.bulkInsert('users', [
      {
        email: ADMIN_EMAIL,
        password_hash: passwordHash,
        full_name: ADMIN_FULL_NAME,
        role: 'ADMIN',
        status: 'ACTIVE',
        email_verified_at: new Date(),
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', { email: ADMIN_EMAIL });
  },
};
