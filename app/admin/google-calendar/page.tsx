
import { requirePageUser } from '@/lib/auth/guard';
import GoogleCalendarView from './calendar-view';

export const dynamic = 'force-dynamic';

export default async function GoogleCalendarPage() {
  await requirePageUser(['admin']);

  return <GoogleCalendarView />;
}
