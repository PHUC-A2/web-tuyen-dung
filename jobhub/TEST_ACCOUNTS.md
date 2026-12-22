# Tài khoản kiểm thử JobHub

> Danh sách toàn bộ tài khoản dùng để kiểm thử hệ thống (môi trường phát triển cục bộ).
> **KHÔNG dùng cho môi trường thật.** Tất cả mật khẩu dưới đây là mật khẩu kiểm thử.
>
> Đăng nhập tại: <http://localhost:3000/login>

## 1. Tài khoản chuẩn (được tạo tự động bởi seeder)

### ADMIN — Quản trị viên
| Trường | Giá trị |
| --- | --- |
| Email | `admin@jobhub.vn` |
| Mật khẩu | `Admin@12345` |
| Vai trò | ADMIN |

Đổi email / mật khẩu / tên của ADMIN **ngay trong file `.env`**:

```dotenv
SEED_ADMIN_EMAIL=admin@jobhub.vn
SEED_ADMIN_PASSWORD=Admin@12345
SEED_ADMIN_NAME=Quản trị viên hệ thống
```

Sau khi sửa `.env` và **khởi động lại server**, hệ thống tự cập nhật tài khoản ADMIN
trong CSDL (email + họ tên + mật khẩu). Không cần sửa mã nguồn hay chạy SQL thủ công.

### STUDENT — Sinh viên
| Trường | Giá trị |
| --- | --- |
| Email | `student@jobhub.vn` |
| Mật khẩu | `Test@12345` |
| Vai trò | STUDENT |
| Hồ sơ kèm sẵn | Học vấn (ĐH Bách khoa Hà Nội — CNTT), kỹ năng JavaScript/React/Node.js, 1 kinh nghiệm, 1 dự án, mong muốn làm việc HYBRID |

### EMPLOYER — Nhà tuyển dụng
| Trường | Giá trị |
| --- | --- |
| Email | `employer@jobhub.vn` |
| Mật khẩu | `Test@12345` |
| Vai trò | EMPLOYER |
| Công ty kèm sẵn | "Công ty Kiểm thử JobHub" (đã xác minh VERIFIED) |

## 2. Tạo lại / đặt lại tài khoản kiểm thử

```bash
# Chạy toàn bộ seeder (bao gồm tài khoản kiểm thử + ADMIN mặc định)
npm run db:seed

# Hoặc chỉ chạy riêng seeder tài khoản kiểm thử
npx sequelize-cli db:seed --seed 20261222000104-seed-test-accounts.js
```

Mật khẩu chung của STUDENT/EMPLOYER có thể đổi qua biến `SEED_TEST_PASSWORD` trong `.env`.

## 3. Tài khoản phát sinh trong quá trình kiểm thử (mật khẩu không lưu lại)

Các tài khoản dưới đây đã tồn tại trong CSDL nhưng mật khẩu được lưu dạng băm (không đọc ngược được).
Cần dùng chức năng **Quên mật khẩu** để đặt lại nếu muốn đăng nhập.

| Email | Vai trò | Trạng thái | Ghi chú |
| --- | --- | --- | --- |
| `sayfaoa.k64cntt-a@utb.edu.vn` | STUDENT | ACTIVE | Có hồ sơ sinh viên đầy đủ |
| `employer.t08@jobhub.vn` | EMPLOYER | ACTIVE | Sở hữu công ty "Cong ty T08 ABC" + tin "Thuc tap sinh Frontend (T08)" |
| `verify.t04t05.1797936025089@example.com` | STUDENT | PENDING_EMAIL | Chưa xác thực email |
| `hrba@gmail.com` | EMPLOYER | PENDING_EMAIL | Chưa xác thực email |
| `phucban297@gmail.com` | EMPLOYER | PENDING_EMAIL | Chưa xác thực email |
