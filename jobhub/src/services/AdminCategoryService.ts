import { ApiError } from '@/lib/http';
import { hasErrors, validateCatalogInput } from '@/lib/validation';
import { AuditLogRepository, CatalogRepository, type CatalogRow } from '@/repositories';
import type { RequestContext } from '@/types/auth';
import type {
  AdminCatalogItemDto,
  AdminCatalogListDto,
  AdminCatalogListQuery,
  CatalogType,
} from '@/types/catalog';

/**
 * Nghiệp vụ quản lý danh mục dùng chung (T18.2 — UC23): trường học, ngành học, kỹ năng, lĩnh vực.
 *
 * - Đọc danh sách (kể cả mục đã ngừng dùng) kèm lọc, tìm kiếm, phân trang.
 * - Thêm/sửa có kiểm tra trùng `name`/`code`.
 * - Ngừng dùng (`is_active = FALSE`) thay vì xóa khi mục đang được tham chiếu; chỉ xóa cứng khi
 *   chưa phát sinh dữ liệu liên quan (BR14).
 * - Mọi thao tác ghi `audit_logs` (BR13).
 */

/** Tên `entity_type` trong `audit_logs` theo từng loại danh mục. */
const CATALOG_ENTITY_TYPE: Record<CatalogType, string> = {
  universities: 'university',
  majors: 'major',
  skills: 'skill',
  industries: 'industry',
};

function toAdminCatalogItemDto(row: CatalogRow, referenceCount: number): AdminCatalogItemDto {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    category: row.category,
    description: row.description,
    address: row.address,
    province: row.province,
    isActive: row.isActive,
    referenceCount,
    createdAt: row.createdAt.toISOString(),
  };
}

