import { Briefcase, FileText, Sparkles, User } from 'lucide-react';
import { Button, Card, CardDescription, CardHeader, CardTitle, EmptyState, StatisticCard } from '@/components/ui';

const STATS = [
  { label: 'Việc làm phù hợp', value: '24', icon: <Sparkles className="h-6 w-6" aria-hidden="true" /> },
  { label: 'Đơn đã ứng tuyển', value: '6', icon: <Briefcase className="h-6 w-6" aria-hidden="true" /> },
  { label: 'Lời mời nhận được', value: '3', icon: <User className="h-6 w-6" aria-hidden="true" /> },
  { label: 'CV đã tạo', value: '2', icon: <FileText className="h-6 w-6" aria-hidden="true" /> },
];

/** Trang bảng điều khiển Client (khung rỗng cho T01). */
export default function StudentDashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STATS.map((stat) => (
          <StatisticCard key={stat.label} label={stat.label} value={stat.value} icon={stat.icon} />
        ))}
      </div>

      <Card padding="none">
        <div className="p-6">
          <CardHeader>
            <CardTitle>Việc làm gợi ý cho bạn</CardTitle>
            <CardDescription>Dựa trên hồ sơ, kỹ năng và mong muốn của bạn.</CardDescription>
          </CardHeader>
        </div>
        <EmptyState
          icon={<Sparkles className="h-6 w-6" aria-hidden="true" />}
          title="Chưa có gợi ý phù hợp"
          description="Hoàn thiện hồ sơ và thêm kỹ năng để nhận gợi ý việc làm chính xác hơn."
          action={<Button>Hoàn thiện hồ sơ</Button>}
        />
      </Card>
    </div>
  );
}
