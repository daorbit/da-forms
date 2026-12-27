import type { CalendarBooking } from '@/lib/api';

const FORMS = ['Discovery call', 'Product demo', 'Site visit'];
const PEOPLE = ['Maya Chen', 'Leo Martin', 'Priya Nair', 'Tom Becker', 'Sara Lopez', 'Omar Aziz', 'Nina Rossi'];
const DAY_OFFSETS = [-26, -23, -20, -17, -15, -12, -9, -8, -5, -3, -1, 1, 1, 2, 4, 5, 7, 8, 11, 13, 16, 19, 22, 25];
const HOURS = [10, 14, 11, 16, 9, 15];
const MINUTES = 30;

function dayAt(offset: number, hour: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hour, 0, 0, 0);
  return date;
}

export function sampleBookings(): CalendarBooking[] {
  return DAY_OFFSETS.map((offset, i) => {
    const start = dayAt(offset, HOURS[i % HOURS.length]);
    const formName = FORMS[i % FORMS.length];
    return {
      id: `sample-${i}`,
      formId: formName,
      formName,
      start: start.toISOString(),
      end: new Date(start.getTime() + MINUTES * 60_000).toISOString(),
      name: PEOPLE[i % PEOPLE.length],
    };
  }).sort((a, b) => a.start.localeCompare(b.start));
}
