'use strict';

/**
 * Bổ sung trạng thái khóa/mở khóa cho doanh nghiệp:
 * thêm cột `status` (ACTIVE/LOCKED) và index vào bảng `companies`.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const { ENUM } = Sequelize;

    await queryInterface.addColumn('companies', 'status', {
      type: ENUM('ACTIVE', 'LOCKED'),
      allowNull: false,
      defaultValue: 'ACTIVE',
      after: 'verification_status',
    });

    await queryInterface.addIndex('companies', ['status'], {
      name: 'idx_companies_status',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('companies', 'idx_companies_status');
    await queryInterface.removeColumn('companies', 'status');
  },
};
