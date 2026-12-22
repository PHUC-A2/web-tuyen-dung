'use strict';

/**
 * T02.2 — Tạo nhóm bảng hồ sơ sinh viên và CV:
 * student_profiles, student_educations, student_skills, student_experiences,
 * student_projects, project_skills, student_work_preferences, resumes, resume_analyses.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const { BIGINT, DATE, DATEONLY, BOOLEAN, ENUM, STRING, TEXT, CHAR, TINYINT, SMALLINT, DECIMAL, JSON: JSONTYPE } = Sequelize;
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
    const userFk = {
      type: BIGINT.UNSIGNED,
      allowNull: false,
      references: { model: 'users', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    };

    // 8. student_profiles
    await queryInterface.createTable('student_profiles', {
      user_id: { ...userFk, primaryKey: true, autoIncrement: false },
      headline: { type: STRING(255), allowNull: true },
      bio: { type: TEXT, allowNull: true },
      address: { type: STRING(500), allowNull: true },
      province: { type: STRING(100), allowNull: true },
      desired_position: { type: STRING(255), allowNull: true },
      desired_salary_min: { type: DECIMAL(15, 2), allowNull: true },
      desired_salary_max: { type: DECIMAL(15, 2), allowNull: true },
      salary_currency: { type: CHAR(3), allowNull: false, defaultValue: 'VND' },
      profile_visibility: {
        type: ENUM('PUBLIC', 'EMPLOYERS', 'PRIVATE'),
        allowNull: false,
        defaultValue: 'EMPLOYERS',
      },
      created_at: createdAt,
      updated_at: updatedAt,
    });

    // 9. student_educations
    await queryInterface.createTable('student_educations', {
      id,
      student_id: userFk,
      university_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'universities', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      major_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'majors', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      degree: { type: STRING(100), allowNull: true },
      study_year: { type: TINYINT.UNSIGNED, allowNull: true },
      start_year: { type: SMALLINT.UNSIGNED, allowNull: false },
      end_year: { type: SMALLINT.UNSIGNED, allowNull: true },
      is_current: { type: BOOLEAN, allowNull: false, defaultValue: false },
      description: { type: TEXT, allowNull: true },
      created_at: createdAt,
      updated_at: updatedAt,
    });

    // 10. student_skills
    await queryInterface.createTable('student_skills', {
      id,
      student_id: userFk,
      skill_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'skills', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      proficiency: {
        type: ENUM('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'),
        allowNull: false,
      },
      years_experience: { type: DECIMAL(4, 1), allowNull: false, defaultValue: 0 },
      created_at: createdAt,
    });

    // 11. student_experiences
    await queryInterface.createTable('student_experiences', {
      id,
      student_id: userFk,
      company_name: { type: STRING(255), allowNull: false },
      position: { type: STRING(255), allowNull: false },
      employment_type: {
        type: ENUM('INTERNSHIP', 'PART_TIME', 'FULL_TIME', 'FREELANCE'),
        allowNull: false,
      },
      description: { type: TEXT, allowNull: true },
      start_date: { type: DATEONLY, allowNull: false },
      end_date: { type: DATEONLY, allowNull: true },
      is_current: { type: BOOLEAN, allowNull: false, defaultValue: false },
      created_at: createdAt,
      updated_at: updatedAt,
    });

    // 12. student_projects
    await queryInterface.createTable('student_projects', {
      id,
      student_id: userFk,
      name: { type: STRING(255), allowNull: false },
      description: { type: TEXT, allowNull: true },
      role: { type: STRING(150), allowNull: true },
      github_url: { type: STRING(500), allowNull: true },
      demo_url: { type: STRING(500), allowNull: true },
      image_url: { type: STRING(500), allowNull: true },
      start_date: { type: DATEONLY, allowNull: true },
      end_date: { type: DATEONLY, allowNull: true },
      is_featured: { type: BOOLEAN, allowNull: false, defaultValue: false },
      created_at: createdAt,
      updated_at: updatedAt,
    });

    // 13. project_skills
    await queryInterface.createTable('project_skills', {
      project_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        references: { model: 'student_projects', key: 'id' },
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
    });

    // 14. student_work_preferences
    await queryInterface.createTable('student_work_preferences', {
      student_id: { ...userFk, primaryKey: true, autoIncrement: false },
      work_mode: {
        type: ENUM('ONSITE', 'REMOTE', 'HYBRID'),
        allowNull: false,
        primaryKey: true,
      },
    });

    // 19. resumes
    await queryInterface.createTable('resumes', {
      id,
      student_id: userFk,
      title: { type: STRING(255), allowNull: false },
      source_type: { type: ENUM('BUILT', 'UPLOADED'), allowNull: false },
      original_file_url: { type: STRING(500), allowNull: true },
      generated_file_url: { type: STRING(500), allowNull: true },
      content_json: { type: JSONTYPE, allowNull: true },
      is_default: { type: BOOLEAN, allowNull: false, defaultValue: false },
      status: { type: ENUM('ACTIVE', 'ARCHIVED'), allowNull: false, defaultValue: 'ACTIVE' },
      created_at: createdAt,
      updated_at: updatedAt,
    });

    // 20. resume_analyses
    await queryInterface.createTable('resume_analyses', {
      id,
      resume_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: 'resumes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      status: {
        type: ENUM('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CONFIRMED'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      extracted_text: { type: TEXT('long'), allowNull: true },
      extracted_data: { type: JSONTYPE, allowNull: true },
      confirmed_data: { type: JSONTYPE, allowNull: true },
      confidence_data: { type: JSONTYPE, allowNull: true },
      parser_version: { type: STRING(50), allowNull: true },
      error_message: { type: TEXT, allowNull: true },
      started_at: { type: DATE(3), allowNull: true },
      completed_at: { type: DATE(3), allowNull: true },
      confirmed_at: { type: DATE(3), allowNull: true },
      created_at: createdAt,
    });

    // Indexes
    await queryInterface.addIndex('student_educations', ['student_id'], {
      name: 'idx_student_educations_student',
    });
    await queryInterface.addIndex('student_educations', ['university_id', 'major_id'], {
      name: 'idx_student_educations_university_major',
    });
    await queryInterface.addIndex('student_skills', ['student_id', 'skill_id'], {
      name: 'uq_student_skills_student_skill',
      unique: true,
    });
    await queryInterface.addIndex('student_skills', ['skill_id', 'student_id'], {
      name: 'idx_student_skills_skill_student',
    });
    await queryInterface.addIndex('student_experiences', ['student_id'], {
      name: 'idx_student_experiences_student',
    });
    await queryInterface.addIndex('student_projects', ['student_id'], {
      name: 'idx_student_projects_student',
    });
    await queryInterface.addIndex('project_skills', ['skill_id', 'project_id'], {
      name: 'idx_project_skills_skill_project',
    });
    await queryInterface.addIndex('resumes', ['student_id'], { name: 'idx_resumes_student' });
    await queryInterface.addIndex('resumes', ['student_id', 'is_default'], {
      name: 'idx_resumes_student_default',
    });
    await queryInterface.addIndex('resume_analyses', ['resume_id', 'created_at'], {
      name: 'idx_resume_analyses_resume_created',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('resume_analyses');
    await queryInterface.dropTable('resumes');
    await queryInterface.dropTable('student_work_preferences');
    await queryInterface.dropTable('project_skills');
    await queryInterface.dropTable('student_projects');
    await queryInterface.dropTable('student_experiences');
    await queryInterface.dropTable('student_skills');
    await queryInterface.dropTable('student_educations');
    await queryInterface.dropTable('student_profiles');
  },
};
