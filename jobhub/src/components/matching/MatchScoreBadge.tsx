import { Badge } from '@/components/ui';
import { formatMatchScore, MATCHING_LEVEL_LABELS, MATCHING_LEVEL_VARIANTS } from './matchingLabels';
import type { MatchingLevel } from '@/types/matching';

/** Hiển thị % phù hợp kèm badge mức phù hợp dùng Semantic Colors (T12.2 / T13.2). */
export function MatchScoreBadge({ score, level }: { score: number; level: MatchingLevel }) {
  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <span className="text-h3 font-bold leading-none text-primary-700">{formatMatchScore(score)}</span>
      <Badge variant={MATCHING_LEVEL_VARIANTS[level]}>{MATCHING_LEVEL_LABELS[level]}</Badge>
    </div>
  );
}
