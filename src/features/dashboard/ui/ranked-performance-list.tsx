interface RankedPerformanceItem {
  label: string;
  matchCount: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  averageCombatScore: number | null;
}

interface RankedPerformanceListProps {
  items: RankedPerformanceItem[];
  emptyLabel: string;
}

function buildRecordLabel(item: RankedPerformanceItem) {
  return `${item.wins}W-${item.losses}L${
    item.draws > 0 ? `-${item.draws}D` : ""
  }`;
}

export function RankedPerformanceList({
  items,
  emptyLabel,
}: RankedPerformanceListProps) {
  if (items.length === 0) {
    return (
      <p className="theme-stat-tile text-sm leading-6 text-muted">
        {emptyLabel}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div
          key={item.label}
          className="theme-stat-tile text-sm text-ink"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="font-medium text-ink">{item.label}</p>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
              {item.winRate}% win
            </p>
          </div>
          <p className="mt-2 leading-6">
            {buildRecordLabel(item)} across {item.matchCount} matches
            {item.averageCombatScore != null
              ? ` • ${item.averageCombatScore} ACS`
              : ""}
          </p>
        </div>
      ))}
    </div>
  );
}
