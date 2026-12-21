import { listGroups } from '@/app/api/utils/listings';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { InterestBrowse } from '@/components/interest-browse';
import { GroupsClient, type GroupsData } from './groups-client';

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function param(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : '';
}

export default async function GroupsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const q = param(sp.q);
  const near = param(sp.near);

  let initialData: GroupsData;
  try {
    initialData = await listGroups(new URLSearchParams({ q, near, sort: 'nearest', page: '1' }));
  } catch (error) {
    console.error('Could not load groups on the server:', error);
    initialData = { total: 0, page: 1, pageSize: 20, groups: [] };
  }

  return (
    <>
      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Groups', path: '/groups' },
        ]}
      />
      <GroupsClient initialData={initialData} initialQ={q} initialNear={near} />
      <InterestBrowse current="groups" />
    </>
  );
}
