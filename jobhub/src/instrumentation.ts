/**
 * Hook của Next.js chạy MỘT LẦN khi server khởi động (file convention `instrumentation`).
 * Dùng để đồng bộ tài khoản ADMIN mặc định từ `.env` xuống CSDL, giúp đổi email /
 * họ tên / mật khẩu admin chỉ bằng cách sửa `.env` rồi khởi động lại server.
 */
export async function register(): Promise<void> {
  // Chỉ chạy trong Node.js runtime (bỏ qua Edge runtime).
  if (process.env.NEXT_RUNTIME !== 'nodejs') {
    return;
  }

  try {
    const { syncAdminAccount } = await import('@/lib/admin-sync');
    await syncAdminAccount();
    console.log('[instrumentation] Đã đồng bộ tài khoản ADMIN từ .env');
  } catch (error) {
    // Không làm sập server nếu CSDL chưa sẵn sàng (ví dụ chưa chạy migration/seed).
    console.error('[instrumentation] Không thể đồng bộ tài khoản ADMIN:', error);
  }
}
