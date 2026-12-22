# JobHub — Student Career Connect

Nền tảng kết nối **sinh viên** với **doanh nghiệp** tuyển dụng: quản lý hồ sơ/CV, đăng tin tuyển dụng,
ghép nối (matching) theo tiêu chí, ứng tuyển — lời mời — thông báo, và khu vực quản trị (kiểm duyệt,
thống kê, nhật ký hệ thống).

---

## 1. Công nghệ sử dụng

| Thành phần | Công nghệ |
| --- | --- |
| Framework | Next.js 16 (App Router, Route Handlers) |
| Ngôn ngữ | TypeScript |
| Giao diện | Tailwind CSS v4 + SCSS (Design System nội bộ), Lucide React, Framer Motion |
| CSDL | MySQL 8 + Sequelize 6 (migration & seeder qua sequelize-cli) |
| Xác thực | JWT (Access + Refresh) qua HttpOnly Cookie, bcryptjs |
| Email | Nodemailer (OTP xác thực email / đặt lại mật khẩu) |
| Kiểm thử | Vitest |

Kiến trúc theo mô hình **MVC + Service + Repository**:
Route Handler (`src/app/api/**`) → Controller → Service (nghiệp vụ) → Repository (truy vấn CSDL).

---

## 2. Yêu cầu hệ thống

- **Node.js** ≥ 20
- **MySQL** ≥ 8.0 (đang chạy ở `localhost:3306`)
- Tài khoản SMTP (tùy chọn — chỉ cần khi muốn gửi OTP thật; nếu không, mã OTP được ghi ra log server)

---

## 3. Cài đặt

### Bước 1 — Cài phụ thuộc

```bash
npm install
```

### Bước 2 — Cấu hình biến môi trường

Sao chép file mẫu và điền thông tin thực tế:

```bash
cp .env.example .env
```

Các biến chính trong `.env`:

| Biến | Ý nghĩa | Mặc định |
| --- | --- | --- |
| `DB_HOST` / `DB_PORT` | Địa chỉ & cổng MySQL | `localhost` / `3306` |
| `DB_USER` / `DB_PASSWORD` | Tài khoản MySQL | `root` / _(rỗng)_ |
| `DB_NAME` | Tên CSDL | `jobhub` |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` | Cấu hình gửi email OTP | `smtp.gmail.com` / `587` |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Khoá ký JWT (**bắt buộc ở production**) | giá trị dev |
| `ACCESS_TOKEN_TTL_MINUTES` / `REFRESH_TOKEN_TTL_DAYS` | Thời hạn token | `15` / `30` |
| `OTP_TTL_MINUTES` / `OTP_MAX_ATTEMPTS` / `OTP_MAX_RESEND` / `OTP_RESEND_COOLDOWN_SECONDS` | Cấu hình OTP | `10` / `5` / `3` / `60` |
| `APP_URL` | URL gốc ứng dụng | `http://localhost:3000` |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` / `SEED_ADMIN_NAME` | Tài khoản ADMIN tạo bởi seeder | `admin@jobhub.vn` / … |

### Bước 3 — Tạo CSDL, chạy migration & seed

```bash
npx sequelize-cli db:create      # tạo CSDL jobhub (bỏ qua nếu đã có)
npm run db:migrate               # tạo toàn bộ bảng
npm run db:seed                  # nạp danh mục + tài khoản ADMIN + cấu hình matching
```

Seeder nạp sẵn: danh mục (trường học, ngành học, kỹ năng, lĩnh vực), **tài khoản ADMIN mặc định**
(`SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD`) và **cấu hình Matching** phiên bản đầu tiên.

> Hoàn tác: `npm run db:migrate:undo` và `npm run db:seed:undo`.

---

## 4. Chạy ứng dụng

```bash
npm run dev     # phát triển — http://localhost:3000
npm run build   # build production
npm run start   # chạy bản build
```

---

## 5. Kiểm thử & chất lượng mã

```bash
npm test        # chạy toàn bộ unit test (Vitest)
npm run lint    # kiểm tra ESLint
npx tsc --noEmit  # kiểm tra kiểu TypeScript
```

---

## 6. Tài khoản & phân quyền

Hệ thống có 3 vai trò (`USER_ROLES`):

