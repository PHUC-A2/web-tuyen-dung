import type { HTMLAttributes, TableHTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface TableProps extends TableHTMLAttributes<HTMLTableElement> {
  /** Bọc bảng trong vùng cuộn ngang để không tràn layout trên màn hình nhỏ. */
  wrapperClassName?: string;
}

/** Bảng dữ liệu dùng chung: header phân biệt rõ, hover dòng, action ở cột cuối. */
export function Table({ className, wrapperClassName, children, ...props }: TableProps) {
  return (
    <div className={cn('w-full overflow-x-auto rounded-lg border border-border bg-surface', wrapperClassName)}>
      <table className={cn('w-full border-collapse text-body', className)} {...props}>
        {children}
      </table>
    </div>
  );
}

export function TableHeader({ className, children, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead className={cn('bg-background', className)} {...props}>
      {children}
    </thead>
  );
}

export function TableBody({ className, children, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody className={cn('divide-y divide-border', className)} {...props}>
      {children}
    </tbody>
  );
}

export function TableRow({ className, children, ...props }: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr className={cn('transition-colors duration-150 ease-out hover:bg-surface-hover', className)} {...props}>
      {children}
    </tr>
  );
}

export function TableHead({ className, children, ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={cn(
        'h-[52px] whitespace-nowrap px-4 text-left align-middle text-body-sm font-semibold text-text-secondary',
        className,
      )}
      {...props}
    >
      {children}
    </th>
  );
}

export function TableCell({ className, children, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={cn('px-4 py-3 align-middle text-text-primary', className)} {...props}>
      {children}
    </td>
  );
}
