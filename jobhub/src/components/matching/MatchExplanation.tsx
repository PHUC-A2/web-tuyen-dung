import { CheckCircle2, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui';
import type { MatchingExplanationDto } from '@/types/matching';
import { CRITERIA_MATCHED_THRESHOLD, MATCHING_CRITERIA_ROWS } from './matchingLabels';

/**
 * Lý do phù hợp/chưa phù hợp suy ra từ `explanation` (BR08 — T12.2/T13.2).
 * Hiển thị tóm tắt các tiêu chí đạt và mở rộng để xem chi tiết từng tiêu chí
 * (kèm kỹ năng khớp/thiếu khi có).
 */
export function MatchExplanation({ explanation }: { explanation: MatchingExplanationDto | null }) {
  if (!explanation) {
    return (
      <p className="text-body-sm text-text-tertiary">Chưa có dữ liệu phân tích mức độ phù hợp.</p>
    );
  }

  const matched = MATCHING_CRITERIA_ROWS.filter(
    (row) => explanation[row.key].score >= CRITERIA_MATCHED_THRESHOLD,
  );
  const missing = MATCHING_CRITERIA_ROWS.filter(
    (row) => explanation[row.key].score < CRITERIA_MATCHED_THRESHOLD,
  );

  return (
    <details className="flex flex-col gap-2 text-body-sm">
      <summary className="inline-flex w-fit cursor-pointer list-none items-center gap-1.5 font-medium text-text-link transition-colors duration-150 ease-out hover:underline">
        Xem lý do phù hợp
      </summary>

      <div className="flex flex-col gap-3 pt-2">
        <div className="flex flex-wrap gap-1.5">
          {matched.map((row) => (
            <Badge key={row.key} variant="success" icon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}>
              {row.label}
            </Badge>
          ))}
          {missing.map((row) => (
            <Badge key={row.key} variant="neutral" icon={<XCircle className="h-3.5 w-3.5" aria-hidden="true" />}>
              {row.label}
            </Badge>
          ))}
        </div>

        <ul className="flex flex-col gap-2.5">
          {MATCHING_CRITERIA_ROWS.map((row) => {
            const detail = explanation[row.key];
            return (
              <li key={row.key} className="flex flex-col gap-0.5">
                <span className="font-medium text-text-secondary">{row.label}</span>
                <span className="text-text-tertiary">{detail.reason}</span>
                {detail.matched && detail.matched.length > 0 ? (
                  <span className="flex flex-wrap gap-1 pt-0.5">
                    {detail.matched.map((name) => (
                      <Badge key={`matched-${name}`} variant="success">
                        {name}
                      </Badge>
                    ))}
                  </span>
                ) : null}
                {detail.missing && detail.missing.length > 0 ? (
                  <span className="flex flex-wrap gap-1 pt-0.5">
                    {detail.missing.map((name) => (
                      <Badge key={`missing-${name}`} variant="error">
                        {name}
                      </Badge>
                    ))}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </details>
  );
}
