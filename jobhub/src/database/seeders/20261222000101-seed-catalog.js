'use strict';

/**
 * T02.5 — Seeder dữ liệu danh mục nền: universities, majors, skills, industries.
 * Chạy idempotent: chỉ chèn các bản ghi chưa tồn tại (dựa trên mã/tên định danh).
 */

const UNIVERSITIES = [
  { name: 'Đại học Bách khoa Hà Nội', code: 'HUST', province: 'Hà Nội', address: '1 Đại Cồ Việt, Hai Bà Trưng', is_active: true },
  { name: 'Đại học Quốc gia Hà Nội', code: 'VNU', province: 'Hà Nội', address: '144 Xuân Thủy, Cầu Giấy', is_active: true },
  { name: 'Đại học Bách khoa - ĐHQG TP.HCM', code: 'HCMUT', province: 'TP. Hồ Chí Minh', address: '268 Lý Thường Kiệt, Quận 10', is_active: true },
  { name: 'Đại học Công nghệ thông tin - ĐHQG TP.HCM', code: 'UIT', province: 'TP. Hồ Chí Minh', address: 'Khu phố 6, Linh Trung, Thủ Đức', is_active: true },
  { name: 'Đại học Kinh tế Quốc dân', code: 'NEU', province: 'Hà Nội', address: '207 Giải Phóng, Hai Bà Trưng', is_active: true },
  { name: 'Đại học FPT', code: 'FPTU', province: 'Hà Nội', address: 'Khu công nghệ cao Hòa Lạc, Thạch Thất', is_active: true },
  { name: 'Đại học Duy Tân', code: 'DTU', province: 'Đà Nẵng', address: '254 Nguyễn Văn Linh, Thanh Khê', is_active: true },
  { name: 'Đại học Cần Thơ', code: 'CTU', province: 'Cần Thơ', address: 'Khu II, đường 3/2, Ninh Kiều', is_active: true },
];

const MAJORS = [
  { name: 'Công nghệ thông tin', code: 'CNTT', is_active: true },
  { name: 'Khoa học máy tính', code: 'KHM', is_active: true },
  { name: 'Kỹ thuật phần mềm', code: 'KTPM', is_active: true },
  { name: 'Hệ thống thông tin', code: 'HTTT', is_active: true },
  { name: 'An toàn thông tin', code: 'ATTT', is_active: true },
  { name: 'Trí tuệ nhân tạo', code: 'AI', is_active: true },
  { name: 'Quản trị kinh doanh', code: 'QTKD', is_active: true },
  { name: 'Marketing', code: 'MKT', is_active: true },
  { name: 'Kế toán', code: 'KT', is_active: true },
  { name: 'Tài chính - Ngân hàng', code: 'TCNH', is_active: true },
  { name: 'Ngôn ngữ Anh', code: 'NNA', is_active: true },
  { name: 'Thiết kế đồ họa', code: 'TKDH', is_active: true },
];

