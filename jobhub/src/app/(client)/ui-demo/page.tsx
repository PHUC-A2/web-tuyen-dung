'use client';

import { useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  Bell,
  ChevronDown,
  Eye,
  Inbox,
  Info,
  Plus,
  Rocket,
  Save,
  Search,
  Trash,
  User,
} from 'lucide-react';
import {
  Avatar,
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  Drawer,
  Dropdown,
  EmptyState,
  Input,
  Modal,
  Pagination,
  Radio,
  SearchInput,
  Select,
  Skeleton,
  SkeletonText,
  Spinner,
  StatisticCard,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  Textarea,
  Tooltip,
  useToast,
  type ButtonSize,
  type ButtonVariant,
} from '@/components/ui';
import { fadeInUp, hoverLift } from '@/lib/motion';
import { cn } from '@/lib/utils';

const VARIANTS: ButtonVariant[] = ['primary', 'secondary', 'outline', 'ghost', 'danger', 'link'];
const SIZES: ButtonSize[] = ['xs', 'sm', 'md', 'lg', 'xl'];

const COLOR_TOKENS: { name: string; className: string }[] = [
  { name: 'primary-50', className: 'bg-primary-50' },
  { name: 'primary-100', className: 'bg-primary-100' },
  { name: 'primary-200', className: 'bg-primary-200' },
  { name: 'primary-300', className: 'bg-primary-300' },
  { name: 'primary-400', className: 'bg-primary-400' },
  { name: 'primary-500', className: 'bg-primary-500' },
  { name: 'primary-600', className: 'bg-primary-600' },
  { name: 'primary-700', className: 'bg-primary-700' },
  { name: 'primary-800', className: 'bg-primary-800' },
  { name: 'primary-900', className: 'bg-primary-900' },
  { name: 'background', className: 'bg-background' },
  { name: 'surface', className: 'bg-surface' },
  { name: 'surface-secondary', className: 'bg-surface-secondary' },
  { name: 'success', className: 'bg-success' },
  { name: 'warning', className: 'bg-warning' },
  { name: 'error', className: 'bg-error' },
  { name: 'info', className: 'bg-info' },
  { name: 'neutral', className: 'bg-neutral' },
];

const SELECT_OPTIONS = [
  { label: 'Toàn thời gian', value: 'full-time' },
  { label: 'Bán thời gian', value: 'part-time' },
  { label: 'Thực tập', value: 'internship' },
  { label: 'Không xác định', value: 'unknown', disabled: true },
];

const TABLE_ROWS = [
  { id: 1, name: 'Nguyễn Minh Anh', role: 'Thực tập sinh Frontend', status: 'PENDING' },
  { id: 2, name: 'Trần Quốc Bảo', role: 'Nhân viên Dữ liệu', status: 'REVIEWING' },
  { id: 3, name: 'Lê Thu Hà', role: 'Content Marketing', status: 'ACCEPTED' },
  { id: 4, name: 'Phạm Gia Hân', role: 'Kế toán', status: 'REJECTED' },
];

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <motion.section variants={fadeInUp} initial="hidden" animate="visible" className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-h3 font-bold text-text-primary">{title}</h2>
        {description ? <p className="text-body-sm text-text-secondary">{description}</p> : null}
      </div>
      <Card padding="lg">{children}</Card>
    </motion.section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-caption font-semibold uppercase tracking-wide text-text-muted">{label}</span>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}

