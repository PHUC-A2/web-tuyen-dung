import type { VerificationStatus } from './enums';

/**
 * DTO cho hồ sơ doanh nghiệp (T07 — UC07).
 */
export interface CompanyDto {
  id: number;
  ownerUserId: number;
  industryId: number;
  industryName: string | null;
  name: string;
  slug: string;
  taxCode: string | null;
  description: string | null;
  website: string | null;
  logoUrl: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  province: string | null;
  verificationStatus: VerificationStatus;
  verifiedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
}
