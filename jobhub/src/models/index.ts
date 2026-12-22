/**
 * Sequelize models cho CSDL "jobhub".
 * Định nghĩa đầy đủ 29 bảng ở T02 và toàn bộ associations hai chiều (T02.5).
 *
 * Mỗi model đã tự gọi `.init()` với instance `sequelize` dùng chung, nên chỉ cần
 * import ở đây để đăng ký model, sau đó khai báo associations.
 */
import { User } from './User';
import { AuthSession } from './AuthSession';
import { EmailOtpChallenge } from './EmailOtpChallenge';
import { University } from './University';
import { Major } from './Major';
import { Skill } from './Skill';
import { Industry } from './Industry';
import { StudentProfile } from './StudentProfile';
import { StudentEducation } from './StudentEducation';
import { StudentSkill } from './StudentSkill';
import { StudentExperience } from './StudentExperience';
import { StudentProject } from './StudentProject';
import { ProjectSkill } from './ProjectSkill';
import { StudentWorkPreference } from './StudentWorkPreference';
import { Company } from './Company';
import { Job } from './Job';
import { JobSkill } from './JobSkill';
import { JobMajor } from './JobMajor';
import { MatchingConfiguration } from './MatchingConfiguration';
import { MatchingResult } from './MatchingResult';
import { Resume } from './Resume';
import { ResumeAnalysis } from './ResumeAnalysis';
import { Application } from './Application';
import { ApplicationStatusHistory } from './ApplicationStatusHistory';
import { Invitation } from './Invitation';
import { SavedCandidate } from './SavedCandidate';
import { Notification } from './Notification';
import { Report } from './Report';
import { AuditLog } from './AuditLog';

export {
  User,
  AuthSession,
  EmailOtpChallenge,
  University,
  Major,
  Skill,
  Industry,
  StudentProfile,
  StudentEducation,
  StudentSkill,
  StudentExperience,
  StudentProject,
  ProjectSkill,
  StudentWorkPreference,
  Company,
  Job,
  JobSkill,
  JobMajor,
  MatchingConfiguration,
  MatchingResult,
  Resume,
  ResumeAnalysis,
  Application,
  ApplicationStatusHistory,
  Invitation,
  SavedCandidate,
  Notification,
  Report,
  AuditLog,
};

/* -------------------------------------------------------------------------- */
/* Nhóm tài khoản, xác thực & danh mục                                         */
/* -------------------------------------------------------------------------- */

// users — auth_sessions (1–N)
User.hasMany(AuthSession, { foreignKey: 'userId', as: 'authSessions' });
AuthSession.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// auth_sessions — auth_sessions (refresh token rotation, tự tham chiếu)
AuthSession.belongsTo(AuthSession, { foreignKey: 'replacedBySessionId', as: 'replacedBy' });
AuthSession.hasOne(AuthSession, { foreignKey: 'replacedBySessionId', as: 'replacement' });

// users — email_otp_challenges (1–N)
User.hasMany(EmailOtpChallenge, { foreignKey: 'userId', as: 'emailOtpChallenges' });
EmailOtpChallenge.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// industries — companies (1–N)
Industry.hasMany(Company, { foreignKey: 'industryId', as: 'companies' });
Company.belongsTo(Industry, { foreignKey: 'industryId', as: 'industry' });

// industries — jobs (1–N)
Industry.hasMany(Job, { foreignKey: 'industryId', as: 'jobs' });
Job.belongsTo(Industry, { foreignKey: 'industryId', as: 'industry' });

/* -------------------------------------------------------------------------- */
/* Nhóm hồ sơ sinh viên & CV                                                   */
/* -------------------------------------------------------------------------- */

// users — student_profiles (1–1, PK = user_id)
User.hasOne(StudentProfile, { foreignKey: 'userId', as: 'studentProfile' });
StudentProfile.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// users — student_educations (1–N)
User.hasMany(StudentEducation, { foreignKey: 'studentId', as: 'educations' });
StudentEducation.belongsTo(User, { foreignKey: 'studentId', as: 'student' });
University.hasMany(StudentEducation, { foreignKey: 'universityId', as: 'educations' });
StudentEducation.belongsTo(University, { foreignKey: 'universityId', as: 'university' });
Major.hasMany(StudentEducation, { foreignKey: 'majorId', as: 'educations' });
StudentEducation.belongsTo(Major, { foreignKey: 'majorId', as: 'major' });

// users — student_skills (1–N); skills — student_skills (1–N); UNIQUE(student_id, skill_id)
User.hasMany(StudentSkill, { foreignKey: 'studentId', as: 'studentSkills' });
StudentSkill.belongsTo(User, { foreignKey: 'studentId', as: 'student' });
Skill.hasMany(StudentSkill, { foreignKey: 'skillId', as: 'studentSkills' });
StudentSkill.belongsTo(Skill, { foreignKey: 'skillId', as: 'skill' });

