import { User } from '@/models';
import { env } from '@/lib/env';
import { hashPassword, verifyPassword } from '@/lib/password';

/**
 * Đồng bộ tài khoản ADMIN mặc định theo cấu hình trong `.env`.
 *
 * Cơ chế: khi thay `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` / `SEED_ADMIN_NAME`
 * trong `.env` rồi khởi động lại server, hàm này tự cập nhật lại tài khoản ADMIN
 * trong CSDL (email, họ tên, mật khẩu). Nếu CSDL chưa có ADMIN nào thì tạo mới.
 *
 * Tài khoản được quản lý là ADMIN cũ nhất (id nhỏ nhất) — tức tài khoản mặc định.
 */
export async function syncAdminAccount(): Promise<void> {
  const { email, password, fullName } = env.seedAdmin;

  const admin = await User.findOne({ where: { role: 'ADMIN' }, order: [['id', 'ASC']] });

  if (!admin) {
    await User.create({
      email,
      passwordHash: await hashPassword(password),
      fullName,
      role: 'ADMIN',
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
    });
    return;
  }

  admin.email = email;
  admin.fullName = fullName;
  admin.role = 'ADMIN';
  admin.status = 'ACTIVE';
  admin.emailVerifiedAt = admin.emailVerifiedAt ?? new Date();

  if (!(await verifyPassword(password, admin.passwordHash))) {
    admin.passwordHash = await hashPassword(password);
  }

  if (admin.changed()) {
    await admin.save();
  }
}
