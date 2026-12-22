/**
 * DTO cho T20.1 — Dashboard thống kê (UC26).
 * Admin xem số lượng sinh viên, doanh nghiệp, tin tuyển dụng và đơn ứng tuyển theo khoảng thời gian.
 */

/** Bộ lọc khoảng thời gian dạng `YYYY-MM-DD`; mặc định 12 tháng gần nhất nếu bỏ trống. */
export interface AdminStatisticsQuery {
  from: string;
  to: string;
}

/** Số liệu tổng hợp trong khoảng thời gian đã chọn. */
export interface AdminStatisticsTotalsDto {
  students: number;
  companies: number;
  jobs: number;
  applications: number;
}

/** Một điểm dữ liệu theo tháng dùng cho biểu đồ. */
export interface AdminStatisticsSeriesPointDto {
  /** Khóa kỳ dạng `YYYY-MM`. */
  period: string;
  /** Nhãn hiển thị dạng `MM/YYYY`. */
  label: string;
  students: number;
  jobs: number;
  applications: number;
}

/** Tóm tắt doanh nghiệp đang chờ xác minh (hiển thị nhanh trên dashboard). */
export interface AdminPendingCompanyDto {
  id: number;
  name: string;
  slug: string;
  industryName: string | null;
  createdAt: string;
}

export interface AdminStatisticsDto {
  range: { from: string; to: string };
  totals: AdminStatisticsTotalsDto;
  series: AdminStatisticsSeriesPointDto[];
  pendingCompanies: AdminPendingCompanyDto[];
  pendingCompaniesTotal: number;
}
