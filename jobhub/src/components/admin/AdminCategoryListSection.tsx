'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { FolderTree, MoreVertical, Pencil, Plus, Power, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Dropdown,
  EmptyState,
  Input,
  Modal,
  Pagination,
  SearchInput,
  Select,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
  useToast,
  type DropdownItem,
} from '@/components/ui';
import { ApiRequestError, apiRequest } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { SKILL_CATEGORIES, type SkillCategory } from '@/types/enums';
import type { AdminCatalogItemDto, AdminCatalogListDto, AdminCatalogListQuery, CatalogType } from '@/types/catalog';
import { SKILL_CATEGORY_LABELS } from '@/components/profile/labels';
import { CATALOG_TYPE_META, formatAdminDate } from './adminLabels';

type ActiveFilter = 'ALL' | 'active' | 'inactive';

const STATUS_FILTERS: { value: ActiveFilter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'active', label: 'Đang hoạt động' },
  { value: 'inactive', label: 'Ngừng dùng' },
];

const SKILL_CATEGORY_OPTIONS = SKILL_CATEGORIES.map((category) => ({
  value: category,
  label: SKILL_CATEGORY_LABELS[category],
}));

interface CatalogForm {
  name: string;
  code: string;
  category: string;
  description: string;
  address: string;
  province: string;
  isActive: boolean;
}

const EMPTY_FORM: CatalogForm = {
  name: '',
  code: '',
  category: '',
  description: '',
  address: '',
  province: '',
  isActive: true,
};

/**
 * Bảng quản lý danh mục dùng chung (T18.2 / UC23) — dùng chung cho 4 loại:
 * trường học, ngành học, kỹ năng, lĩnh vực. Trường nhập liệu thay đổi theo từng loại.
 */
