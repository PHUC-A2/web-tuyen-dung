import { redirect } from 'next/navigation';
import { ResumeBuilder } from '@/components/cv/ResumeBuilder';
import { getServerAuthContext } from '@/middleware';
import { ResumeService } from '@/services';
import type { ResumeContentDto } from '@/types/resume';

/**
 * Trình tạo/chỉnh sửa CV (T06.1 / UC05).
 * Có `?id=` → chế độ chỉnh sửa; ngược lại sinh nội dung gợi ý từ hồ sơ để tạo mới.
 */
export default async function ResumeBuilderPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const auth = await getServerAuthContext();
  if (!auth) redirect('/login');

  const { id } = await searchParams;
  const resumeId = id ? Number.parseInt(id, 10) : Number.NaN;

  if (Number.isInteger(resumeId) && resumeId > 0) {
    const resume = await ResumeService.getDetail(auth.user.id, resumeId);
    const content = resume.content ?? (await ResumeService.buildContentFromProfile(auth.user.id));
    return (
      <ResumeBuilder
        mode="edit"
        resumeId={resume.id}
        initialTitle={resume.title}
        initialContent={content}
        initialIsDefault={resume.isDefault}
      />
    );
  }

  const content: ResumeContentDto = await ResumeService.buildContentFromProfile(auth.user.id);
  return (
    <ResumeBuilder
      mode="create"
      initialTitle={`CV của ${auth.user.fullName}`}
      initialContent={content}
      initialIsDefault={false}
    />
  );
}
