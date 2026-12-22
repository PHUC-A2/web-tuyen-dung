/**
 * Middleware xác thực & phân quyền (T03.4).
 *
 * Lưu ý: đây là middleware nghiệp vụ (hàm được gọi trong Route Handler / Server Component),
 * KHÔNG phải `middleware.ts` cấp ứng dụng của Next.js (đã được đổi tên thành `proxy.ts` ở Next 16).
 */
export {
  readCookie,
  requestContext,
  requireAuth,
  resolveSessionIdentity,
  applyAuthCookies,
  getServerAuthContext,
} from './auth';
export { hasRole, requireRole, requireServerRole } from './roleGuard';
