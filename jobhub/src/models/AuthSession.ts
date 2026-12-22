import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';

/**
 * Bảng 2: `auth_sessions` — Phiên đăng nhập, quản lý refresh token (chỉ lưu hash)
 * và hỗ trợ refresh token rotation.
 */
export class AuthSession extends Model<
  InferAttributes<AuthSession>,
  InferCreationAttributes<AuthSession>
> {
  declare id: CreationOptional<number>;
  declare userId: number;
  declare refreshTokenHash: string;
  declare expiresAt: Date;
  declare revokedAt: Date | null;
  declare replacedBySessionId: number | null;
  declare ipAddress: string | null;
  declare userAgent: string | null;
  declare lastUsedAt: Date | null;
  declare createdAt: CreationOptional<Date>;
}

AuthSession.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
    },
    refreshTokenHash: {
      type: DataTypes.CHAR(64),
      allowNull: false,
      unique: true,
    },
    expiresAt: {
      type: DataTypes.DATE(3),
      allowNull: false,
    },
    revokedAt: {
      type: DataTypes.DATE(3),
      allowNull: true,
    },
    replacedBySessionId: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: true,
    },
    ipAddress: {
      type: DataTypes.STRING(45),
      allowNull: true,
    },
    userAgent: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    lastUsedAt: {
      type: DataTypes.DATE(3),
      allowNull: true,
    },
    createdAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: 'AuthSession',
    tableName: 'auth_sessions',
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [
      { fields: ['user_id', 'revoked_at'], name: 'idx_auth_sessions_user_revoked' },
    ],
  },
);
