import { MatchingConfiguration } from '@/models';
import type { Transaction } from 'sequelize';

/**
 * Repository cho bảng `matching_configurations` (T11).
 * Mỗi lần cập nhật trọng số tạo một `version` mới; chỉ một cấu hình `is_active`.
 */

export interface CreateMatchingConfigurationInput {
  version: number;
  skillWeight: number;
  majorWeight: number;
  levelWeight: number;
  workModeWeight: number;
  locationWeight: number;
  portfolioWeight: number;
  thresholdVeryHigh: number;
  thresholdGood: number;
  thresholdFair: number;
  isActive: boolean;
  createdBy: number;
}

/** Chuyển giá trị số sang chuỗi để khớp kiểu DECIMAL(5,2) của Sequelize. */
function toDecimal(value: number): string {
  return value.toFixed(2);
}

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

  /** Version lớn nhất hiện có (0 khi chưa có cấu hình nào) — dùng để sinh version mới. */
  static async getMaxVersion(): Promise<number> {
    const max = await MatchingConfiguration.max('version');
    return typeof max === 'number' ? max : 0;
  }

  /** Tạo phiên bản cấu hình mới (T19.1). */
  static create(
    input: CreateMatchingConfigurationInput,
    transaction?: Transaction,
  ): Promise<MatchingConfiguration> {
    return MatchingConfiguration.create(
      {
        version: input.version,
        skillWeight: toDecimal(input.skillWeight),
        majorWeight: toDecimal(input.majorWeight),
        levelWeight: toDecimal(input.levelWeight),
        workModeWeight: toDecimal(input.workModeWeight),
        locationWeight: toDecimal(input.locationWeight),
        portfolioWeight: toDecimal(input.portfolioWeight),
        thresholdVeryHigh: toDecimal(input.thresholdVeryHigh),
        thresholdGood: toDecimal(input.thresholdGood),
        thresholdFair: toDecimal(input.thresholdFair),
        isActive: input.isActive,
        createdBy: input.createdBy,
      },
      { transaction },
    );
  }

  /** Vô hiệu hóa toàn bộ cấu hình đang hoạt động (đảm bảo chỉ còn 1 bản active). */
  static async deactivateAll(transaction?: Transaction): Promise<void> {
    await MatchingConfiguration.update(
      { isActive: false },
      { where: { isActive: true }, transaction },
    );
  }
}

