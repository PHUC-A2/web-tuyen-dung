import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';

/** Bảng 7: `industries` — Danh mục lĩnh vực hoạt động. */
export class Industry extends Model<
  InferAttributes<Industry>,
  InferCreationAttributes<Industry>
> {
  declare id: CreationOptional<number>;
  declare name: string;
  declare description: string | null;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
}

Industry.init(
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
    modelName: 'Industry',
    tableName: 'industries',
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [{ fields: ['name'], name: 'idx_industries_name' }],
  },
);
