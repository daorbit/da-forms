import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/components/ui/PageHeader';
import { DocsButton } from '@/components/ui/DocsButton';
import { ViewFormsLink } from '@/components/ui/ViewFormsLink';
import { RefreshButton } from '@/components/ui/RefreshButton';
import { UpdatedAgo } from '@/components/ui/UpdatedAgo';
import { ExportButton } from '@/components/ui/ExportButton';
import { useRememberedParams } from '@/hooks/useRememberedParams';
import { exportSourcesCsv } from '@/pages/formAnalytics/analyticsExport';
import { HostNotificationsBell } from '@/components/HostNotificationsBell';
import { IS_EMBEDDED } from '@/lib/bootParams';
import { useWorkspaceId } from '@/hooks/useWorkspaceId';
import type { AnalyticsRange } from '@/types/formsAnalytics';
import { useFormsAnalytics } from '@/pages/formAnalytics/useFormsAnalytics';
import { AnalyticsToolbar } from '@/pages/formAnalytics/AnalyticsToolbar';
import { AnalyticsLoadError } from '@/pages/formAnalytics/AnalyticsLoadError';
import { AnalyticsSkeleton } from '@/pages/formAnalytics/AnalyticsSkeleton';
import analytics from '@/pages/formAnalytics/FormAnalytics.module.css';
import { LeadSourcesSections } from './LeadSourcesSections';

const RANGES: AnalyticsRange[] = ['7d', '30d', '90d'];
const REMEMBERED = ['form', 'range'];

function readRange(value: string | null): AnalyticsRange {
  return RANGES.includes(value as AnalyticsRange) ? (value as AnalyticsRange) : '30d';
}

export default function LeadSourcesPage() {
  const workspaceId = useWorkspaceId();
  useRememberedParams(REMEMBERED);
  const [params, setParams] = useSearchParams();
  const range = readRange(params.get('range'));
  const formId = params.get('form');
  const { data, updatedAt, loading, refreshing, refresh } = useFormsAnalytics(workspaceId, range, formId);

  const update = (next: { range?: AnalyticsRange; form?: string | null }) => {
    const search = new URLSearchParams(params);
    if (next.range) search.set('range', next.range);
    if (next.form !== undefined) {
      if (next.form) search.set('form', next.form);
      else search.delete('form');
    }
    setParams(search, { replace: true });
  };

  return (
    <div className={analytics.page}>
      <PageHeader
        title="Lead sources"
        description="Which marketing brings leads, and which of them you win, across every form."
        actions={
          <>
            <ViewFormsLink />
            <UpdatedAgo at={updatedAt} />
            <ExportButton onExport={() => data && exportSourcesCsv(data)} disabled={!data} hint="Export sources" />
            <RefreshButton onRefresh={refresh} refreshing={refreshing} hint="Refresh numbers" />
            <DocsButton path="/lead-capture" />
            {IS_EMBEDDED && <HostNotificationsBell />}
          </>
        }
      />

      <AnalyticsToolbar
        range={range}
        onRange={(r) => update({ range: r })}
        formId={formId}
        onForm={(id) => update({ form: id })}
        forms={data?.forms ?? []}
      />

      {loading ? (
        <AnalyticsSkeleton />
      ) : data ? (
        <LeadSourcesSections data={data} range={range} />
      ) : (
        <AnalyticsLoadError title="Couldn't load your lead sources" onRetry={refresh} />
      )}
    </div>
  );
}
