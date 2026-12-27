import { useState } from 'react';
import { BlurredSample } from '@/components/ui/start/BlurredSample';
import { StartBar } from '@/components/ui/start/StartBar';
import { BookingsCalendarView } from '@/components/builder/entries/calendar/BookingsCalendarView';
import { useGoToForms } from '@/hooks/useGoToForms';
import analytics from '@/pages/formAnalytics/FormAnalytics.module.css';
import { bookingCalendarEvents } from './bookingCalendarEvents';
import { sampleBookings } from './sampleBookings';

const ignore = () => undefined;

export function BookingsEmpty() {
  const goToForms = useGoToForms();
  const [events] = useState(() => bookingCalendarEvents(sampleBookings()));

  return (
    <div className={analytics.stack}>
      <StartBar
        title="Take bookings with any form"
        text="Add a booking field to a form and every meeting lands on this calendar. The one below is a sample."
        action={{ label: 'Go to forms', onClick: goToForms }}
      />
      <BlurredSample>
        <BookingsCalendarView events={events} loading={false} shortcuts={false} onOpen={ignore} />
      </BlurredSample>
    </div>
  );
}
