import type { ReactNode } from 'react';
import { RankCard } from '@/components/rank/RankCard';
import type { RankTone } from '@/components/rank/tones';

interface Props {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  tone?: RankTone;
  sampleNote?: string;
  children: ReactNode;
}

export function AnalyticsCard({ title, subtitle, actions, tone = 'blue', sampleNote, children }: Props) {
  return (
    <RankCard title={title} subtitle={subtitle} actions={actions} tone={tone} sampleNote={sampleNote}>
      {children}
    </RankCard>
  );
}
