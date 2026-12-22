import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ApiError } from './http';

/**
 * Tiện ích lưu tệp tải lên vào `public/uploads/<folder>` và trả về URL công khai.
 * Chỉ cho phép ảnh JPG/PNG/WEBP, tối đa 2MB (T04.1 — upload avatar).
 */

const IMAGE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export interface SaveImageOptions {
  /** Tên trường biểu mẫu để gắn lỗi trả về client. */
  field?: string;
}

export async function saveImageUpload(
  file: File,
  folder: string,
  options: SaveImageOptions = {},
): Promise<string> {
  const field = options.field ?? 'avatar';
  const extension = IMAGE_EXTENSIONS[file.type];

  if (!extension) {
    throw new ApiError(422, 'Ảnh phải có định dạng JPG, PNG hoặc WEBP.', {
      [field]: 'Định dạng ảnh không hợp lệ (chỉ nhận JPG, PNG, WEBP).',
    });
  }

  if (file.size > MAX_IMAGE_BYTES) {
    throw new ApiError(422, 'Ảnh vượt quá dung lượng cho phép (2MB).', {
      [field]: 'Ảnh không được vượt quá 2MB.',
    });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const directory = path.join(process.cwd(), 'public', 'uploads', folder);
  await mkdir(directory, { recursive: true });

  const fileName = `${randomUUID()}.${extension}`;
  await writeFile(path.join(directory, fileName), bytes);

  return `/uploads/${folder}/${fileName}`;
}

/**
 * T06.2 — lưu tệp CV tải lên (PDF/DOCX, tối đa 5MB) vào `public/uploads/<folder>`.
 * Trả về URL công khai và tên tệp gốc để đặt tiêu đề CV.
 */
const CV_EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
};

const MAX_CV_BYTES = 5 * 1024 * 1024;

export interface SaveCvUploadResult {
  url: string;
  originalName: string;
  extension: 'pdf' | 'docx';
}

export async function saveCvUpload(
  file: File,
  folder: string,
  options: SaveImageOptions = {},
): Promise<SaveCvUploadResult> {
  const field = options.field ?? 'file';
  const extension = CV_EXTENSIONS[file.type];

  if (!extension) {
    throw new ApiError(422, 'CV phải có định dạng PDF hoặc DOCX.', {
      [field]: 'Định dạng tệp không hợp lệ (chỉ nhận PDF hoặc DOCX).',
    });
  }

  if (file.size > MAX_CV_BYTES) {
    throw new ApiError(422, 'Tệp CV vượt quá dung lượng cho phép (5MB).', {
      [field]: 'Tệp CV không được vượt quá 5MB.',
    });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const directory = path.join(process.cwd(), 'public', 'uploads', folder);
  await mkdir(directory, { recursive: true });

  const fileName = `${randomUUID()}.${extension}`;
  await writeFile(path.join(directory, fileName), bytes);

  return {
    url: `/uploads/${folder}/${fileName}`,
    originalName: file.name.replace(/\.[^.]+$/, '').slice(0, 255),
    extension: extension as 'pdf' | 'docx',
  };
}

/**
 * Xóa tệp đã tải lên khỏi đĩa dựa trên URL công khai `/uploads/...`.
 *
 * Chỉ tác động tới tệp nằm trong `public/uploads` (bỏ qua URL ngoài/`null` để an toàn).
 * Tệp đã không còn sẽ được bỏ qua êm thay vì báo lỗi, nhờ đó luồng nghiệp vụ DB
 * không bị chặn khi dọn dẹp tệp.
 */
export async function deleteUploadFile(url: string | null | undefined): Promise<void> {
  if (!url || typeof url !== 'string' || !url.startsWith('/uploads/')) return;

  const uploadsRoot = path.join(process.cwd(), 'public', 'uploads');
  const absolute = path.resolve(process.cwd(), 'public', url.replace(/^\/+/, ''));

  // Chặn path traversal: chỉ cho phép xóa trong thư mục uploads.
  if (absolute !== uploadsRoot && !absolute.startsWith(`${uploadsRoot}${path.sep}`)) return;

  try {
    await unlink(absolute);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.error('[upload] Không xóa được tệp:', url, error);
    }
  }
}
