import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { AppProviders } from '@/components/shared';
import '@/styles/globals.css';
import '@/styles/globals.scss';

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Student Career Connect',
  description: 'Nền tảng tuyển dụng và kết nối việc làm dành cho sinh viên',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className={inter.variable}>
      <body className="bg-background text-text-primary font-sans">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