// users — student_experiences (1–N)
User.hasMany(StudentExperience, { foreignKey: 'studentId', as: 'experiences' });
StudentExperience.belongsTo(User, { foreignKey: 'studentId', as: 'student' });

// users — student_projects (1–N)
User.hasMany(StudentProject, { foreignKey: 'studentId', as: 'projects' });
StudentProject.belongsTo(User, { foreignKey: 'studentId', as: 'student' });

// student_projects — skills (N–N qua project_skills)
StudentProject.belongsToMany(Skill, {
  through: ProjectSkill,
  foreignKey: 'projectId',
  otherKey: 'skillId',
  as: 'skills',
});
Skill.belongsToMany(StudentProject, {
  through: ProjectSkill,
  foreignKey: 'skillId',
  otherKey: 'projectId',
  as: 'projects',
});
StudentProject.hasMany(ProjectSkill, { foreignKey: 'projectId', as: 'projectSkills' });
ProjectSkill.belongsTo(StudentProject, { foreignKey: 'projectId', as: 'project' });
Skill.hasMany(ProjectSkill, { foreignKey: 'skillId', as: 'projectSkills' });
ProjectSkill.belongsTo(Skill, { foreignKey: 'skillId', as: 'skill' });

// users — student_work_preferences (1–N, PK tổ hợp student_id + work_mode)
User.hasMany(StudentWorkPreference, { foreignKey: 'studentId', as: 'workPreferences' });
StudentWorkPreference.belongsTo(User, { foreignKey: 'studentId', as: 'student' });

// users — resumes (1–N)
User.hasMany(Resume, { foreignKey: 'studentId', as: 'resumes' });
Resume.belongsTo(User, { foreignKey: 'studentId', as: 'student' });

// resumes — resume_analyses (1–N)
Resume.hasMany(ResumeAnalysis, { foreignKey: 'resumeId', as: 'analyses' });
ResumeAnalysis.belongsTo(Resume, { foreignKey: 'resumeId', as: 'resume' });

/* -------------------------------------------------------------------------- */
/* Nhóm doanh nghiệp, tuyển dụng & matching                                    */
/* -------------------------------------------------------------------------- */

// users — companies (1–1 chủ sở hữu; N–N qua verified_by)
User.hasOne(Company, { foreignKey: 'ownerUserId', as: 'company' });
Company.belongsTo(User, { foreignKey: 'ownerUserId', as: 'owner' });
User.hasMany(Company, { foreignKey: 'verifiedBy', as: 'verifiedCompanies' });
Company.belongsTo(User, { foreignKey: 'verifiedBy', as: 'verifier' });

// companies — jobs (1–N)
Company.hasMany(Job, { foreignKey: 'companyId', as: 'jobs' });
Job.belongsTo(Company, { foreignKey: 'companyId', as: 'company' });

// users — jobs (người tạo / người duyệt)
User.hasMany(Job, { foreignKey: 'createdBy', as: 'createdJobs' });
Job.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });
User.hasMany(Job, { foreignKey: 'reviewedBy', as: 'reviewedJobs' });
Job.belongsTo(User, { foreignKey: 'reviewedBy', as: 'reviewer' });

// jobs — skills (N–N qua job_skills)
Job.belongsToMany(Skill, {
  through: JobSkill,
  foreignKey: 'jobId',
  otherKey: 'skillId',
  as: 'skills',
});
Skill.belongsToMany(Job, {
  through: JobSkill,
  foreignKey: 'skillId',
  otherKey: 'jobId',
  as: 'jobs',
});
Job.hasMany(JobSkill, { foreignKey: 'jobId', as: 'jobSkills' });
JobSkill.belongsTo(Job, { foreignKey: 'jobId', as: 'job' });
Skill.hasMany(JobSkill, { foreignKey: 'skillId', as: 'jobSkills' });
JobSkill.belongsTo(Skill, { foreignKey: 'skillId', as: 'skill' });

// jobs — majors (N–N qua job_majors)
Job.belongsToMany(Major, {
  through: JobMajor,
  foreignKey: 'jobId',
  otherKey: 'majorId',
  as: 'majors',
});
Major.belongsToMany(Job, {
  through: JobMajor,
  foreignKey: 'majorId',
  otherKey: 'jobId',
  as: 'jobs',
});
Job.hasMany(JobMajor, { foreignKey: 'jobId', as: 'jobMajors' });
JobMajor.belongsTo(Job, { foreignKey: 'jobId', as: 'job' });
Major.hasMany(JobMajor, { foreignKey: 'majorId', as: 'jobMajors' });
JobMajor.belongsTo(Major, { foreignKey: 'majorId', as: 'major' });

