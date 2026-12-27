import { LeadSourcesCard } from '@/components/builder/insights/LeadSourcesCard';
import { LeadSourcesHint } from '@/components/builder/insights/LeadSourcesHint';
import type { AnalyticsRange, FormsAnalytics } from '@/types/formsAnalytics';
import { BreakdownCard } from '@/pages/formAnalytics/BreakdownCard';
import { SampleStartBar } from '@/pages/formAnalytics/SampleStartBar';
import { TrendCard } from '@/pages/formAnalytics/TrendCard';
import { campaignItems, deviceItems, sourceItems, stageItems } from '@/pages/formAnalytics/breakdownItems';
import { useSampleAnalytics } from '@/pages/formAnalytics/useSampleAnalytics';
import analytics from '@/pages/formAnalytics/FormAnalytics.module.css';
import { LeadSourcesTiles } from './LeadSourcesTiles';

export function LeadSourcesSections({ data, range }: { data: FormsAnalytics; range: AnalyticsRange }) {
  const { isSample, shown, shownViews, note, viewNote } = useSampleAnalytics(data);

  return (
    <div className={analytics.stack}>
      <LeadSourcesTiles data={data} range={range} />
      {isSample && <SampleStartBar hasForms={data.forms.length > 0} goal="to get your first leads" />}
      <div className={analytics.split}>
        <TrendCard daily={shownViews.daily} sampleNote={viewNote('Leads and form views, day by day')} />
        <BreakdownCard
          title="Source mix"
          chart="donut"
          tone="blue"
          totalLabel="Leads"
          items={sourceItems(shown)}
          empty="No leads in this period."
          sampleNote={note('Where your leads come from')}
        />
      </div>
      <LeadSourcesCard
        items={shown.sources}
        limit={25}
        empty="No responses in this period yet."
        sampleNote={note('Which sources bring the leads you win')}
        footer={<LeadSourcesHint legacyEmbeds={0} />}
      />
      <div className={analytics.thirds}>
        <BreakdownCard
          title="Campaigns"
          tone="orange"
          totalLabel="Leads"
          items={campaignItems(shown)}
          empty="Add utm_campaign to a form link to see campaigns here."
          sampleNote={note('Add utm_campaign to a form link')}
        />
        <BreakdownCard
          title="Pipeline"
          tone="emerald"
          totalLabel="Leads"
          items={stageItems(shown)}
          empty="No leads in this period."
          sampleNote={note('How far each lead has moved')}
        />
        <BreakdownCard
          title="Devices"
          chart="donut"
          tone="violet"
          totalLabel="Leads"
          items={deviceItems(shown)}
          empty="Devices appear as new leads arrive."
          sampleNote={note('What people use to fill in your forms')}
        />
      </div>
    </div>
  );
}
