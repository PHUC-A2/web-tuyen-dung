import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '@/lib/database';
import { OTP_PURPOSES, type OtpPurpose } from '@/types/enums';

/**
 * Bảng 3: `email_otp_challenges` — OTP dùng chung cho xác thực email và đặt lại mật khẩu.
 * OTP chỉ lưu dạng băm (`otp_hash`), dùng một lần.
 */
export class EmailOtpChallenge extends Model<
  InferAttributes<EmailOtpChallenge>,
  InferCreationAttributes<EmailOtpChallenge>
> {
  declare id: CreationOptional<number>;
  declare userId: number;
  declare email: string;
  declare purpose: OtpPurpose;
  declare otpHash: string;
  declare expiresAt: Date;
  declare verifiedAt: Date | null;
  declare consumedAt: Date | null;
  declare attempts: CreationOptional<number>;
  declare maxAttempts: CreationOptional<number>;
  declare resendCount: CreationOptional<number>;
  declare lastSentAt: Date;
  declare requestIp: string | null;
  declare createdAt: CreationOptional<Date>;
}

EmailOtpChallenge.init(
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
    email: {
      type: DataTypes.STRING(191),
      allowNull: false,
    },
    purpose: {
      type: DataTypes.ENUM(...OTP_PURPOSES),
      allowNull: false,
    },
    otpHash: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    expiresAt: {
      type: DataTypes.DATE(3),
      allowNull: false,
    },
    verifiedAt: {
      type: DataTypes.DATE(3),
      allowNull: true,
    },
    consumedAt: {
      type: DataTypes.DATE(3),
      allowNull: true,
    },
    attempts: {
      type: DataTypes.TINYINT.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    maxAttempts: {
      type: DataTypes.TINYINT.UNSIGNED,
      allowNull: false,
      defaultValue: 5,
    },
    resendCount: {
      type: DataTypes.TINYINT.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    lastSentAt: {
      type: DataTypes.DATE(3),
      allowNull: false,
    },
    requestIp: {
      type: DataTypes.STRING(45),
      allowNull: true,
    },
    createdAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: 'EmailOtpChallenge',
    tableName: 'email_otp_challenges',
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [
      {
        fields: ['user_id', 'purpose', 'created_at'],
        name: 'idx_otp_user_purpose_created',
      },
      {
        fields: ['email', 'purpose', 'expires_at'],
        name: 'idx_otp_email_purpose_expires',
      },
    ],
  },
);
