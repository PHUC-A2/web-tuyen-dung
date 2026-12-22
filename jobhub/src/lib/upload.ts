import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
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