export default function UiDemoPage() {
  const toast = useToast();
  const [tab, setTab] = useState('overview');
  const [page, setPage] = useState(3);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [search, setSearch] = useState('');

  return (
    <div className="app-container flex flex-col gap-8 py-10">
      <header className="flex flex-col gap-2">
        <Badge variant="info">T01.4 — Bộ UI Component dùng chung</Badge>
        <h1 className="text-h1 font-bold text-text-primary">Thư viện component</h1>
        <p className="text-body text-text-secondary">
          Trang demo hiển thị mọi variant/state của bộ component. Kiểm tra tương tác hover, focus, disabled và loading.
        </p>
        <Breadcrumb
          items={[{ label: 'Trang chủ', href: '/' }, { label: 'Thư viện component' }]}
          className="mt-1"
        />
      </header>

      <Section title="Màu sắc & Token" description="Giá trị HEX lấy trực tiếp từ Design Tokens trong q-ui.md.">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
          {COLOR_TOKENS.map((token) => (
            <div key={token.name} className="flex flex-col gap-1.5">
              <div className={cn('h-12 rounded-md border border-border', token.className)} />
              <span className="text-caption text-text-tertiary">{token.name}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Typography" description="Thang font size theo chuẩn hệ thống.">
        <div className="flex flex-col gap-3">
          <p className="text-display font-bold text-text-primary">Display — 36px</p>
          <p className="text-h1 font-bold text-text-primary">Heading 1 — 30px</p>
          <p className="text-h2 font-bold text-text-primary">Heading 2 — 24px</p>
          <p className="text-h3 font-semibold text-text-primary">Heading 3 — 20px</p>
          <p className="text-h4 font-semibold text-text-primary">Heading 4 — 18px</p>
          <p className="text-body-lg text-text-secondary">Body Large — 16px, nội dung mô tả quan trọng.</p>
          <p className="text-body text-text-secondary">Body — 14px, nội dung mặc định của hệ thống.</p>
          <p className="text-body-sm text-text-tertiary">Body Small — 13px, thông tin phụ.</p>
          <p className="text-caption text-text-muted">Caption — 12px, chú thích và nhãn nhỏ.</p>
        </div>
      </Section>

      <Section title="Button" description="6 variants × 5 sizes, kèm trạng thái disabled, loading và icon-only.">
        <div className="flex flex-col gap-6">
          <Field label="Variants (size md)">
            {VARIANTS.map((variant) => (
              <Button key={variant} variant={variant}>
                {variant}
              </Button>
            ))}
          </Field>

          <Field label="Sizes (variant primary)">
            {SIZES.map((size) => (
              <Button key={size} size={size}>
                Size {size}
              </Button>
            ))}
          </Field>

          <Field label="Trạng thái">
            <Button leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>Thêm mới</Button>
            <Button variant="secondary" rightIcon={<ChevronDown className="h-4 w-4" aria-hidden="true" />}>
              Tùy chọn
            </Button>
            <Button isLoading>Đang xử lý</Button>
            <Button disabled>Vô hiệu hóa</Button>
            <Button variant="danger" leftIcon={<Trash className="h-4 w-4" aria-hidden="true" />}>
              Xóa
            </Button>
            <Button variant="outline" size="md" fullWidth className="sm:w-auto">
              Full width
            </Button>
          </Field>

          <Field label="Icon-only (có aria-label)">
            <Tooltip content="Lưu thay đổi">
              <Button iconOnly aria-label="Lưu thay đổi" variant="outline">
                <Save className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Tooltip>
            <Tooltip content="Thông báo">
              <Button iconOnly aria-label="Thông báo" variant="ghost">
                <Bell className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Tooltip>
          </Field>
        </div>
      </Section>

      <Section title="Form Controls" description="Input, Textarea, Select, Checkbox, Radio, SearchInput với đủ trạng thái.">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="flex flex-col gap-4">
            <Input label="Họ và tên" placeholder="Nhập họ và tên" hint="Tối đa 100 ký tự" required />
            <Input
              label="Email"
              placeholder="email@example.com"
              leftIcon={<User className="h-4 w-4" aria-hidden="true" />}
            />
            <Input label="Mật khẩu" type="password" error="Mật khẩu phải có ít nhất 8 ký tự" />
            <Input label="Trường đại học" defaultValue="Đại học Quốc gia" disabled hint="Không thể chỉnh sửa" />
            <Textarea label="Giới thiệu bản thân" placeholder="Mô tả ngắn về bản thân..." hint="Tối đa 500 ký tự" />
          </div>

          <div className="flex flex-col gap-4">
            <Select label="Hình thức làm việc" placeholder="Chọn hình thức" options={SELECT_OPTIONS} />
            <Select label="Địa điểm" placeholder="Chọn tỉnh/thành" options={SELECT_OPTIONS} error="Vui lòng chọn địa điểm" />
            <SearchInput
              value={search}
              onValueChange={setSearch}
              onSearch={(value) => toast.info('Đang tìm kiếm', `Từ khóa: "${value}"`)}
              placeholder="Tìm kiếm việc làm, kỹ năng..."
            />
            <div className="flex flex-col gap-3 rounded-md border border-border p-4">
              <Checkbox label="Nhận thông báo việc làm mới" defaultChecked />
              <Checkbox label="Cho phép doanh nghiệp xem hồ sơ" description="Hiển thị hồ sơ cho nhà tuyển dụng đã xác minh" />
              <Checkbox label="Không thể chọn" disabled />
            </div>
            <div className="flex flex-col gap-3 rounded-md border border-border p-4">
              <Radio name="job-type" label="Toàn thời gian" defaultChecked />
              <Radio name="job-type" label="Bán thời gian" />
              <Radio name="job-type" label="Thực tập" description="Dành cho sinh viên chưa tốt nghiệp" />
            </div>
          </div>
        </div>
      </Section>

      <Section title="Badge & Status" description="Badge theo bảng màu Semantic; StatusBadge tự ánh xạ trạng thái nghiệp vụ.">
        <div className="flex flex-col gap-5">
          <Field label="Badge variants">
            <Badge variant="primary">Primary</Badge>
            <Badge variant="success">Success</Badge>
            <Badge variant="warning">Warning</Badge>
            <Badge variant="error">Error</Badge>
            <Badge variant="info">Info</Badge>
            <Badge variant="neutral">Neutral</Badge>
          </Field>
          <Field label="StatusBadge theo mã trạng thái">
            {['ACTIVE', 'PENDING', 'PUBLISHED', 'REVIEWING', 'INTERVIEW', 'ACCEPTED', 'REJECTED', 'DRAFT', 'EXPIRED', 'LOCKED'].map(
              (status) => (
                <StatusBadge key={status} status={status} />
              ),
            )}
          </Field>
        </div>
      </Section>

      <Section title="Avatar" description="7 kích thước, tự fallback sang chữ cái đầu khi thiếu ảnh.">
        <div className="flex flex-wrap items-center gap-4">
          {(['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl'] as const).map((size) => (
            <Avatar key={size} size={size} name="Nguyễn Minh Anh" />
          ))}
        </div>
      </Section>

      <Section title="Card & Statistic" description="4 biến thể Card và Card thống kê.">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card variant="standard">
            <CardHeader>
              <CardTitle>Standard Card</CardTitle>
              <CardDescription>Nền trắng, viền mỏng, shadow nhẹ.</CardDescription>
            </CardHeader>
            <CardContent className="mt-3">Nội dung mô tả ngắn gọn cho card tiêu chuẩn.</CardContent>
            <CardFooter>
              <Button size="sm">Hành động</Button>
              <Button size="sm" variant="ghost">
                Hủy
              </Button>
            </CardFooter>
          </Card>

          <Card variant="interactive">
            <CardHeader>
              <CardTitle>Interactive Card</CardTitle>
              <CardDescription>Viền và shadow đổi khi hover.</CardDescription>
            </CardHeader>
            <CardContent className="mt-3">Dùng cho danh sách có thể bấm chọn.</CardContent>
          </Card>

          <Card variant="highlighted">
            <CardHeader>
              <CardTitle>Highlighted Card</CardTitle>
              <CardDescription>Nền xanh nhạt, dùng cho khối nổi bật.</CardDescription>
            </CardHeader>
            <CardContent className="mt-3">Nhấn mạnh nội dung quan trọng.</CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StatisticCard label="Việc làm" value="1.284" hint="+12% so với tuần trước" icon={<Inbox className="h-6 w-6" aria-hidden="true" />} />
            <StatisticCard label="Ứng viên" value="8.920" hint="+5% so với tuần trước" icon={<User className="h-6 w-6" aria-hidden="true" />} />
          </div>
        </div>
      </Section>

      <Section title="Navigation" description="Tabs, Breadcrumb và Pagination.">
        <div className="flex flex-col gap-6">
          <Tabs
            items={[
              { key: 'overview', label: 'Tổng quan' },
              { key: 'skills', label: 'Kỹ năng' },
              { key: 'experience', label: 'Kinh nghiệm' },
              { key: 'locked', label: 'Bị khóa', disabled: true },
            ]}
            value={tab}
            onChange={setTab}
          />
          <Breadcrumb
            items={[
              { label: 'Trang chủ', href: '/' },
              { label: 'Việc làm', href: '/jobs' },
              { label: 'Thực tập sinh Frontend' },
            ]}
          />
          <Pagination page={page} totalPages={12} onChange={setPage} />
        </div>
      </Section>

      <Section title="Table" description="Bảng dữ liệu với header phân biệt, hover dòng và badge trạng thái.">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ứng viên</TableHead>
              <TableHead>Vị trí ứng tuyển</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {TABLE_ROWS.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-medium">{row.name}</TableCell>
                <TableCell className="text-text-secondary">{row.role}</TableCell>
                <TableCell>
                  <StatusBadge status={row.status} />
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-1">
                    <Tooltip content="Xem chi tiết">
                      <Button iconOnly size="sm" variant="ghost" aria-label="Xem chi tiết">
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </Tooltip>
                    <Tooltip content="Xóa">
                      <Button iconOnly size="sm" variant="ghost" aria-label="Xóa ứng viên">
                        <Trash className="h-4 w-4 text-error" aria-hidden="true" />
                      </Button>
                    </Tooltip>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>

      <Section title="Feedback" description="Spinner, Skeleton, EmptyState và Tooltip.">
        <div className="flex flex-col gap-6">
          <Field label="Spinner">
            <Spinner size="xs" />
            <Spinner size="sm" />
            <Spinner size="md" />
            <Spinner size="lg" />
          </Field>

          <Field label="Skeleton">
            <div className="flex w-full items-center gap-4">
              <Skeleton circle className="h-12 w-12" />
              <div className="flex-1">
                <SkeletonText lines={3} />
              </div>
            </div>
          </Field>

          <div>
            <span className="mb-2 block text-caption font-semibold uppercase tracking-wide text-text-muted">
              EmptyState
            </span>
            <EmptyState
              icon={<Inbox className="h-6 w-6" aria-hidden="true" />}
              title="Chưa có đơn ứng tuyển"
              description="Khi bạn ứng tuyển vào một vị trí, đơn sẽ xuất hiện tại đây."
              action={
                <Button leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}>Tìm việc làm</Button>
              }
            />
          </div>

          <Field label="Tooltip">
            <Tooltip content="Chú thích phía trên">
              <Button variant="outline">Hover (top)</Button>
            </Tooltip>
            <Tooltip content="Chú thích bên phải" position="right">
              <Button variant="outline">Hover (right)</Button>
            </Tooltip>
          </Field>
        </div>
      </Section>

      <Section title="Overlay & Toast" description="Dropdown, Modal, Drawer và hệ thống Toast.">
        <div className="flex flex-wrap items-center gap-3">
          <Dropdown
            trigger={
              <Button variant="outline" rightIcon={<ChevronDown className="h-4 w-4" aria-hidden="true" />}>
                Mở dropdown
              </Button>
            }
            items={[
              { key: 'view', label: 'Xem hồ sơ', icon: <Eye className="h-4 w-4" aria-hidden="true" /> },
              { key: 'save', label: 'Lưu tin', icon: <Save className="h-4 w-4" aria-hidden="true" /> },
              { key: 'disabled', label: 'Không khả dụng', disabled: true },
              { key: 'delete', label: 'Xóa', danger: true, icon: <Trash className="h-4 w-4" aria-hidden="true" /> },
            ]}
          />

          <Button variant="secondary" onClick={() => setModalOpen(true)}>
            Mở Modal
          </Button>
          <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
            Mở Drawer
          </Button>

          <Button variant="outline" onClick={() => toast.success('Lưu thành công', 'Thông tin đã được cập nhật.')}>
            Toast success
          </Button>
          <Button variant="outline" onClick={() => toast.error('Có lỗi xảy ra', 'Vui lòng thử lại sau.')}>
            Toast error
          </Button>
          <Button variant="outline" onClick={() => toast.warning('Cảnh báo', 'Hồ sơ của bạn chưa hoàn thiện.')}>
            Toast warning
          </Button>
          <Button variant="outline" onClick={() => toast.info('Thông tin', 'Bạn có 3 việc làm phù hợp mới.')}>
            Toast info
          </Button>
        </div>

        <motion.div {...hoverLift} className="mt-6 inline-flex">
          <Card variant="highlighted" padding="md" className="flex items-center gap-3">
            <Rocket className="h-5 w-5 text-primary-600" aria-hidden="true" />
            <span className="text-body text-text-secondary">
              Khối này minh họa micro-interaction (nâng nhẹ khi hover).
            </span>
          </Card>
        </motion.div>
      </Section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Xác nhận ứng tuyển"
        description="Vui lòng kiểm tra thông tin trước khi gửi."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button
              onClick={() => {
                setModalOpen(false);
                toast.success('Đã gửi đơn ứng tuyển');
              }}
            >
              Gửi đơn
            </Button>
          </>
        }
      >
        <p className="mb-3 inline-flex items-start gap-2 text-body-sm text-text-secondary">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" aria-hidden="true" />
          Bạn đang ứng tuyển vị trí <strong className="text-text-primary">Thực tập sinh Frontend</strong> tại Vinasoft.
        </p>
        <Input label="Thư giới thiệu" placeholder="Viết vài dòng giới thiệu bản thân..." />
      </Modal>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Bộ lọc tìm kiếm"
        side="right"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDrawerOpen(false)}>
              Đặt lại
            </Button>
            <Button onClick={() => setDrawerOpen(false)}>Áp dụng</Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Select label="Hình thức làm việc" placeholder="Chọn hình thức" options={SELECT_OPTIONS} />
          <Select label="Cấp bậc" placeholder="Chọn cấp bậc" options={SELECT_OPTIONS} />
          <Checkbox label="Chỉ hiện việc làm đã xác minh" defaultChecked />
        </div>
      </Drawer>
    </div>
  );
}
