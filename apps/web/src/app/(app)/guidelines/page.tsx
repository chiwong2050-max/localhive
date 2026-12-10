import { pageMetadata } from '@/lib/seo';
import { BreadcrumbJsonLd } from '@/components/json-ld';

export const metadata = pageMetadata({
  title: 'Community Guidelines | LocalHive',
  description:
    'The LocalHive community rules: be kind, no harassment or scams, adults 18+, public events, honest profiles, and fair moderation.',
  path: '/guidelines',
});

const RULES = [
  {
    t: 'Be kind and respectful',
    d: 'Treat every member the way you would want to be treated — in messages, posts and events.',
  },
  {
    t: 'No harassment or hate',
    d: 'No bullying, discrimination, hate speech or unwanted attention of any kind. Ever.',
  },
  {
    t: 'Adults only, family-friendly content',
    d: 'LocalHive is for adults 18 and over. No adult content, and nothing involving minors.',
  },
  {
    t: 'No scams or selling',
    d: 'No spam, pyramid schemes, or asking anyone for money, gifts or bank details. Events are free or cost-shared — no selling.',
  },
  {
    t: 'Be honest',
    d: 'Use your real first name or a friendly nickname. Do not impersonate others. Organisations must say so on their profile.',
  },
  {
    t: 'Respect privacy',
    d: 'Never press someone for their address, phone number or personal details. Approximate distance is all anyone needs.',
  },
  {
    t: 'Meet in public places',
    d: 'Events must be held in public places — cafés, parks, libraries. Follow the Safety Centre advice.',
  },
  {
    t: 'Report problems',
    d: 'Use the Report buttons or the footer form. Moderators review every report fairly and may contact you about it.',
  },
];

export default function GuidelinesPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'Community Guidelines', path: '/guidelines' },
        ]}
      />
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">Community Guidelines</h1>
      <p className="mt-2 text-gray-700">
        Our promise: LocalHive is a respectful, family-friendly space for adults 18 and over.
      </p>

      <div className="mt-4 flex flex-col gap-3">
        {RULES.map((r, i) => (
          <div key={r.t} className="rounded-xl border border-[#eee2c8] p-4">
            <h2 className="font-bold text-[#0F6B5C]">
              {i + 1}. {r.t}
            </h2>
            <p className="mt-1 text-sm text-gray-700">{r.d}</p>
          </div>
        ))}
      </div>

      <p className="mt-4 text-sm text-gray-700">
        Breaking these rules can lead to a warning, a 7-day suspension, or permanent removal.
        Moderators log every action. If your account is suspended, you can appeal from your profile
        page.
      </p>
    </div>
  );
}
