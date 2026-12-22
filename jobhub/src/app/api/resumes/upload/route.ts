import { ResumeController } from '@/controllers';

/** Tải CV lên & trích xuất (T06.2): POST multipart/form-data với trường `file`. */
export async function POST(request: Request) {
  return ResumeController.upload(request);
}
