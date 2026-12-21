import { listEvents } from '@/app/api/utils/listings';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { InterestBrowse } from '@/components/interest-browse';
import { EventsClient, type EventsData } from './events-client';

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function param(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : '';
}

export default async function EventsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const q = param(sp.q);
  const near = param(sp.near);

  let initialData: EventsData;
  try {
    initialData = await listEvents(new URLSearchParams({ q, near, sort: 'nearest', page: '1' }));
  } catch (error) {
    console.error('Could not load events on the server:', error);
    initialData = { total: 0, page: 1, pageSize: 20, events: [] };
  }

  const initialDateTexts: Record<string, string> = {};
  for (const event of initialData.events) {
    initialDateTexts[event.slug] = new Date(event.start_at).toLocaleString('en-AU', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }

  return (
    <>
      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Events', path: '/events' },
        ]}
      />
      <EventsClient
        initialData={initialData}
        initialDateTexts={initialDateTexts}
        initialQ={q}
        initialNear={near}
      />
      <InterestBrowse current="events" />
    </>
  );
}
