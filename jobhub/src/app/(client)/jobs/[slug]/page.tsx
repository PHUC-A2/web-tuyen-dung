import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JobDetailSection } from '@/components/job/JobDetailSection';
import { ApiError } from '@/lib/http';
import { JobService } from '@/services';
import type { JobDto } from '@/types/job';

/**
 * Trang chi tiết tin tuyển dụng theo slug (T09.2 / UC13) — chỉ hiển thị tin PUBLISHED.
 * Việc kiểm tra tồn tại được thực hiện ngay trong `generateMetadata` để trả đúng HTTP 404
 * trước khi phản hồi bắt đầu được stream (tránh "soft 404" gây hại SEO).
 */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const job = await JobService.getPublicBySlug(slug);
    const description = job.description.replace(/\s+/g, ' ').slice(0, 160);
    return {
      title: `${job.title} | JobHub`,
      description,
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}

export default async function JobDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let job: JobDto;
  try {
    job = await JobService.getPublicBySlug(slug);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  return <JobDetailSection job={job} />;
}
