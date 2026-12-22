import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';

/** Bảng 4: `universities` — Danh mục trường đại học. */
export class University extends Model<
  InferAttributes<University>,
  InferCreationAttributes<University>
> {
  declare id: CreationOptional<number>;
  declare name: string;
  declare code: string | null;
  declare address: string | null;
  declare province: string | null;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
}

University.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    code: {
      type: DataTypes.STRING(50),
      allowNull: true,
      unique: true,
    },
    address: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    province: {
      type: DataTypes.STRING(100),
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
    modelName: 'University',
    tableName: 'universities',
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [{ fields: ['name'], name: 'idx_universities_name' }],
  },
);
