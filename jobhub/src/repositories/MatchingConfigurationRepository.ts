import { MatchingConfiguration } from '@/models';

/**
 * Repository cho bảng `matching_configurations` (T11).
 * Mỗi lần cập nhật trọng số tạo một `version` mới; chỉ một cấu hình `is_active`.
 */
export class MatchingConfigurationRepository {
  /** Cấu hình đang áp dụng (version cao nhất trong các cấu hình active). */
  static findActive(): Promise<MatchingConfiguration | null> {
    return MatchingConfiguration.findOne({
      where: { isActive: true },
      order: [
        ['version', 'DESC'],
        ['id', 'DESC'],
      ],
    });
  }

  static findById(id: number): Promise<MatchingConfiguration | null> {
    return MatchingConfiguration.findByPk(id);
  }

  static findByVersion(version: number): Promise<MatchingConfiguration | null> {
    return MatchingConfiguration.findOne({ where: { version } });
  }
}
