import { useMemo } from 'react';
import type { FormsAnalytics } from '@/types/formsAnalytics';
import { sampleAnalytics } from './sampleAnalytics';

export function useSampleAnalytics(data: FormsAnalytics) {
  const { totals, previous } = data;
  const isSample = totals.responses === 0 && previous.responses === 0;
  const isViewSample = isSample && totals.views === 0;
  const shown = useMemo(() => (isSample ? sampleAnalytics(data) : data), [isSample, data]);

  return {
    isSample,
    shown,
    shownViews: isViewSample ? shown : data,
    note: (text: string) => (isSample ? text : undefined),
    viewNote: (text: string) => (isViewSample ? text : undefined),
  };
}
