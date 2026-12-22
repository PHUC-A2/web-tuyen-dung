import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';

/**
 * Bảng 26: `saved_candidates` — Sinh viên được nhà tuyển dụng lưu.
 * Ràng buộc UNIQUE `(employer_user_id, student_id)`.
 */
export class SavedCandidate extends Model<
  InferAttributes<SavedCandidate>,
  InferCreationAttributes<SavedCandidate>
> {
  declare id: CreationOptional<number>;
  declare employerUserId: number;
  declare studentId: number;
  declare createdAt: CreationOptional<Date>;
}

SavedCandidate.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    employerUserId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    studentId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    createdAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: 'SavedCandidate',
    tableName: 'saved_candidates',
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [
      {
        unique: true,
        fields: ['employer_user_id', 'student_id'],
        name: 'uq_saved_candidates_employer_student',
      },
      { fields: ['student_id'], name: 'idx_saved_candidates_student' },
    ],
  },
);
