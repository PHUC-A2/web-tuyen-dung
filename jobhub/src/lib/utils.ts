import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Ghép nhiều class Tailwind, tự động xử lý xung đột tiện ích (class sau thắng).
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
