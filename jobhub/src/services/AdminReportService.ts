import type { Report } from '@/models';
import { ApiError } from '@/lib/http';
import { hasErrors, validateReportHandleInput } from '@/lib/validation';
import { AuditLogRepository, ReportRepository } from '@/repositories';
import type { RequestContext } from '@/types/auth';
import type { ReportStatus, ReportTargetType } from '@/types/enums';
import {
  type AdminReportDecision,
  type AdminReportDetailDto,
  type AdminReportListItemDto,
  type AdminReportListDto,
  type AdminReportListQuery,
  type ReportTargetSummaryDto,
} from '@/types/report';

/**
 * Nghiệp vụ quản lý báo cáo vi phạm (T19.2 — UC25).
 *
 * - Danh sách báo cáo kèm lọc theo trạng thái & loại đối tượng; xem đối tượng bị báo cáo.
 * - Xử lý RESOLVED/REJECTED kèm ghi chú bắt buộc; cập nhật `handled_by/at` (BR13).
 * - Chặn xử lý lại báo cáo đã được xử lý.
 */

type ReportWithPeople = Report & {
  reporter?: { id: number; fullName: string; email: string } | null;
  handler?: { id: number; fullName: string; email: string } | null;
};

const HANDLED_STATUSES: ReportStatus[] = ['RESOLVED', 'REJECTED'];

function toIso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

/** Khóa định danh đối tượng bị báo cáo để tra nhãn trong một lần gom nhóm. */
function targetKey(type: ReportTargetType, id: number): string {
  return `${type}:${id}`;
}

/** Liên kết công khai tới đối tượng bị báo cáo (nếu có). */
function toTargetHref(type: ReportTargetType, slug: string | null): string | null {
  if (!slug) return null;
  if (type === 'JOB') return `/jobs/${slug}`;
  // Doanh nghiệp chưa có trang công khai nên không tạo liên kết để tránh dẫn tới trang không tồn tại.
  return null;
}

function toAdminReportListItemDto(report: ReportWithPeople, targetLabel: string | null): AdminReportListItemDto {
  return {
    id: report.id,
    targetType: report.targetType,
    targetId: report.targetId,
    targetLabel,
    reason: report.reason,
    reporterName: report.reporter?.fullName ?? null,
    reporterEmail: report.reporter?.email ?? null,
    status: report.status,
    createdAt: report.createdAt.toISOString(),
    handledAt: toIso(report.handledAt),
  };
}

/** Ghi nhật ký hoạt động; lỗi nhật ký không làm hỏng luồng nghiệp vụ chính (BR13). */
async function safeAudit(input: Parameters<typeof AuditLogRepository.create>[0]): Promise<void> {
  try {
    await AuditLogRepository.create(input);
  } catch (error) {
    console.error('[audit] Không ghi được audit log xử lý báo cáo:', error);
  }
}

export class AdminReportService {
  /** Tra nhãn đối tượng bị báo cáo cho một tập báo cáo (gom nhóm theo `target_type`). */
  private static async resolveLabelMap(reports: Report[]): Promise<Map<string, string>> {
    const grouped = new Map<ReportTargetType, Set<number>>();
    for (const report of reports) {
      const ids = grouped.get(report.targetType) ?? new Set<number>();
      ids.add(report.targetId);
      grouped.set(report.targetType, ids);
    }

    const labels = new Map<string, string>();
    for (const [type, idSet] of grouped) {
      const records = await ReportRepository.resolveTargets(type, Array.from(idSet));
      for (const record of records) {
        labels.set(targetKey(type, record.id), record.label);
      }
    }
    return labels;
  }

  /** T19.2 — danh sách báo cáo kèm lọc trạng thái/loại đối tượng, phân trang và nhãn đối tượng. */
  static async list(query: AdminReportListQuery): Promise<AdminReportListDto> {
    const { rows, count } = await ReportRepository.list(query);
    const labels = await AdminReportService.resolveLabelMap(rows);

    return {
      items: rows.map((report) =>
        toAdminReportListItemDto(report as ReportWithPeople, labels.get(targetKey(report.targetType, report.targetId)) ?? null),
      ),
      page: query.page,
      pageSize: query.pageSize,
      total: count,
      totalPages: Math.max(1, Math.ceil(count / query.pageSize)),
    };
  }

  /** T19.2 — chi tiết báo cáo kèm người xử lý và đối tượng bị báo cáo. */
  static async getDetail(id: number): Promise<AdminReportDetailDto> {
    const report = (await ReportRepository.findDetailById(id)) as ReportWithPeople | null;
    if (!report) {
      throw new ApiError(404, 'Không tìm thấy báo cáo vi phạm.');
    }

    const [targetRecord] = await ReportRepository.resolveTargets(report.targetType, [report.targetId]);
    const target: ReportTargetSummaryDto = {
      type: report.targetType,
      id: report.targetId,
      label: targetRecord?.label ?? null,
      subtitle: targetRecord?.subtitle ?? null,
      href: toTargetHref(report.targetType, targetRecord?.slug ?? null),
      exists: Boolean(targetRecord),
    };

    return {
      ...toAdminReportListItemDto(report, targetRecord?.label ?? null),
      description: report.description,
      resolutionNote: report.resolutionNote,
      handledById: report.handledBy,
      handledByName: report.handler?.fullName ?? null,
      target,
    };
  }

  /** T19.2 — xử lý báo cáo (RESOLVED/REJECTED) với ghi chú bắt buộc; chặn xử lý lại. */
  static async handle(
    adminId: number,
    reportId: number,
    input: Record<string, unknown>,
    context: RequestContext,
  ): Promise<AdminReportDetailDto> {
    const { values, errors } = validateReportHandleInput(input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu xử lý báo cáo không hợp lệ.', errors);
    }

    const report = await ReportRepository.findById(reportId);
    if (!report) {
      throw new ApiError(404, 'Không tìm thấy báo cáo vi phạm.');
    }
    if (HANDLED_STATUSES.includes(report.status)) {
      throw new ApiError(409, 'Báo cáo vi phạm đã được xử lý.');
    }

    const decision = values.decision as AdminReportDecision;
    const handledAt = new Date();

    await ReportRepository.updateStatus(reportId, {
      status: decision,
      handledBy: adminId,
      resolutionNote: values.resolutionNote,
      handledAt,
    });

    await safeAudit({
      userId: adminId,
      action: decision === 'RESOLVED' ? 'REPORT_RESOLVED' : 'REPORT_REJECTED',
      entityType: 'report',
      entityId: reportId,
      oldValues: { status: report.status },
      newValues: { status: decision, resolutionNote: values.resolutionNote },
      ipAddress: context.ipAddress ?? null,
      userAgent: context.userAgent ?? null,
    });

    return AdminReportService.getDetail(reportId);
  }
}
