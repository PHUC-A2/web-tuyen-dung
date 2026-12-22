'use strict';

/**
 * T02.4 — Tạo nhóm bảng ứng tuyển, kết nối, thông báo và quản trị:
 * applications, application_status_histories, invitations, saved_candidates,
 * notifications, reports, audit_logs.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const { BIGINT, DATE, BOOLEAN, ENUM, STRING, TEXT, JSON: JSONTYPE } = Sequelize;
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
    const userFk = (allowNull = false) => ({
      type: BIGINT.UNSIGNED,
      allowNull,
      references: { model: 'users', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: allowNull ? 'SET NULL' : 'RESTRICT',
    });

    // 23. applications
    await queryInterface.createTable('applications', {
      id,
      job_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'jobs', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      student_id: userFk(false),
      resume_id: {
        type: BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'resumes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      cover_letter: { type: TEXT, allowNull: true },
      status: {
        type: ENUM('SUBMITTED', 'REVIEWING', 'SHORTLISTED', 'INTERVIEW', 'ACCEPTED', 'REJECTED', 'WITHDRAWN'),
        allowNull: false,
        defaultValue: 'SUBMITTED',
      },
      applied_at: { type: DATE(3), allowNull: false },
      updated_at: updatedAt,
    });

    // 24. application_status_histories
    await queryInterface.createTable('application_status_histories', {
      id,
      application_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'applications', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      changed_by: userFk(false),
      old_status: { type: STRING(30), allowNull: true },
      new_status: { type: STRING(30), allowNull: false },
      note: { type: TEXT, allowNull: true },
      created_at: createdAt,
    });

    // 25. invitations
    await queryInterface.createTable('invitations', {
      id,
      job_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'jobs', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      student_id: userFk(false),
      employer_user_id: userFk(false),
      message: { type: TEXT, allowNull: true },
      status: {
        type: ENUM('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED', 'EXPIRED'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      expires_at: { type: DATE(3), allowNull: true },
      responded_at: { type: DATE(3), allowNull: true },
      created_at: createdAt,
      updated_at: updatedAt,
    });

    // 26. saved_candidates
    await queryInterface.createTable('saved_candidates', {
      id,
      employer_user_id: userFk(false),
      student_id: userFk(false),
      created_at: createdAt,
    });

    // 27. notifications
    await queryInterface.createTable('notifications', {
      id,
      user_id: userFk(false),
      type: { type: STRING(50), allowNull: false },
      title: { type: STRING(255), allowNull: false },
      message: { type: TEXT, allowNull: false },
      link_url: { type: STRING(500), allowNull: true },
      is_read: { type: BOOLEAN, allowNull: false, defaultValue: false },
      read_at: { type: DATE(3), allowNull: true },
      created_at: createdAt,
    });

    // 28. reports
    await queryInterface.createTable('reports', {
      id,
      reporter_user_id: userFk(false),
      target_type: { type: ENUM('USER', 'COMPANY', 'JOB'), allowNull: false },
      target_id: { type: BIGINT.UNSIGNED, allowNull: false },
      reason: { type: STRING(255), allowNull: false },
      description: { type: TEXT, allowNull: true },
      status: {
        type: ENUM('PENDING', 'PROCESSING', 'RESOLVED', 'REJECTED'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      handled_by: userFk(true),
      resolution_note: { type: TEXT, allowNull: true },
      handled_at: { type: DATE(3), allowNull: true },
      created_at: createdAt,
    });

    // 29. audit_logs
    await queryInterface.createTable('audit_logs', {
      id,
      user_id: userFk(true),
      action: { type: STRING(100), allowNull: false },
      entity_type: { type: STRING(100), allowNull: true },
      entity_id: { type: BIGINT.UNSIGNED, allowNull: true },
      old_values: { type: JSONTYPE, allowNull: true },
      new_values: { type: JSONTYPE, allowNull: true },
      ip_address: { type: STRING(45), allowNull: true },
      user_agent: { type: STRING(500), allowNull: true },
      created_at: createdAt,
    });

    // Indexes
    await queryInterface.addIndex('applications', ['job_id', 'student_id'], {
      name: 'uq_applications_job_student',
      unique: true,
    });
    await queryInterface.addIndex('applications', ['job_id', 'status'], {
      name: 'idx_applications_job_status',
    });
    await queryInterface.addIndex('applications', ['student_id', 'applied_at'], {
      name: 'idx_applications_student_applied',
    });
    await queryInterface.addIndex('application_status_histories', ['application_id', 'created_at'], {
      name: 'idx_app_status_histories_application_created',
    });
    await queryInterface.addIndex('invitations', ['student_id', 'status'], {
      name: 'idx_invitations_student_status',
    });
    await queryInterface.addIndex('invitations', ['employer_user_id', 'status'], {
      name: 'idx_invitations_employer_status',
    });
    await queryInterface.addIndex('invitations', ['job_id', 'student_id'], {
      name: 'idx_invitations_job_student',
    });
    await queryInterface.addIndex('saved_candidates', ['employer_user_id', 'student_id'], {
      name: 'uq_saved_candidates_employer_student',
      unique: true,
    });
    await queryInterface.addIndex('saved_candidates', ['student_id'], {
      name: 'idx_saved_candidates_student',
    });
    await queryInterface.addIndex('notifications', ['user_id', 'is_read', 'created_at'], {
      name: 'idx_notifications_user_read',
    });
    await queryInterface.addIndex('reports', ['status', 'created_at'], {
      name: 'idx_reports_status_created',
    });
    await queryInterface.addIndex('reports', ['target_type', 'target_id'], {
      name: 'idx_reports_target',
    });
    await queryInterface.addIndex('audit_logs', ['user_id', 'created_at'], {
      name: 'idx_audit_logs_user_created',
    });
    await queryInterface.addIndex('audit_logs', ['entity_type', 'entity_id'], {
      name: 'idx_audit_logs_entity',
    });
    await queryInterface.addIndex('audit_logs', ['created_at'], {
      name: 'idx_audit_logs_created',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('audit_logs');
    await queryInterface.dropTable('reports');
    await queryInterface.dropTable('notifications');
    await queryInterface.dropTable('saved_candidates');
    await queryInterface.dropTable('invitations');
    await queryInterface.dropTable('application_status_histories');
    await queryInterface.dropTable('applications');
  },
};
