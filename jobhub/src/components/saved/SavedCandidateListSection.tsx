'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { BookmarkX, MapPin, Send, Sparkles, UserRound } from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  Pagination,
  SearchInput,
  useToast,
} from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import { formatJobDate } from '@/components/job/jobLabels';
import { PROFICIENCY_LABELS } from '@/components/candidate/candidateLabels';
import { InviteCandidateModal } from '@/components/invitation/InviteCandidateModal';
import type { CandidateListItemDto } from '@/types/candidate';
import type { SavedCandidateDto, SavedCandidateListDto } from '@/types/savedCandidate';

/**
 * Danh sách hồ sơ sinh viên tiềm năng nhà tuyển dụng đã lưu (T15.1 / UC16):
 * tìm theo tên, xem hồ sơ, mời ứng tuyển và bỏ lưu.
 */
export function SavedCandidateListSection({
  initial,
  keyword,
}: {
  initial: SavedCandidateListDto;
  keyword: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [searchTerm, setSearchTerm] = useState(keyword);
  const [inviteTarget, setInviteTarget] = useState<CandidateListItemDto | null>(null);
  const [unsaveTarget, setUnsaveTarget] = useState<SavedCandidateDto | null>(null);
  const [isUnsaving, setIsUnsaving] = useState(false);

  function buildPath(params: URLSearchParams): string {
    const qs = params.toString();
    return qs ? `/company/saved?${qs}` : '/company/saved';
  }

  function handleSearch(value: string) {
    const params = new URLSearchParams();
    const term = value.trim();
    if (term) params.set('keyword', term);
    router.push(buildPath(params));
  }

  function changePage(nextPage: number) {
    const params = new URLSearchParams();
    if (keyword) params.set('keyword', keyword);
    if (nextPage > 1) params.set('page', String(nextPage));
    router.push(buildPath(params));
  }

  async function handleUnsave() {
    if (!unsaveTarget) return;
    setIsUnsaving(true);
    try {
      await apiRequest(`/api/saved-candidates?studentId=${unsaveTarget.candidate.userId}`, { method: 'DELETE' });
      toast.success('Đã bỏ lưu hồ sơ', `Hồ sơ của ${unsaveTarget.candidate.fullName} đã được bỏ khỏi danh sách.`);
      setUnsaveTarget(null);
      router.refresh();
    } catch (error) {
      toast.error(
        'Bỏ lưu thất bại',
        error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.',
      );
    } finally {
      setIsUnsaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-h3 font-semibold text-text-primary">Hồ sơ đã lưu</h2>
        <p className="text-body-sm text-text-secondary">
          Những hồ sơ ứng viên tiềm năng bạn đã lưu để xem lại và mời ứng tuyển sau.
        </p>
      </div>

      <div className="max-w-md">
        <SearchInput
          value={searchTerm}
          placeholder="Tìm theo tên ứng viên..."
          onValueChange={setSearchTerm}
          onSearch={handleSearch}
          aria-label="Tìm kiếm hồ sơ đã lưu"
        />
      </div>

      {initial.items.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={<UserRound className="h-6 w-6" aria-hidden="true" />}
            title={keyword ? 'Không tìm thấy hồ sơ phù hợp' : 'Chưa lưu hồ sơ nào'}
            description={
              keyword
                ? 'Hãy thử từ khóa khác hoặc xóa bộ lọc tìm kiếm.'
                : 'Hãy tìm ứng viên phù hợp và lưu hồ sơ để xem lại sau.'
            }
            action={
              keyword ? (
                <Button variant="outline" onClick={() => handleSearch('')}>
                  Xóa tìm kiếm
                </Button>
              ) : (
                <Button onClick={() => router.push('/company/candidates')}>Tìm ứng viên</Button>
              )
            }
          />
        </Card>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence initial={false}>
              {initial.items.map((saved) => (
                <motion.li
                  key={saved.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: DURATION.hover, ease: EASE_OUT }}
                >
                  <Card padding="lg" className="flex h-full flex-col gap-4">
                    <div className="flex items-start gap-3">
                      <Avatar
                        size="lg"
                        name={saved.candidate.fullName}
                        src={saved.candidate.avatarUrl}
                      />
                      <div className="flex min-w-0 flex-col gap-1">
                        <Link
                          href={`/company/candidates/${saved.candidate.userId}`}
                          className="truncate text-body font-semibold text-text-primary hover:text-primary-700"
                        >
                          {saved.candidate.fullName}
                        </Link>
                        {saved.candidate.headline ? (
                          <span className="line-clamp-2 text-body-sm text-text-secondary">
                            {saved.candidate.headline}
                          </span>
                        ) : null}
                        {saved.candidate.province ? (
                          <span className="inline-flex items-center gap-1 text-caption text-text-tertiary">
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                            {saved.candidate.province}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {saved.candidate.skills.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {saved.candidate.skills.slice(0, 5).map((skill) => (
                          <Badge key={skill.skillId} variant="neutral">
                            {skill.skillName} · {PROFICIENCY_LABELS[skill.proficiency]}
                          </Badge>
                        ))}
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-text-tertiary">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        {saved.candidate.experienceCount} kinh nghiệm · {saved.candidate.projectCount} dự án
                      </span>
                      <span>Đã lưu: {formatJobDate(saved.savedAt)}</span>
                    </div>

                    <div className="mt-auto flex items-center gap-2 border-t border-border-light pt-3">
                      <Button
                        size="sm"
                        leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
                        onClick={() => setInviteTarget(saved.candidate)}
                      >
                        Mời ứng tuyển
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => router.push(`/company/candidates/${saved.candidate.userId}`)}>
                        Xem hồ sơ
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="ml-auto"
                        leftIcon={<BookmarkX className="h-4 w-4" aria-hidden="true" />}
                        onClick={() => setUnsaveTarget(saved)}
                      >
                        Bỏ lưu
                      </Button>
                    </div>
                  </Card>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          <div className="flex items-center justify-between gap-3">
            <p className="text-body-sm text-text-tertiary">Tổng {initial.total} hồ sơ đã lưu</p>
            <Pagination page={initial.page} totalPages={initial.totalPages} onChange={changePage} />
          </div>
        </>
      )}

      <InviteCandidateModal
        candidate={inviteTarget}
        open={inviteTarget !== null}
        onClose={() => setInviteTarget(null)}
      />

      {/* Xác nhận bỏ lưu */}
      <Modal
        open={unsaveTarget !== null}
        onClose={() => setUnsaveTarget(null)}
        title="Bỏ lưu hồ sơ ứng viên"
        description="Hồ sơ sẽ được bỏ khỏi danh sách đã lưu. Bạn vẫn có thể tìm lại và lưu lần sau."
        footer={
          <>
            <Button variant="outline" onClick={() => setUnsaveTarget(null)} disabled={isUnsaving}>
              Hủy
            </Button>
            <Button variant="danger" isLoading={isUnsaving} onClick={handleUnsave}>
              Xác nhận bỏ lưu
            </Button>
          </>
        }
      >
        <p className="text-body text-text-secondary">
          Bạn có chắc muốn bỏ lưu hồ sơ của{' '}
          <span className="font-semibold text-text-primary">{unsaveTarget?.candidate.fullName}</span>?
        </p>
      </Modal>
    </div>
  );
}