function toTotalPages(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

/** Ghi nhật ký hoạt động; lỗi nhật ký không làm hỏng luồng nghiệp vụ chính (BR13). */
async function safeAudit(input: Parameters<typeof AuditLogRepository.create>[0]): Promise<void> {
  try {
    await AuditLogRepository.create(input);
  } catch (error) {
    console.error('[audit] Không ghi được audit log danh mục:', error);
  }
}

export class AdminCategoryService {
  /** T18.2 — danh sách danh mục kèm lọc trạng thái, từ khóa, phân trang và số tham chiếu. */
  static async list(type: CatalogType, query: AdminCatalogListQuery): Promise<AdminCatalogListDto> {
    const { rows, count } = await CatalogRepository.listAll(type, query);
    const items = await Promise.all(
      rows.map(async (row) => toAdminCatalogItemDto(row, await CatalogRepository.countReferences(type, row.id))),
    );

    return {
      items,
      page: query.page,
      pageSize: query.pageSize,
      total: count,
      totalPages: toTotalPages(count, query.pageSize),
    };
  }

  /** T18.2 — thêm mục danh mục mới; chặn trùng tên/mã. */
  static async create(
    type: CatalogType,
    input: Record<string, unknown>,
    adminId: number,
    context: RequestContext,
  ): Promise<AdminCatalogItemDto> {
    const { values, errors } = validateCatalogInput(type, input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu danh mục không hợp lệ.', errors);
    }

    await AdminCategoryService.assertUnique(type, values.name, values.code);

    const created = await CatalogRepository.create(type, values);
    await safeAudit({
      userId: adminId,
      action: 'CATALOG_CREATED',
      entityType: CATALOG_ENTITY_TYPE[type],
      entityId: created.id,
      newValues: { name: created.name, code: created.code, category: created.category },
      ipAddress: context.ipAddress ?? null,
      userAgent: context.userAgent ?? null,
    });

    return toAdminCatalogItemDto(created, 0);
  }

  /** T18.2 — sửa mục danh mục; chặn trùng tên/mã với mục khác. */
  static async update(
    type: CatalogType,
    id: number,
    input: Record<string, unknown>,
    adminId: number,
    context: RequestContext,
  ): Promise<AdminCatalogItemDto> {
    const { values, errors } = validateCatalogInput(type, input);
    if (hasErrors(errors)) {
      throw new ApiError(422, 'Dữ liệu danh mục không hợp lệ.', errors);
    }

    const existing = await CatalogRepository.findById(type, id);
    if (!existing) {
      throw new ApiError(404, 'Không tìm thấy mục danh mục.');
    }

    await AdminCategoryService.assertUnique(type, values.name, values.code, id);
    await CatalogRepository.update(type, id, values);

    await safeAudit({
      userId: adminId,
      action: 'CATALOG_UPDATED',
      entityType: CATALOG_ENTITY_TYPE[type],
      entityId: id,
      oldValues: {
        name: existing.name,
        code: existing.code,
        category: existing.category,
        isActive: existing.isActive,
      },
      newValues: { name: values.name, code: values.code, category: values.category, isActive: values.isActive },
      ipAddress: context.ipAddress ?? null,
      userAgent: context.userAgent ?? null,
    });

    const updated = await CatalogRepository.findById(type, id);
    const referenceCount = await CatalogRepository.countReferences(type, id);
    return toAdminCatalogItemDto(updated ?? existing, referenceCount);
  }

  /**
   * T18.2 — xóa/ngừng dùng mục danh mục. Mục đang được tham chiếu sẽ chuyển sang
   * `is_active = FALSE` (ngừng dùng) thay vì xóa cứng (BR14).
   */
  static async remove(
    type: CatalogType,
    id: number,
    adminId: number,
    context: RequestContext,
  ): Promise<{ deleted: boolean; deactivated: boolean }> {
    const existing = await CatalogRepository.findById(type, id);
    if (!existing) {
      throw new ApiError(404, 'Không tìm thấy mục danh mục.');
    }

    const referenceCount = await CatalogRepository.countReferences(type, id);

    if (referenceCount > 0) {
      await CatalogRepository.update(type, id, {
        name: existing.name,
        code: existing.code,
        category: existing.category,
        description: existing.description,
        address: existing.address,
        province: existing.province,
        isActive: false,
      });
      await safeAudit({
        userId: adminId,
        action: 'CATALOG_DEACTIVATED',
        entityType: CATALOG_ENTITY_TYPE[type],
        entityId: id,
        oldValues: { isActive: existing.isActive, referenceCount },
        newValues: { isActive: false },
        ipAddress: context.ipAddress ?? null,
        userAgent: context.userAgent ?? null,
      });
      return { deleted: false, deactivated: true };
    }

    await CatalogRepository.destroy(type, id);
    await safeAudit({
      userId: adminId,
      action: 'CATALOG_DELETED',
      entityType: CATALOG_ENTITY_TYPE[type],
      entityId: id,
      oldValues: { name: existing.name, code: existing.code },
      ipAddress: context.ipAddress ?? null,
      userAgent: context.userAgent ?? null,
    });
    return { deleted: true, deactivated: false };
  }

  /** Kiểm tra trùng `name` (mọi danh mục) và `code` (chỉ trường/ngành), bỏ qua chính mục đang sửa. */
  private static async assertUnique(
    type: CatalogType,
    name: string,
    code: string | null,
    ignoreId?: number,
  ): Promise<void> {
    const sameName = await CatalogRepository.findByName(type, name);
    if (sameName && sameName.id !== ignoreId) {
      throw new ApiError(409, 'Tên danh mục đã tồn tại.', {
        name: 'Tên danh mục này đã tồn tại, vui lòng chọn tên khác.',
      });
    }

    if (code && (type === 'universities' || type === 'majors')) {
      const sameCode = await CatalogRepository.findByCode(type, code);
      if (sameCode && sameCode.id !== ignoreId) {
        throw new ApiError(409, 'Mã danh mục đã tồn tại.', {
          code: 'Mã danh mục này đã tồn tại, vui lòng chọn mã khác.',
        });
      }
    }
  }
}
