import { pageMetadata } from '@/lib/seo';
import { BreadcrumbJsonLd } from '@/components/json-ld';
import { NearbySearch } from './nearby-search';

export const metadata = pageMetadata({
  title: 'Groups and events near you | LocalHive',
  description:
    'Type your suburb or postcode and pick from the list to find nearby groups and upcoming events. Free to use, suburb-level privacy, adults 18+.',
  path: '/near',
});

export default function NearPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'Near me', path: '/near' },
        ]}
      />
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">What is near you?</h1>
      <p className="mt-2 text-gray-700">
        Type your suburb or postcode and pick it from the list. We will show the groups and upcoming
        events closest to you.
      </p>

      <div className="mt-4">
        <NearbySearch />
      </div>

      <p className="mt-4 text-sm text-gray-500">
        Distances are approximate and rounded. LocalHive never shows your exact address or exact
        location.
      </p>
    </div>
  );
}
