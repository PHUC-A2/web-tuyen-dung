import { Sequelize } from 'sequelize';
import { env } from './env';

/**
 * Kết nối Sequelize (singleton) tới CSDL MySQL "jobhub".
 * Ở môi trường development, instance được giữ trên globalThis để tránh
 * tạo mới kết nối mỗi lần hot-reload.
 */
const globalForSequelize = globalThis as unknown as {
  sequelize?: Sequelize;
};

export const sequelize =
  globalForSequelize.sequelize ??
  new Sequelize(env.db.name, env.db.user, env.db.password, {
    host: env.db.host,
    port: env.db.port,
    dialect: 'mysql',
    dialectOptions: {
      // Cho phép xác thực caching_sha2_password khi kết nối cục bộ không dùng TLS.
      allowPublicKeyRetrieval: true,
    },
    logging: env.isDevelopment
      ? (message: string) => console.log(`[sequelize] ${message}`)
      : false,
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
    define: {
      underscored: true,
      timestamps: true,
      freezeTableName: true,
    },
  });

if (!env.isProduction) {
  globalForSequelize.sequelize = sequelize;
}

export type DatabaseStatus = {
  status: 'connected' | 'disconnected';
  message?: string;
};

/** Kiểm tra kết nối CSDL, dùng cho endpoint health-check. */
export async function checkDatabaseConnection(): Promise<DatabaseStatus> {
  try {
    await sequelize.authenticate();
    return { status: 'connected' };
  } catch (error) {
    return {
      status: 'disconnected',
      message:
        error instanceof Error ? error.message : 'Lỗi kết nối CSDL không xác định',
    };
  }
}