| Vai trò | Khu vực | Mô tả |
| --- | --- | --- |
| `STUDENT` | `/dashboard`, `/profile`, `/cv`, `/matching`, `/applications`, `/invitations` | Quản lý hồ sơ, CV, tìm việc, ứng tuyển, nhận lời mời |
| `EMPLOYER` | `/company/**` | Quản lý doanh nghiệp, tin tuyển dụng, ứng viên, lời mời |
| `ADMIN` | `/admin/**` | Kiểm duyệt doanh nghiệp/tin tuyển dụng, danh mục, báo cáo, thống kê, nhật ký |

**Tài khoản ADMIN mặc định** (do seeder tạo): `admin@jobhub.vn` / `Admin@12345` (đổi qua `SEED_ADMIN_PASSWORD`).

Đăng nhập tại `/login`. Truy cập sai vai trò sẽ bị chuyển hướng; API trả `401` (chưa đăng nhập) / `403` (sai vai trò).

---

## 7. Route & API chính

**Giao diện**

- Công khai: `/`, `/jobs`, `/jobs/[slug]`
- Sinh viên: `/dashboard`, `/profile/**`, `/cv/**`, `/matching`, `/applications`, `/invitations`, `/notifications`
- Doanh nghiệp: `/company/**` (thông tin, xác minh, tin tuyển dụng, ứng viên, matching, lời mời)
- Quản trị: `/admin` (dashboard thống kê), `/admin/users`, `/admin/companies`, `/admin/jobs`,
  `/admin/categories` (trường/ngành/kỹ năng/lĩnh vực), `/admin/matching`, `/admin/reports`, `/admin/audit-logs`

**API** (đều trả `{ data }` khi thành công và `{ error: { message, fields } }` khi lỗi)

- Xác thực: `POST /api/register`, `/api/verify-email`, `/api/login`, `/api/logout`, `/api/logout-all`,
  `/api/refresh`, `/api/forgot-password`, `/api/reset-password`, `/api/change-password`, `GET /api/me`
- Sinh viên: `/api/profile/**`, `/api/resumes/**`, `/api/matching/**` (`/jobs`, `/candidates`, `/config`, `/recalculate`)
- Doanh nghiệp: `/api/company`, `/api/company/verification`, `/api/jobs/**`, `/api/candidates`, `/api/saved-candidates`, `/api/invitations/**`, `/api/applications/**`
- Quản trị: `/api/admin/users/**`, `/api/admin/companies/**`, `/api/admin/jobs/**`,
  `/api/admin/categories/**`, `/api/admin/reports/**`, `/api/admin/matching-config`,
  `GET /api/admin/statistics`, `GET /api/admin/audit-logs`

---

## 8. Cấu trúc thư mục

```
jobhub/
├── config/                 # Cấu hình Sequelize CLI
├── public/uploads/         # Tệp tải lên (avatar, CV)
└── src/
    ├── app/
    │   ├── (admin)/        # Nhóm route quản trị
    │   ├── (auth)/         # Đăng nhập / đăng ký / OTP
    │   ├── (client)/       # Trang công khai (trang chủ, tìm việc)
    │   ├── (portal)/       # Khu vực sinh viên & doanh nghiệp
    │   └── api/            # Route Handlers (chỉ gọi Controller)
    ├── components/         # UI dùng chung, layout, component theo nghiệp vụ
    ├── controllers/        # Tiếp nhận request → gọi Service → trả response
    ├── services/           # Nghiệp vụ
    ├── repositories/       # Truy vấn CSDL (Sequelize)
    ├── models/             # Định nghĩa bảng & quan hệ
    ├── database/           # migrations & seeders
    ├── middleware/         # Xác thực JWT, phân quyền theo vai trò
    ├── lib/                # Tiện ích (http, validation, motion, env, mail…)
    ├── styles/             # Design tokens (SCSS) & biến Tailwind
    └── types/              # DTO & enum dùng chung
```

---

## 9. Quy ước phát triển

- Mã nguồn/biến/field/enum dùng **tiếng Anh**; giao diện và thông báo lỗi dùng **tiếng Việt**.
- Không hardcode thông tin kết nối — đọc tập trung qua `src/lib/env.ts`.
- Mọi truy vấn CSDL đặt ở **Repository**; Route Handler không chứa nghiệp vụ.
- Thao tác thay đổi dữ liệu quan trọng đều ghi **nhật ký hệ thống** (`audit_logs`) để tra cứu ở `/admin/audit-logs`.
- Tuân thủ Design System trong `src/styles/_tokens.scss` và animation dùng chung ở `src/lib/motion.ts`
  (hỗ trợ `prefers-reduced-motion`).
