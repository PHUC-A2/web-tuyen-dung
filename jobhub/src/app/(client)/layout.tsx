import type { ReactNode } from 'react';
import { Footer, Header } from '@/components/layout';

/** Layout khu vực Client: Header (trắng, logo trái, tài khoản phải) + nội dung + Footer. */
export default function ClientLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
