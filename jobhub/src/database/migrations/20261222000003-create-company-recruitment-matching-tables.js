'use strict';

/**
 * T02.3 — Tạo nhóm bảng doanh nghiệp, tuyển dụng và Matching:
 * companies, jobs, job_skills, job_majors, matching_configurations, matching_results.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const { BIGINT, DATE, DATEONLY, BOOLEAN, ENUM, STRING, TEXT, CHAR, SMALLINT, DECIMAL, INTEGER, JSON: JSONTYPE } = Sequelize;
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

    // 15. companies
    await queryInterface.createTable('companies', {
      id,
      owner_user_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        unique: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      industry_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'industries', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      name: { type: STRING(255), allowNull: false },
      slug: { type: STRING(255), allowNull: false, unique: true },
      tax_code: { type: STRING(50), allowNull: true, unique: true },
      description: { type: TEXT, allowNull: true },
      website: { type: STRING(500), allowNull: true },
      logo_url: { type: STRING(500), allowNull: true },
      email: { type: STRING(191), allowNull: true },
      phone: { type: STRING(20), allowNull: true },
      address: { type: STRING(500), allowNull: true },
      province: { type: STRING(100), allowNull: true },
      verification_status: {
        type: ENUM('PENDING', 'VERIFIED', 'REJECTED'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      verified_by: {
        type: BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      verified_at: { type: DATE(3), allowNull: true },
      rejection_reason: { type: TEXT, allowNull: true },
      created_at: createdAt,
      updated_at: updatedAt,
    });

    // 16. jobs
    await queryInterface.createTable('jobs', {
      id,
      company_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'companies', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      created_by: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      title: { type: STRING(255), allowNull: false },
      slug: { type: STRING(255), allowNull: false, unique: true },
      description: { type: TEXT('long'), allowNull: false },
      requirements: { type: TEXT('long'), allowNull: true },
      benefits: { type: TEXT('long'), allowNull: true },
      industry_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'industries', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      employment_type: {
        type: ENUM('INTERNSHIP', 'FULL_TIME', 'PART_TIME', 'CONTRACT', 'FREELANCE'),
        allowNull: false,
      },
      job_level: {
        type: ENUM('INTERN', 'FRESHER', 'JUNIOR', 'MIDDLE', 'SENIOR'),
        allowNull: false,
      },
      work_mode: { type: ENUM('ONSITE', 'REMOTE', 'HYBRID'), allowNull: false },
      salary_min: { type: DECIMAL(15, 2), allowNull: true },
      salary_max: { type: DECIMAL(15, 2), allowNull: true },
      salary_currency: { type: CHAR(3), allowNull: false, defaultValue: 'VND' },
      is_salary_negotiable: { type: BOOLEAN, allowNull: false, defaultValue: false },
      quantity: { type: SMALLINT.UNSIGNED, allowNull: false, defaultValue: 1 },
      location: { type: STRING(500), allowNull: true },
      province: { type: STRING(100), allowNull: true },
      deadline: { type: DATEONLY, allowNull: false },
      status: {
        type: ENUM('DRAFT', 'PENDING_APPROVAL', 'PUBLISHED', 'REJECTED', 'CLOSED', 'EXPIRED'),
        allowNull: false,
        defaultValue: 'DRAFT',
      },
      reviewed_by: {
        type: BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      reviewed_at: { type: DATE(3), allowNull: true },
      rejection_reason: { type: TEXT, allowNull: true },
      published_at: { type: DATE(3), allowNull: true },
      created_at: createdAt,
      updated_at: updatedAt,
    });

    // 17. job_skills
    await queryInterface.createTable('job_skills', {
      job_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        references: { model: 'jobs', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      skill_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        references: { model: 'skills', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      requirement_type: {
        type: ENUM('REQUIRED', 'PREFERRED'),
        allowNull: false,
        defaultValue: 'REQUIRED',
      },
      min_proficiency: {
        type: ENUM('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'),
        allowNull: true,
      },
    });

    // 18. job_majors
    await queryInterface.createTable('job_majors', {
      job_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        references: { model: 'jobs', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      major_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        references: { model: 'majors', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      relevance: {
        type: ENUM('REQUIRED', 'PREFERRED', 'RELATED'),
        allowNull: false,
      },
    });

    // 21. matching_configurations
    await queryInterface.createTable('matching_configurations', {
      id,
      version: { type: INTEGER.UNSIGNED, allowNull: false, unique: true },
      skill_weight: { type: DECIMAL(5, 2), allowNull: false },
      major_weight: { type: DECIMAL(5, 2), allowNull: false },
      level_weight: { type: DECIMAL(5, 2), allowNull: false },
      work_mode_weight: { type: DECIMAL(5, 2), allowNull: false },
      location_weight: { type: DECIMAL(5, 2), allowNull: false },
      portfolio_weight: { type: DECIMAL(5, 2), allowNull: false },
      threshold_very_high: { type: DECIMAL(5, 2), allowNull: false },
      threshold_good: { type: DECIMAL(5, 2), allowNull: false },
      threshold_fair: { type: DECIMAL(5, 2), allowNull: false },
      is_active: { type: BOOLEAN, allowNull: false, defaultValue: false },
      created_by: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      created_at: createdAt,
    });

    // 22. matching_results
    await queryInterface.createTable('matching_results', {
      id,
      student_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      job_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'jobs', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      config_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'matching_configurations', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      total_score: { type: DECIMAL(5, 2), allowNull: false },
      skill_score: { type: DECIMAL(5, 2), allowNull: false },
      major_score: { type: DECIMAL(5, 2), allowNull: false },
      level_score: { type: DECIMAL(5, 2), allowNull: false },
      work_mode_score: { type: DECIMAL(5, 2), allowNull: false },
      location_score: { type: DECIMAL(5, 2), allowNull: false },
      portfolio_score: { type: DECIMAL(5, 2), allowNull: false },
      explanation: { type: JSONTYPE, allowNull: true },
      calculated_at: { type: DATE(3), allowNull: false },
    });

    // Indexes
    await queryInterface.addIndex('companies', ['verification_status'], {
      name: 'idx_companies_verification_status',
    });
    await queryInterface.addIndex('companies', ['industry_id'], {
      name: 'idx_companies_industry',
    });
    await queryInterface.addIndex('jobs', ['company_id', 'status'], {
      name: 'idx_jobs_company_status',
    });
    await queryInterface.addIndex('jobs', ['status', 'deadline'], {
      name: 'idx_jobs_status_deadline',
    });
    await queryInterface.addIndex('jobs', ['industry_id'], { name: 'idx_jobs_industry' });
    await queryInterface.addIndex('jobs', ['province'], { name: 'idx_jobs_province' });
    await queryInterface.addIndex('jobs', ['job_level'], { name: 'idx_jobs_job_level' });
    // Tìm kiếm từ khóa toàn văn (T09): FULLTEXT cho title + description.
    await queryInterface.addIndex('jobs', ['title', 'description'], {
      name: 'ft_jobs_title_description',
      type: 'FULLTEXT',
    });
    await queryInterface.addIndex('job_skills', ['skill_id', 'job_id'], {
      name: 'idx_job_skills_skill_job',
    });
    await queryInterface.addIndex('job_majors', ['major_id', 'job_id'], {
      name: 'idx_job_majors_major_job',
    });
    await queryInterface.addIndex('matching_results', ['student_id', 'job_id', 'config_id'], {
      name: 'uq_matching_results_student_job_config',
      unique: true,
    });
    await queryInterface.addIndex('matching_results', ['student_id', 'total_score'], {
      name: 'idx_matching_results_student_score',
    });
    await queryInterface.addIndex('matching_results', ['job_id', 'total_score'], {
      name: 'idx_matching_results_job_score',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('matching_results');
    await queryInterface.dropTable('matching_configurations');
    await queryInterface.dropTable('job_majors');
    await queryInterface.dropTable('job_skills');
    await queryInterface.dropTable('jobs');
    await queryInterface.dropTable('companies');
  },
};
