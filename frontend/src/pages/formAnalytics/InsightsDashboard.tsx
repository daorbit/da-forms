import type { AnalyticsRange, FormsAnalytics } from '@/types/formsAnalytics';
import { BreakdownCard } from './BreakdownCard';
import { CalloutsCard } from './CalloutsCard';
import { FunnelCard } from './FunnelCard';
import { HeatmapCard } from './HeatmapCard';
import { KpiStrip } from './KpiStrip';
import { PerformanceList } from './PerformanceList';
import { QualityCard } from './QualityCard';
import { SampleStartBar } from './SampleStartBar';
import { TrendCard } from './TrendCard';
import { campaignItems, deviceItems, sourceItems, stageItems } from './breakdownItems';
import { useSampleAnalytics } from './useSampleAnalytics';
import classes from './FormAnalytics.module.css';

interface Props {
  data: FormsAnalytics;
  range: AnalyticsRange;
  onOpen: (id: string) => void;
}

export function InsightsDashboard({ data, range, onOpen }: Props) {
  const { isSample, shown, shownViews, note, viewNote } = useSampleAnalytics(data);
  const hasForms = data.forms.length > 0;

  return (
    <div className={classes.stack}>
      <KpiStrip data={data} range={range} />
      {isSample && <SampleStartBar hasForms={hasForms} goal="to see how it performs" />}
      <div className={classes.split}>
        <TrendCard daily={shownViews.daily} sampleNote={viewNote('Responses and views, day by day')} />
        <CalloutsCard data={shown} sampleNote={note('Short notes on what changed')} />
      </div>
      {!data.formId && (
        <PerformanceList
          forms={hasForms ? data.performance : shown.performance}
          onOpen={onOpen}
          sampleNote={hasForms ? undefined : note('Every form, ranked by responses')}
        />
      )}
      <div className={classes.thirds}>
        <FunnelCard data={shownViews} sampleNote={viewNote('From first view to a finished response')} />
        <BreakdownCard
          title="Where responses come from"
          chart="donut"
          tone="teal"
          items={sourceItems(shown)}
          empty="No responses in this period."
          sampleNote={note('Search, social, email and direct visits')}
        />
        <BreakdownCard
          title="Devices"
          chart="donut"
          tone="violet"
          items={deviceItems(shown)}
          empty="Devices appear as new responses arrive."
          sampleNote={note('What people use to fill in your forms')}
        />
      </div>
      <div className={classes.split}>
        <HeatmapCard heatmap={shown.heatmap} sampleNote={note('Your busiest days and hours')} />
        <QualityCard data={shown} sampleNote={note('How many leads you win and follow up')} />
      </div>
      <div className={classes.split}>
        <BreakdownCard
          title="Campaigns"
          tone="orange"
          items={campaignItems(shown)}
          empty="Add utm_campaign to a form link to see campaigns here."
          sampleNote={note('Add utm_campaign to a form link')}
        />
        <BreakdownCard
          title="Pipeline"
          tone="emerald"
          items={stageItems(shown)}
          empty="No responses in this period."
          sampleNote={note('How far each lead has moved')}
        />
      </div>
    </div>
  );
}
