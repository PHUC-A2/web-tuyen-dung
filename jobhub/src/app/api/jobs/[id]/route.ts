import { JobController } from '@/controllers';

/**
 * Chi tiết & thao tác trên một tin tuyển dụng:
 * - GET (T09.2 / T08.3): tham số số → chi tiết quản lý (Employer); chuỗi → chi tiết công khai theo slug.
 * - PUT (T08.1): cập nhật tin (chỉ DRAFT/REJECTED).
 * - DELETE (T08.3): xóa tin (vật lý hoặc chuyển CLOSED khi đã phát sinh dữ liệu).
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return JobController.getDetail(request, id);
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return JobController.update(request, id);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return JobController.remove(request, id);
}
