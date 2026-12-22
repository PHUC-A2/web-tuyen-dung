'use strict';

/**
 * T02.1 — Tạo nhóm bảng tài khoản, xác thực và danh mục:
 * users, auth_sessions, email_otp_challenges, universities, majors, skills, industries.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const { BIGINT, DATE, BOOLEAN, ENUM, STRING, TEXT, CHAR, TINYINT } = Sequelize;
    const id = {
      type: BIGINT.UNSIGNED,
      allowNull: false,
      primaryKey: true,
      autoIncrement: true,
    };
    const createdAt = {
      type: DATE(3),
      allowNull: false,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP(3)'),
    };
    const updatedAt = {
      type: DATE(3),
      allowNull: false,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP(3)'),
    };

    // 1. users
    await queryInterface.createTable('users', {
      id,
      email: { type: STRING(191), allowNull: false, unique: true },
      password_hash: { type: STRING(255), allowNull: false },
      full_name: { type: STRING(150), allowNull: false },
      phone: { type: STRING(20), allowNull: true },
      avatar_url: { type: STRING(500), allowNull: true },
      role: { type: ENUM('STUDENT', 'EMPLOYER', 'ADMIN'), allowNull: false },
      status: {
        type: ENUM('PENDING_EMAIL', 'ACTIVE', 'LOCKED', 'DISABLED'),
        allowNull: false,
        defaultValue: 'PENDING_EMAIL',
      },
      email_verified_at: { type: DATE(3), allowNull: true },
      last_login_at: { type: DATE(3), allowNull: true },
      created_at: createdAt,
      updated_at: updatedAt,
    });

    // 2. auth_sessions
    await queryInterface.createTable('auth_sessions', {
      id,
      user_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      refresh_token_hash: { type: CHAR(64), allowNull: false, unique: true },
      expires_at: { type: DATE(3), allowNull: false },
      revoked_at: { type: DATE(3), allowNull: true },
      replaced_by_session_id: {
        type: BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'auth_sessions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      ip_address: { type: STRING(45), allowNull: true },
      user_agent: { type: STRING(500), allowNull: true },
      last_used_at: { type: DATE(3), allowNull: true },
      created_at: createdAt,
    });

    // 3. email_otp_challenges
    await queryInterface.createTable('email_otp_challenges', {
      id,
      user_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      email: { type: STRING(191), allowNull: false },
      purpose: { type: ENUM('EMAIL_VERIFICATION', 'PASSWORD_RESET'), allowNull: false },
      otp_hash: { type: STRING(255), allowNull: false },
      expires_at: { type: DATE(3), allowNull: false },
      verified_at: { type: DATE(3), allowNull: true },
      consumed_at: { type: DATE(3), allowNull: true },
      attempts: { type: TINYINT.UNSIGNED, allowNull: false, defaultValue: 0 },
      max_attempts: { type: TINYINT.UNSIGNED, allowNull: false, defaultValue: 5 },
      resend_count: { type: TINYINT.UNSIGNED, allowNull: false, defaultValue: 0 },
      last_sent_at: { type: DATE(3), allowNull: false },
      request_ip: { type: STRING(45), allowNull: true },
      created_at: createdAt,
    });

    // 4. universities
    await queryInterface.createTable('universities', {
      id,
      name: { type: STRING(255), allowNull: false },
      code: { type: STRING(50), allowNull: true, unique: true },
      address: { type: STRING(500), allowNull: true },
      province: { type: STRING(100), allowNull: true },
      is_active: { type: BOOLEAN, allowNull: false, defaultValue: true },
      created_at: createdAt,
    });

    // 5. majors
    await queryInterface.createTable('majors', {
      id,
      name: { type: STRING(150), allowNull: false },
      code: { type: STRING(50), allowNull: true, unique: true },
      description: { type: TEXT, allowNull: true },
      is_active: { type: BOOLEAN, allowNull: false, defaultValue: true },
      created_at: createdAt,
    });

    // 6. skills
    await queryInterface.createTable('skills', {
      id,
      name: { type: STRING(150), allowNull: false },
      category: { type: ENUM('TECHNICAL', 'SOFT', 'LANGUAGE'), allowNull: false },
      description: { type: TEXT, allowNull: true },
      is_active: { type: BOOLEAN, allowNull: false, defaultValue: true },
      created_at: createdAt,
    });

    // 7. industries
    await queryInterface.createTable('industries', {
      id,
      name: { type: STRING(150), allowNull: false },
      description: { type: TEXT, allowNull: true },
      is_active: { type: BOOLEAN, allowNull: false, defaultValue: true },
      created_at: createdAt,
    });

    // Indexes
    await queryInterface.addIndex('users', ['role', 'status'], {
      name: 'idx_users_role_status',
    });
    await queryInterface.addIndex('auth_sessions', ['user_id', 'revoked_at'], {
      name: 'idx_auth_sessions_user_revoked',
    });
    await queryInterface.addIndex(
      'email_otp_challenges',
      ['user_id', 'purpose', 'created_at'],
      { name: 'idx_otp_user_purpose_created' },
    );
    await queryInterface.addIndex(
      'email_otp_challenges',
      ['email', 'purpose', 'expires_at'],
      { name: 'idx_otp_email_purpose_expires' },
    );
    await queryInterface.addIndex('universities', ['name'], {
      name: 'idx_universities_name',
    });
    await queryInterface.addIndex('majors', ['name'], { name: 'idx_majors_name' });
    await queryInterface.addIndex('skills', ['name', 'category'], {
      name: 'idx_skills_name_category',
    });
    await queryInterface.addIndex('skills', ['is_active'], {
      name: 'idx_skills_is_active',
    });
    await queryInterface.addIndex('industries', ['name'], { name: 'idx_industries_name' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('industries');
    await queryInterface.dropTable('skills');
    await queryInterface.dropTable('majors');
    await queryInterface.dropTable('universities');
    await queryInterface.dropTable('email_otp_challenges');
    await queryInterface.dropTable('auth_sessions');
    await queryInterface.dropTable('users');
  },
};
