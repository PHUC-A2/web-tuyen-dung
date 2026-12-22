'use strict';

/**
 * T02.5 — Seeder cấu hình Matching mặc định (version 1, đang hoạt động).
 * Trọng số theo tài liệu: Kỹ năng 35, Ngành 25, Cấp bậc 15,
 * Hình thức 10, Địa điểm 10, Portfolio 5 (tổng 100).
 * Idempotent: nếu đã tồn tại version 1 thì bỏ qua.
 */

const WEIGHTS = {
  skill_weight: 35,
  major_weight: 25,
  level_weight: 15,
  work_mode_weight: 10,
  location_weight: 10,
  portfolio_weight: 5,
};

// Ngưỡng phân loại mặc định (thang điểm 0–100):
// >= 85: Rất phù hợp, >= 70: Phù hợp, >= 50: Tạm ổn, < 50: Chưa phù hợp.
const THRESHOLDS = {
  threshold_very_high: 85,
  threshold_good: 70,
  threshold_fair: 50,
};

const DEFAULT_VERSION = 1;

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const [existing] = await queryInterface.sequelize.query(
      'SELECT id FROM matching_configurations WHERE version = ? LIMIT 1',
      { replacements: [DEFAULT_VERSION] },
    );

    if (existing.length > 0) {
      return;
    }

    const [admins] = await queryInterface.sequelize.query(
      "SELECT id FROM users WHERE role = 'ADMIN' ORDER BY id ASC LIMIT 1",
    );

    if (admins.length === 0) {
      throw new Error(
        'Không tìm thấy tài khoản ADMIN để gán created_by cho matching_configurations mặc định.',
      );
    }

    await queryInterface.bulkInsert('matching_configurations', [
      {
        version: DEFAULT_VERSION,
        ...WEIGHTS,
        ...THRESHOLDS,
        is_active: true,
        created_by: admins[0].id,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('matching_configurations', {
      version: DEFAULT_VERSION,
    });
  },
};
