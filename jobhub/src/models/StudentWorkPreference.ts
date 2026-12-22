import {
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';
import { WORK_MODES, type WorkMode } from '@/types/enums';

/**
 * Bảng 14: `student_work_preferences` — Hình thức làm việc mong muốn.
 * Khóa chính tổ hợp `(student_id, work_mode)`, cho phép nhiều lựa chọn.
 */
export class StudentWorkPreference extends Model<
  InferAttributes<StudentWorkPreference>,
  InferCreationAttributes<StudentWorkPreference>
> {
  declare studentId: number;
  declare workMode: WorkMode;
}

StudentWorkPreference.init(
  {
    studentId: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
    },
    workMode: {
      type: DataTypes.ENUM(...WORK_MODES),
      primaryKey: true,
    },
  },
  {
    sequelize,
    modelName: 'StudentWorkPreference',
    tableName: 'student_work_preferences',
    underscored: true,
    timestamps: false,
  },
);
