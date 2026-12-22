'use strict';

/**
 * T02.5 — Seeder tài khoản ADMIN mặc định.
 * Idempotent: nếu email đã tồn tại thì bỏ qua. Mật khẩu chỉ lưu dạng băm (bcrypt).
 * Có thể cấu hình qua biến môi trường SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD.
 */

// eslint-disable-next-line @typescript-eslint/no-require-imports -- sequelize-cli nạp seeder theo CommonJS
const bcrypt = require('bcryptjs');

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@jobhub.vn';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';
const ADMIN_FULL_NAME = process.env.SEED_ADMIN_NAME || 'Quản trị viên hệ thống';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const [existing] = await queryInterface.sequelize.query(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      { replacements: [ADMIN_EMAIL] },
    );

    if (existing.length > 0) {
      return;
    }

    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);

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
