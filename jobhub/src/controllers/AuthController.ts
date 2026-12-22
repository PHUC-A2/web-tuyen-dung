import type { NextResponse } from 'next/server';
import { REFRESH_TOKEN_COOKIE, clearAuthCookies, setAuthCookies } from '@/lib/auth-cookies';
import {
  ApiError,
  assertTrustedOrigin,
  jsonOk,
  readJsonBody,
  toErrorResponse,
} from '@/lib/http';
import { applyAuthCookies, readCookie, requestContext, requireAuth, resolveSessionIdentity } from '@/middleware';
import { AuthService } from '@/services';

/**
 * Controller xác thực: tiếp nhận request, gọi Service và trả response.
 * Route Handler trong `src/app/api/**` chỉ giao tiếp với tầng này.
 */
export class AuthController {
  /* ----------------------------------- T03.1 ---------------------------------- */

  static async register(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const body = await readJsonBody<Record<string, unknown>>(request);
      const result = await AuthService.register(body, requestContext(request));
      return jsonOk({ email: result.email, role: result.role }, 201);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async verifyEmail(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const body = await readJsonBody<Record<string, unknown>>(request);
      const result = await AuthService.verifyEmail(body);
      return jsonOk(result);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async resendOtp(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const body = await readJsonBody<Record<string, unknown>>(request);
      const result = await AuthService.resendOtp(body, requestContext(request));
      return jsonOk(result);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /* ----------------------------------- T03.2 ---------------------------------- */

  static async login(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const body = await readJsonBody<Record<string, unknown>>(request);
      const { user, tokens } = await AuthService.login(body, requestContext(request));

      const response = jsonOk({ user });
      setAuthCookies(response, tokens);
      return response;
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async logout(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const identity = await resolveSessionIdentity(request);
      if (identity) {
        await AuthService.logout(identity.userId, identity.sessionId, requestContext(request));
      }

      const response = jsonOk({ loggedOut: true });
      clearAuthCookies(response);
      return response;
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async logoutAll(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const identity = await resolveSessionIdentity(request);
      if (!identity) {
        throw new ApiError(401, 'Bạn cần đăng nhập để tiếp tục.');
      }

      await AuthService.logoutAll(identity.userId, requestContext(request));
      const response = jsonOk({ loggedOut: true });
      clearAuthCookies(response);
      return response;
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async refresh(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const refreshToken = readCookie(request, REFRESH_TOKEN_COOKIE);
      const { user, tokens } = await AuthService.refresh(refreshToken, requestContext(request));

      const response = jsonOk({ user });
      setAuthCookies(response, tokens);
      return response;
    } catch (error) {
      const response = toErrorResponse(error);
      // Refresh thất bại: xóa cookie phiên đã không còn hợp lệ.
      if (response.status === 401) {
        clearAuthCookies(response);
      }
      return response;
    }
  }

  static async me(request: Request): Promise<NextResponse> {
    try {
      const auth = await requireAuth(request);
      return applyAuthCookies(jsonOk({ user: auth.user }), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /* ----------------------------------- T03.3 ---------------------------------- */

  static async changePassword(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const auth = await requireAuth(request);
      const body = await readJsonBody<Record<string, unknown>>(request);

      await AuthService.changePassword(auth.user.id, auth.sessionId, body, requestContext(request));
      return applyAuthCookies(jsonOk({ changed: true }), auth);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async forgotPassword(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const body = await readJsonBody<Record<string, unknown>>(request);
      const result = await AuthService.forgotPassword(body, requestContext(request));
      return jsonOk(result);
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  static async resetPassword(request: Request): Promise<NextResponse> {
    try {
      assertTrustedOrigin(request);
      const body = await readJsonBody<Record<string, unknown>>(request);
      const result = await AuthService.resetPassword(body, requestContext(request));

      const response = jsonOk(result);
      // Sau khi đặt lại mật khẩu, mọi phiên cũ đã bị thu hồi → xóa cookie hiện tại.
      clearAuthCookies(response);
      return response;
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
