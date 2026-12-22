import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * Cấu hình Vitest tối thiểu cho unit test tầng nghiệp vụ (T04/T05).
 * Môi trường `node` vì test tập trung vào validator/Service, không cần DOM.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
