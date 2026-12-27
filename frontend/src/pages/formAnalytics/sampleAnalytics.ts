import type { FormPerformance, FormsAnalytics } from '@/types/formsAnalytics';

const DAILY_RESPONSES = [3, 5, 4, 7, 6, 9, 5, 8, 11, 7, 10, 13, 9, 12];
const VIEWS_PER_RESPONSE = 4;
const PREVIOUS_SHARE = 0.78;
const OPEN_HOUR = 7;
const OPEN_HOURS = 15;
const PEAK_HOUR = 14;
const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];

const PERFORMANCE: FormPerformance[] = [
  { id: 'sample-demo', title: 'Product demo', status: 'published', views: 412, responses: 118, abandoned: 41, completionRate: 0.29, responsesChange: 24 },
  { id: 'sample-contact', title: 'Contact us', status: 'published', views: 286, responses: 64, abandoned: 28, completionRate: 0.22, responsesChange: 9 },
  { id: 'sample-newsletter', title: 'Newsletter', status: 'published', views: 158, responses: 32, abandoned: 12, completionRate: 0.2, responsesChange: -6 },
];

function sampleHeatmap(): FormsAnalytics['heatmap'] {
  return WEEKDAYS.flatMap((day) =>
    Array.from({ length: OPEN_HOURS }, (_, i) => {
      const hour = OPEN_HOUR + i;
      const quiet = day === 0 || day === 6 ? 4 : 0;
      return { day, hour, count: Math.max(0, 9 - Math.abs(hour - PEAK_HOUR) - quiet + ((day + hour) % 3)) };
    }),
  );
}

export function sampleAnalytics(data: FormsAnalytics): FormsAnalytics {
  const daily = data.daily.map(({ date }, i) => {
    const responses = DAILY_RESPONSES[i % DAILY_RESPONSES.length];
    return { date, responses, views: responses * VIEWS_PER_RESPONSE, abandoned: Math.round(responses / 3) };
  });
  const sum = (key: 'views' | 'responses' | 'abandoned') => daily.reduce((n, day) => n + day[key], 0);
  const totals = {
    views: sum('views'),
    responses: sum('responses'),
    abandoned: sum('abandoned'),
    completionRate: 1 / VIEWS_PER_RESPONSE,
  };

  return {
    ...data,
    formId: null,
    totals,
    previous: { ...totals, responses: Math.round(totals.responses * PREVIOUS_SHARE) },
    daily,
    performance: PERFORMANCE,
    sources: [
      { source: 'Google', count: 84, won: 19 },
      { source: 'Instagram', count: 57, won: 11 },
      { source: 'Newsletter', count: 36, won: 10 },
      { source: 'LinkedIn', count: 22, won: 6 },
      { source: 'Direct', count: 15, won: 2 },
    ],
    campaigns: [
      { campaign: 'spring-sale', count: 46 },
      { campaign: 'webinar', count: 31 },
      { campaign: 'retarget', count: 18 },
      { campaign: 'launch', count: 12 },
    ],
    heatmap: sampleHeatmap(),
    stages: [
      { stage: 'new', count: 92 },
      { stage: 'contacted', count: 54 },
      { stage: 'won', count: 48 },
      { stage: 'qualified', count: 20 },
    ],
    leadScore: { average: 72, scored: 214 },
    devices: [
      { device: 'mobile', count: 128 },
      { device: 'desktop', count: 74 },
      { device: 'tablet', count: 12 },
    ],
    duration: { averageMs: 94_000, timed: 214 },
    dropOff: [
      { fieldId: 'sample-phone', label: 'Phone number', index: 3, abandoned: 14 },
      { fieldId: 'sample-budget', label: 'Budget', index: 5, abandoned: 9 },
    ],
    partialsEnabled: true,
  };
}