const SKILLS = [
  { name: 'JavaScript', category: 'TECHNICAL', is_active: true },
  { name: 'TypeScript', category: 'TECHNICAL', is_active: true },
  { name: 'React', category: 'TECHNICAL', is_active: true },
  { name: 'Next.js', category: 'TECHNICAL', is_active: true },
  { name: 'Node.js', category: 'TECHNICAL', is_active: true },
  { name: 'Java', category: 'TECHNICAL', is_active: true },
  { name: 'Spring Boot', category: 'TECHNICAL', is_active: true },
  { name: 'Python', category: 'TECHNICAL', is_active: true },
  { name: 'PHP', category: 'TECHNICAL', is_active: true },
  { name: 'Laravel', category: 'TECHNICAL', is_active: true },
  { name: 'C#', category: 'TECHNICAL', is_active: true },
  { name: '.NET', category: 'TECHNICAL', is_active: true },
  { name: 'SQL', category: 'TECHNICAL', is_active: true },
  { name: 'MySQL', category: 'TECHNICAL', is_active: true },
  { name: 'MongoDB', category: 'TECHNICAL', is_active: true },
  { name: 'Docker', category: 'TECHNICAL', is_active: true },
  { name: 'Git', category: 'TECHNICAL', is_active: true },
  { name: 'HTML/CSS', category: 'TECHNICAL', is_active: true },
  { name: 'Tailwind CSS', category: 'TECHNICAL', is_active: true },
  { name: 'REST API', category: 'TECHNICAL', is_active: true },
  { name: 'Figma', category: 'TECHNICAL', is_active: true },
  { name: 'Kiểm thử đơn vị', category: 'TECHNICAL', is_active: true },
  { name: 'Giao tiếp', category: 'SOFT', is_active: true },
  { name: 'Làm việc nhóm', category: 'SOFT', is_active: true },
  { name: 'Quản lý thời gian', category: 'SOFT', is_active: true },
  { name: 'Giải quyết vấn đề', category: 'SOFT', is_active: true },
  { name: 'Tư duy phản biện', category: 'SOFT', is_active: true },
  { name: 'Thuyết trình', category: 'SOFT', is_active: true },
  { name: 'Tiếng Anh', category: 'LANGUAGE', is_active: true },
  { name: 'Tiếng Nhật', category: 'LANGUAGE', is_active: true },
  { name: 'Tiếng Hàn', category: 'LANGUAGE', is_active: true },
  { name: 'Tiếng Trung', category: 'LANGUAGE', is_active: true },
];

const INDUSTRIES = [
  { name: 'Công nghệ thông tin', is_active: true },
  { name: 'Tài chính - Ngân hàng', is_active: true },
  { name: 'Thương mại điện tử', is_active: true },
  { name: 'Giáo dục - Đào tạo', is_active: true },
  { name: 'Y tế - Sức khỏe', is_active: true },
  { name: 'Sản xuất - Chế tạo', is_active: true },
  { name: 'Marketing - Truyền thông', is_active: true },
  { name: 'Bất động sản', is_active: true },
  { name: 'Du lịch - Khách sạn', is_active: true },
  { name: 'Logistics - Vận tải', is_active: true },
];

/**
 * Chèn các bản ghi chưa tồn tại dựa trên một cột định danh duy nhất.
 * @param {import('sequelize').QueryInterface} queryInterface
 * @param {string} table
 * @param {Array<object>} rows
 * @param {string} keyField
 */
async function insertMissing(queryInterface, table, rows, keyField) {
  const [existingRows] = await queryInterface.sequelize.query(
    `SELECT \`${keyField}\` AS \`k\` FROM \`${table}\``,
  );
  const existing = new Set(existingRows.map((row) => row.k));
  const toInsert = rows.filter((row) => !existing.has(row[keyField]));

  if (toInsert.length > 0) {
    await queryInterface.bulkInsert(table, toInsert);
  }

  return toInsert.length;
}

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await insertMissing(queryInterface, 'universities', UNIVERSITIES, 'code');
    await insertMissing(queryInterface, 'majors', MAJORS, 'code');
    await insertMissing(queryInterface, 'skills', SKILLS, 'name');
    await insertMissing(queryInterface, 'industries', INDUSTRIES, 'name');
  },

  async down(queryInterface, Sequelize) {
    const { Op } = Sequelize;
    await queryInterface.bulkDelete('universities', {
      code: { [Op.in]: UNIVERSITIES.map((item) => item.code) },
    });
    await queryInterface.bulkDelete('majors', {
      code: { [Op.in]: MAJORS.map((item) => item.code) },
    });
    await queryInterface.bulkDelete('skills', {
      name: { [Op.in]: SKILLS.map((item) => item.name) },
    });
    await queryInterface.bulkDelete('industries', {
      name: { [Op.in]: INDUSTRIES.map((item) => item.name) },
    });
  },
};
