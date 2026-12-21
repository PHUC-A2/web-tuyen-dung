import { Briefcase, Building, Flag, Inbox, Users } from 'lucide-react';
import { Button, Card, CardDescription, CardHeader, CardTitle, StatisticCard, StatusBadge, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui';

const STATS = [
  { label: 'Tổng người dùng', value: '8.920', icon: <Users className="h-6 w-6" aria-hidden="true" /> },
  { label: 'Doanh nghiệp', value: '3.204', icon: <Building className="h-6 w-6" aria-hidden="true" /> },
  { label: 'Tin tuyển dụng', value: '12.480', icon: <Briefcase className="h-6 w-6" aria-hidden="true" /> },
  { label: 'Đơn ứng tuyển', value: '45.210', icon: <Inbox className="h-6 w-6" aria-hidden="true" /> },
];

const PENDING_COMPANIES = [
  { id: 1, name: 'Công ty TNHH ABC Tech', industry: 'Công nghệ thông tin', status: 'PENDING_APPROVAL' },
  { id: 2, name: 'Tập đoàn Sao Việt', industry: 'Truyền thông', status: 'PENDING_APPROVAL' },
  { id: 3, name: 'Ngân hàng Á Châu', industry: 'Tài chính - Ngân hàng', status: 'REJECTED' },
];

/** Trang bảng điều khiển Admin (khung rỗng cho T01). */
export default function AdminDashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STATS.map((stat) => (
          <StatisticCard key={stat.label} label={stat.label} value={stat.value} icon={stat.icon} />
        ))}
      </div>

      <Card padding="lg">
        <CardHeader className="mb-4 flex-row items-center justify-between">
          <div className="flex flex-col gap-1">
            <CardTitle>Doanh nghiệp chờ duyệt</CardTitle>
            <CardDescription>Xác minh thông tin doanh nghiệp trước khi kích hoạt tài khoản.</CardDescription>
          </div>
          <Button size="sm" variant="outline" leftIcon={<Flag className="h-4 w-4" aria-hidden="true" />}>
            Xem tất cả
          </Button>
        </CardHeader>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Doanh nghiệp</TableHead>
              <TableHead>Lĩnh vực</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {PENDING_COMPANIES.map((company) => (
              <TableRow key={company.id}>
                <TableCell className="font-medium">{company.name}</TableCell>
                <TableCell className="text-text-secondary">{company.industry}</TableCell>
                <TableCell>
                  <StatusBadge status={company.status} />
                </TableCell>
                <TableCell className="text-right">
                  <Button size="sm" variant="outline">
                    Xem xét
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