// users — matching_configurations (người tạo)
User.hasMany(MatchingConfiguration, { foreignKey: 'createdBy', as: 'matchingConfigurations' });
MatchingConfiguration.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

// matching_configurations — matching_results (1–N)
MatchingConfiguration.hasMany(MatchingResult, { foreignKey: 'configId', as: 'results' });
MatchingResult.belongsTo(MatchingConfiguration, {
  foreignKey: 'configId',
  as: 'configuration',
});

// users — matching_results (sinh viên); jobs — matching_results (1–N); UNIQUE(student_id, job_id, config_id)
User.hasMany(MatchingResult, { foreignKey: 'studentId', as: 'matchingResults' });
MatchingResult.belongsTo(User, { foreignKey: 'studentId', as: 'student' });
Job.hasMany(MatchingResult, { foreignKey: 'jobId', as: 'matchingResults' });
MatchingResult.belongsTo(Job, { foreignKey: 'jobId', as: 'job' });

/* -------------------------------------------------------------------------- */
/* Nhóm ứng tuyển, kết nối, thông báo & quản trị                               */
/* -------------------------------------------------------------------------- */

// jobs — applications (1–N); users — applications (1–N); UNIQUE(job_id, student_id)
Job.hasMany(Application, { foreignKey: 'jobId', as: 'applications' });
Application.belongsTo(Job, { foreignKey: 'jobId', as: 'job' });
User.hasMany(Application, { foreignKey: 'studentId', as: 'applications' });
Application.belongsTo(User, { foreignKey: 'studentId', as: 'student' });
Resume.hasMany(Application, { foreignKey: 'resumeId', as: 'applications' });
Application.belongsTo(Resume, { foreignKey: 'resumeId', as: 'resume' });

// applications — application_status_histories (1–N)
Application.hasMany(ApplicationStatusHistory, {
  foreignKey: 'applicationId',
  as: 'statusHistory',
});
ApplicationStatusHistory.belongsTo(Application, {
  foreignKey: 'applicationId',
  as: 'application',
});
User.hasMany(ApplicationStatusHistory, { foreignKey: 'changedBy', as: 'applicationStatusChanges' });
ApplicationStatusHistory.belongsTo(User, { foreignKey: 'changedBy', as: 'changer' });

// invitations — jobs / student / employer
Job.hasMany(Invitation, { foreignKey: 'jobId', as: 'invitations' });
Invitation.belongsTo(Job, { foreignKey: 'jobId', as: 'job' });
User.hasMany(Invitation, { foreignKey: 'studentId', as: 'receivedInvitations' });
Invitation.belongsTo(User, { foreignKey: 'studentId', as: 'student' });
User.hasMany(Invitation, { foreignKey: 'employerUserId', as: 'sentInvitations' });
Invitation.belongsTo(User, { foreignKey: 'employerUserId', as: 'employer' });

// saved_candidates — employer / student; UNIQUE(employer_user_id, student_id)
User.hasMany(SavedCandidate, { foreignKey: 'employerUserId', as: 'savedCandidates' });
SavedCandidate.belongsTo(User, { foreignKey: 'employerUserId', as: 'employer' });
User.hasMany(SavedCandidate, { foreignKey: 'studentId', as: 'savedByEmployers' });
SavedCandidate.belongsTo(User, { foreignKey: 'studentId', as: 'student' });

// users — notifications (1–N)
User.hasMany(Notification, { foreignKey: 'userId', as: 'notifications' });
Notification.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// users — reports (người báo cáo / người xử lý)
User.hasMany(Report, { foreignKey: 'reporterUserId', as: 'submittedReports' });
Report.belongsTo(User, { foreignKey: 'reporterUserId', as: 'reporter' });
User.hasMany(Report, { foreignKey: 'handledBy', as: 'handledReports' });
Report.belongsTo(User, { foreignKey: 'handledBy', as: 'handler' });

// users — audit_logs (1–N, cho phép NULL khi hành động hệ thống)
User.hasMany(AuditLog, { foreignKey: 'userId', as: 'auditLogs' });
AuditLog.belongsTo(User, { foreignKey: 'userId', as: 'user' });

/**
 * Đối tượng gom tất cả models, tiện cho việc truy cập nhanh trong service/repository.
 */
export const models = {
  User,
  AuthSession,
  EmailOtpChallenge,
  University,
  Major,
  Skill,
  Industry,
  StudentProfile,
  StudentEducation,
  StudentSkill,
  StudentExperience,
  StudentProject,
  ProjectSkill,
  StudentWorkPreference,
  Company,
  Job,
  JobSkill,
  JobMajor,
  MatchingConfiguration,
  MatchingResult,
  Resume,
  ResumeAnalysis,
  Application,
  ApplicationStatusHistory,
  Invitation,
  SavedCandidate,
  Notification,
  Report,
  AuditLog,
};

export default models;
