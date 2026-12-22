import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';

/** Bảng 5: `majors` — Danh mục ngành học. */
export class Major extends Model<InferAttributes<Major>, InferCreationAttributes<Major>> {
  declare id: CreationOptional<number>;
  declare name: string;
  declare code: string | null;
  declare description: string | null;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
}

Major.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    code: {
      type: DataTypes.STRING(50),
      allowNull: true,
      unique: true,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    createdAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: 'Major',
    tableName: 'majors',
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [{ fields: ['name'], name: 'idx_majors_name' }],
  },
);
