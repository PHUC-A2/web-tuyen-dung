/* eslint-disable @typescript-eslint/no-require-imports -- sequelize-cli yêu cầu CommonJS */
require('dotenv').config();

/**
 * Cấu hình Sequelize CLI cho các môi trường development / test / production.
 * Thông tin kết nối được đọc từ `.env`, không hardcode.
 */
const base = {
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  dialect: 'mysql',
  dialectOptions: {
    // Cho phép xác thực caching_sha2_password khi kết nối cục bộ không dùng TLS.
    allowPublicKeyRetrieval: true,
  },
  define: {
    underscored: true,
    timestamps: true,
    freezeTableName: true,
  },
};

module.exports = {
  development: { ...base, logging: console.log },
  test: { ...base, logging: false },
  production: { ...base, logging: false },
};
