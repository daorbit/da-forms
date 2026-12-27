import type { CSSProperties, ReactNode } from 'react';
import { RankCard } from '@/components/rank/RankCard';
import type { SourceBreakdownEntry } from '@/lib/api';
import { NOT_TRACKED } from '@/lib/leadSource';
import { percent } from './insightMath';
import classes from './InsightsModal.module.css';
import sources from './LeadSourcesCard.module.css';

interface Props {
  items: SourceBreakdownEntry[];
  empty: ReactNode;
  limit?: number;
  footer?: ReactNode;
  sampleNote?: string;
}

function SourcesTable({ items }: { items: SourceBreakdownEntry[] }) {
  const top = items[0]?.count ?? 0;

  return (
    <div className={sources.table} role="table" aria-label="Lead sources">
      <div className={sources.row} data-head role="row">
        <span role="columnheader">Source</span>
        <span role="columnheader">Leads</span>
        <span role="columnheader">Won</span>
        <span role="columnheader">Win rate</span>
      </div>
      {items.map((item) => (
        <div key={item.source} className={sources.item} role="row">
          <div className={sources.row}>
            <span className={sources.label} data-muted={item.source === NOT_TRACKED || undefined} role="cell">
              {item.source}
            </span>
            <span className={sources.value} role="cell">
              {item.count.toLocaleString()}
            </span>
            <span className={sources.value} data-won={item.won > 0 || undefined} role="cell">
              {item.won.toLocaleString()}
            </span>
            <span className={sources.value} role="cell">
              {percent(item.won, item.count)}%
            </span>
          </div>
          <span className={classes.meter}>
            <span
              className={classes.meterFill}
              style={{ '--w': `${percent(item.count, top)}%` } as CSSProperties}
            />
          </span>
        </div>
      ))}
    </div>
  );
}

export function LeadSourcesCard({ items, empty, limit = 8, footer, sampleNote }: Props) {
  const leads = items.reduce((n, item) => n + item.count, 0);
  const won = items.reduce((n, item) => n + item.won, 0);
  const summary = `${leads.toLocaleString()} leads · ${won.toLocaleString()} won`;

  return (
    <RankCard
      title="Lead sources"
      subtitle={items.length > 0 ? summary : undefined}
      fill={false}
      sampleNote={sampleNote}
      footer={footer && <div className={sources.footer}>{footer}</div>}
    >
      {items.length === 0 ? (
        <div className={classes.listEmpty}>{empty}</div>
      ) : (
        <SourcesTable items={items.slice(0, limit)} />
      )}
    </RankCard>
  );
}
