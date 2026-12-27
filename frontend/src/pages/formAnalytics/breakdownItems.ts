import type { FormsAnalytics } from '@/types/formsAnalytics';
import type { BreakdownItem } from './BreakdownCard';
import { label } from './analyticsFormat';

export function sourceItems({ sources }: FormsAnalytics): BreakdownItem[] {
  return sources.map((s) => ({ key: s.source, label: s.source, value: s.count }));
}

export function campaignItems({ campaigns }: FormsAnalytics): BreakdownItem[] {
  return campaigns.map((c) => ({ key: c.campaign, label: c.campaign, value: c.count }));
}

export function stageItems({ stages }: FormsAnalytics): BreakdownItem[] {
  return stages.map((s) => ({ key: s.stage, label: label(s.stage), value: s.count }));
}

export function deviceItems({ devices }: FormsAnalytics): BreakdownItem[] {
  return devices
    .filter((d) => d.device !== 'unknown')
    .map((d) => ({ key: d.device, label: label(d.device), value: d.count }));
}