export function AdminCategoryListSection({
  type,
  initial,
  query,
}: {
  type: CatalogType;
  initial: AdminCatalogListDto;
  query: AdminCatalogListQuery;
}) {
  const router = useRouter();
  const toast = useToast();
  const meta = CATALOG_TYPE_META[type];
  const [keyword, setKeyword] = useState(query.keyword ?? '');
  const activeFilter: ActiveFilter =
    query.isActive === true ? 'active' : query.isActive === false ? 'inactive' : 'ALL';

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCatalogItemDto | null>(null);
  const [form, setForm] = useState<CatalogForm>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminCatalogItemDto | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  function applyFilters(patch: { isActive?: ActiveFilter; keyword?: string; page?: number }) {
    const params = new URLSearchParams();
    const status = patch.isActive !== undefined ? patch.isActive : activeFilter;
    const kw = patch.keyword !== undefined ? patch.keyword : query.keyword ?? '';
    const page = patch.page ?? 1;

    if (status === 'active') params.set('isActive', 'true');
    else if (status === 'inactive') params.set('isActive', 'false');
    if (kw) params.set('keyword', kw);
    if (page > 1) params.set('page', String(page));

    const qs = params.toString();
    router.push(qs ? `/admin/${type}?${qs}` : `/admin/${type}`);
  }

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setFormOpen(true);
  }

  function openEdit(item: AdminCatalogItemDto) {
    setEditing(item);
    setForm({
      name: item.name,
      code: item.code ?? '',
      category: item.category ?? '',
      description: item.description ?? '',
      address: item.address ?? '',
      province: item.province ?? '',
      isActive: item.isActive,
    });
    setFormErrors({});
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
  }

  function buildBody(): Record<string, unknown> {
    const body: Record<string, unknown> = { name: form.name.trim(), isActive: form.isActive };
    if (meta.hasCode) body.code = form.code.trim() || null;
    if (meta.hasCategory) body.category = form.category || null;
    if (meta.hasDescription) body.description = form.description.trim() || null;
    if (meta.hasAddress) {
      body.address = form.address.trim() || null;
      body.province = form.province.trim() || null;
    }
    return body;
  }

  async function handleSubmit() {
    const errors: Record<string, string> = {};
    if (!form.name.trim()) errors.name = `Vui lòng nhập tên ${meta.singular}.`;
    else if (form.name.trim().length > meta.nameMaxLength) {
      errors.name = `Tên ${meta.singular} không được vượt quá ${meta.nameMaxLength} ký tự.`;
    }
    if (meta.hasCategory && !form.category) errors.category = 'Vui lòng chọn nhóm kỹ năng.';

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setIsSubmitting(true);
    try {
      if (editing) {
        await apiRequest(`/api/admin/categories/${type}/${editing.id}`, { method: 'PUT', body: buildBody() });
        toast.success(`Đã cập nhật ${meta.singular}`, 'Thay đổi đã được lưu.');
      } else {
        await apiRequest(`/api/admin/categories/${type}`, { method: 'POST', body: buildBody() });
        toast.success(`Đã thêm ${meta.singular}`, 'Mục danh mục mới đã được tạo.');
      }
      closeForm();
      router.refresh();
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.';
      if (error instanceof ApiRequestError && error.fields) setFormErrors(error.fields);
      toast.error('Thao tác thất bại', message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const result = await apiRequest<{ deleted: boolean; deactivated: boolean }>(
        `/api/admin/categories/${type}/${deleteTarget.id}`,
        { method: 'DELETE' },
      );
      if (result.deactivated) {
        toast.success('Đã ngừng dùng mục danh mục', 'Mục này đang được tham chiếu nên được chuyển sang ngừng dùng.');
      } else {
        toast.success('Đã xóa mục danh mục', 'Mục danh mục đã được xóa khỏi hệ thống.');
      }
      setDeleteTarget(null);
      router.refresh();
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.';
      toast.error('Thao tác thất bại', message);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-h3 font-semibold text-text-primary">Quản lý {meta.label.toLowerCase()}</h2>
          <p className="text-body-sm text-text-secondary">
            Thêm, chỉnh sửa và ngừng dùng {meta.singular} dùng chung trong hệ thống.
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />} onClick={openCreate}>
          Thêm {meta.singular}
        </Button>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={item.value === activeFilter}
              onClick={() => applyFilters({ isActive: item.value })}
              className={cn(
                'inline-flex h-9 items-center rounded-full border px-3.5 text-body-sm font-medium transition-colors duration-150 ease-out',
                item.value === activeFilter
                  ? 'border-primary-600 bg-primary-600 text-text-inverse'
                  : 'border-border bg-surface text-text-secondary hover:bg-surface-hover',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <SearchInput
          value={keyword}
          onValueChange={setKeyword}
          onSearch={(value) => applyFilters({ keyword: value })}
          placeholder={`Tìm theo tên ${meta.singular}...`}
          containerClassName="w-full lg:max-w-sm"
        />
      </div>

      {initial.items.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={<FolderTree className="h-6 w-6" aria-hidden="true" />}
            title={`Chưa có ${meta.singular} nào`}
            description="Hãy thử điều chỉnh bộ lọc hoặc thêm mục danh mục mới."
            action={
              <Button leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />} onClick={openCreate}>
                Thêm {meta.singular}
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tên</TableHead>
                {meta.hasCode ? <TableHead>Mã</TableHead> : null}
                {meta.hasCategory ? <TableHead>Nhóm</TableHead> : null}
                {meta.hasAddress ? <TableHead>Địa chỉ</TableHead> : null}
                <TableHead>Tham chiếu</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Ngày tạo</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence initial={false}>
                {initial.items.map((item) => (
                  <motion.tr
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: DURATION.hover, ease: EASE_OUT }}
                    className="transition-colors duration-150 ease-out hover:bg-surface-hover"
                  >
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium text-text-primary">{item.name}</span>
                        {meta.hasDescription && item.description ? (
                          <span className="line-clamp-1 text-body-sm text-text-tertiary">{item.description}</span>
                        ) : null}
                      </div>
                    </TableCell>
                    {meta.hasCode ? (
                      <TableCell className="text-text-secondary">{item.code ?? '—'}</TableCell>
                    ) : null}
                    {meta.hasCategory ? (
                      <TableCell className="text-text-secondary">
                        {item.category ? (
                          <Badge variant="info">{SKILL_CATEGORY_LABELS[item.category as SkillCategory]}</Badge>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                    ) : null}
                    {meta.hasAddress ? (
                      <TableCell className="text-text-secondary">{item.address ?? item.province ?? '—'}</TableCell>
                    ) : null}
                    <TableCell className="text-text-secondary">{item.referenceCount}</TableCell>
                    <TableCell>
                      <StatusBadge
                        status={item.isActive ? 'ACTIVE' : 'DISABLED'}
                        label={item.isActive ? 'Đang hoạt động' : 'Ngừng dùng'}
                      />
                    </TableCell>
                    <TableCell className="text-text-secondary">{formatAdminDate(item.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <Dropdown
                        align="right"
                        trigger={
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-md text-text-muted transition-colors duration-150 ease-out hover:bg-surface-secondary hover:text-text-secondary">
                            <MoreVertical className="h-[18px] w-[18px]" aria-hidden="true" />
                          </span>
                        }
                        items={(() => {
                          const items: DropdownItem[] = [
                            {
                              key: 'edit',
                              label: 'Chỉnh sửa',
                              icon: <Pencil className="h-4 w-4" />,
                              onClick: () => openEdit(item),
                            },
                          ];
                          if (item.isActive) {
                            items.push({
                              key: 'delete',
                              label: 'Xóa / Ngừng dùng',
                              icon: <Trash2 className="h-4 w-4" />,
                              onClick: () => setDeleteTarget(item),
                              danger: true,
                            });
                          }
                          return items;
                        })()}
                      />
                    </TableCell>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </TableBody>
          </Table>

          <div className="flex items-center justify-between gap-3">
            <p className="text-body-sm text-text-tertiary">Tổng {initial.total} mục</p>
            <Pagination page={initial.page} totalPages={initial.totalPages} onChange={(page) => applyFilters({ page })} />
          </div>
        </>
      )}

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? `Chỉnh sửa ${meta.singular}` : `Thêm ${meta.singular}`}
        description={editing ? 'Cập nhật thông tin mục danh mục.' : `Tạo ${meta.singular} mới dùng chung trong hệ thống.`}
        footer={
          <>
            <Button variant="outline" onClick={closeForm} disabled={isSubmitting}>
              Hủy
            </Button>
            <Button isLoading={isSubmitting} onClick={handleSubmit}>
              {editing ? 'Lưu thay đổi' : 'Thêm mới'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Input
            label={`Tên ${meta.singular}`}
            required
            value={form.name}
            error={formErrors.name}
            maxLength={meta.nameMaxLength}
            placeholder={`Nhập tên ${meta.singular}...`}
            onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
          />
          {meta.hasCode ? (
            <Input
              label="Mã danh mục"
              value={form.code}
              error={formErrors.code}
              maxLength={50}
              placeholder="Ví dụ: CNTT"
              onChange={(event) => setForm((prev) => ({ ...prev, code: event.target.value }))}
            />
          ) : null}
          {meta.hasCategory ? (
            <Select
              label="Nhóm kỹ năng"
              required
              value={form.category}
              error={formErrors.category}
              placeholder="Chọn nhóm kỹ năng"
              options={SKILL_CATEGORY_OPTIONS}
              onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value }))}
            />
          ) : null}
          {meta.hasDescription ? (
            <Textarea
              label="Mô tả"
              rows={3}
              value={form.description}
              error={formErrors.description}
              maxLength={1000}
              placeholder={`Mô tả ngắn về ${meta.singular}...`}
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
            />
          ) : null}
          {meta.hasAddress ? (
            <>
              <Input
                label="Địa chỉ"
                value={form.address}
                error={formErrors.address}
                maxLength={500}
                placeholder="Số nhà, đường, quận/huyện..."
                onChange={(event) => setForm((prev) => ({ ...prev, address: event.target.value }))}
              />
              <Input
                label="Tỉnh/Thành phố"
                value={form.province}
                error={formErrors.province}
                maxLength={100}
                placeholder="Ví dụ: TP. Hồ Chí Minh"
                onChange={(event) => setForm((prev) => ({ ...prev, province: event.target.value }))}
              />
            </>
          ) : null}
          <Checkbox
            label="Đang hoạt động"
            description="Mục ngừng dùng sẽ không hiển thị khi chọn lựa trong biểu mẫu khác."
            checked={form.isActive}
            onChange={(event) => setForm((prev) => ({ ...prev, isActive: event.target.checked }))}
          />
        </div>
      </Modal>

      <Modal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title={deleteTarget && deleteTarget.referenceCount > 0 ? 'Ngừng dùng mục danh mục' : 'Xóa mục danh mục'}
        description={
          deleteTarget && deleteTarget.referenceCount > 0
            ? 'Mục này đang được dữ liệu khác tham chiếu nên sẽ được chuyển sang trạng thái ngừng dùng.'
            : 'Mục danh mục sẽ bị xóa vĩnh viễn khỏi hệ thống.'
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={isDeleting}>
              Hủy
            </Button>
            <Button
              variant={deleteTarget && deleteTarget.referenceCount > 0 ? 'primary' : 'danger'}
              isLoading={isDeleting}
              onClick={handleDelete}
              leftIcon={
                deleteTarget && deleteTarget.referenceCount > 0 ? (
                  <Power className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                )
              }
            >
              {deleteTarget && deleteTarget.referenceCount > 0 ? 'Xác nhận ngừng dùng' : 'Xác nhận xóa'}
            </Button>
          </>
        }
      >
        <p className="text-body text-text-secondary">
          Bạn muốn {deleteTarget && deleteTarget.referenceCount > 0 ? 'ngừng dùng' : 'xóa'}{' '}
          <span className="font-semibold text-text-primary">{deleteTarget?.name}</span>?
        </p>
        {deleteTarget && deleteTarget.referenceCount > 0 ? (
          <p className="mt-2 rounded-md border border-border-light bg-warning-bg p-3 text-body-sm text-text-secondary">
            Có {deleteTarget.referenceCount} bản ghi đang tham chiếu tới mục này. Thao tác xóa cứng sẽ không được thực
            hiện để bảo toàn dữ liệu.
          </p>
        ) : null}
      </Modal>
    </div>
  );
}
