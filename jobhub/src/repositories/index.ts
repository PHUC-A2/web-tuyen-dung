/**
 * Tầng Repository: truy vấn CSDL qua Sequelize, không chứa nghiệp vụ.
 */
export { UserRepository } from './UserRepository';
export type { CreateUserInput } from './UserRepository';
export { AuthSessionRepository } from './AuthSessionRepository';
export type { CreateAuthSessionInput } from './AuthSessionRepository';
export { OtpRepository } from './OtpRepository';
export type { CreateOtpChallengeInput } from './OtpRepository';
export { AuditLogRepository } from './AuditLogRepository';
export type { CreateAuditLogInput } from './AuditLogRepository';
export { StudentProfileRepository } from './StudentProfileRepository';
export type { UpsertStudentProfileInput } from './StudentProfileRepository';
export { StudentEducationRepository } from './StudentEducationRepository';
export type {
  CreateStudentEducationInput,
  UpdateStudentEducationInput,
} from './StudentEducationRepository';
export { StudentSkillRepository } from './StudentSkillRepository';
export type {
  CreateStudentSkillInput,
  UpdateStudentSkillInput,
} from './StudentSkillRepository';
export { StudentExperienceRepository } from './StudentExperienceRepository';
export type {
  CreateStudentExperienceInput,
  UpdateStudentExperienceInput,
} from './StudentExperienceRepository';
export { StudentProjectRepository } from './StudentProjectRepository';
export type {
  CreateStudentProjectInput,
  UpdateStudentProjectInput,
} from './StudentProjectRepository';
export { StudentWorkPreferenceRepository } from './StudentWorkPreferenceRepository';
export { CatalogRepository } from './CatalogRepository';
export type { CatalogRow, CatalogCreateInput } from './CatalogRepository';
export { ResumeRepository } from './ResumeRepository';
export type { CreateResumeInput, UpdateResumeInput } from './ResumeRepository';
export { ResumeAnalysisRepository } from './ResumeAnalysisRepository';
export type {
  CreateResumeAnalysisInput,
  UpdateResumeAnalysisInput,
} from './ResumeAnalysisRepository';
export { CompanyRepository } from './CompanyRepository';
export type {
  CreateCompanyInput,
  UpdateCompanyInput,
  UpdateVerificationInput,
} from './CompanyRepository';
export { JobRepository } from './JobRepository';
export type {
  CreateJobInput,
  UpdateJobInput,
  UpdateJobStatusInput,
} from './JobRepository';
export { JobSkillRepository } from './JobSkillRepository';
export type { JobSkillInput } from './JobSkillRepository';
export { JobMajorRepository } from './JobMajorRepository';
export type { JobMajorInput } from './JobMajorRepository';
export { MatchingConfigurationRepository } from './MatchingConfigurationRepository';
export type { CreateMatchingConfigurationInput } from './MatchingConfigurationRepository';
export { MatchingResultRepository } from './MatchingResultRepository';
export type { UpsertMatchingResultInput } from './MatchingResultRepository';
export { MatchingRepository } from './MatchingRepository';
export { CandidateRepository } from './CandidateRepository';
export { ApplicationRepository } from './ApplicationRepository';
export type { CreateApplicationInput } from './ApplicationRepository';
export { ApplicationStatusHistoryRepository } from './ApplicationStatusHistoryRepository';
export type { CreateApplicationStatusHistoryInput } from './ApplicationStatusHistoryRepository';
export { InvitationRepository } from './InvitationRepository';
export type { CreateInvitationInput } from './InvitationRepository';
export { SavedCandidateRepository } from './SavedCandidateRepository';
export { NotificationRepository } from './NotificationRepository';
export type { CreateNotificationInput } from './NotificationRepository';
export { ReportRepository } from './ReportRepository';
export type { UpdateReportStatusInput, ReportTargetRecord } from './ReportRepository';
export { AdminStatisticsRepository } from './AdminStatisticsRepository';
export type { StatisticsDateRange, PendingCompanyResult } from './AdminStatisticsRepository';
