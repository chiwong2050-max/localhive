import Link from 'next/link';
import { pageMetadata } from '@/lib/seo';
import { BreadcrumbJsonLd } from '@/components/json-ld';

export const metadata = pageMetadata({
  title: 'Safety Centre — Meet up safely | LocalHive',
  description:
    'Practical safety tips for meeting LocalHive members: public places, telling a friend, arranging your own travel, and how to report and block.',
  path: '/safety',
});

const EMERGENCY = [
  { country: 'Australia', number: '000' },
  { country: 'New Zealand', number: '111' },
  { country: 'United Kingdom', number: '999' },
  { country: 'United States and Canada', number: '911' },
  { country: 'European Union', number: '112' },
];

export default function SafetyPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'Safety Centre', path: '/safety' },
        ]}
      />
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">Safety Centre</h1>
      <p className="mt-2 text-gray-700">
        LocalHive is built for friendly, safe meet-ups. These short habits keep it that way.
      </p>

      <div className="mt-4 flex flex-col gap-3">
        {[
          {
            t: 'Meet in a public place the first time',
            d: 'Choose a café, park, library or another busy spot. Avoid private homes until you know someone well.',
          },
          {
            t: 'Tell a friend where you are going',
            d: 'Let a friend or family member know your plans and when you expect to be back. Check in with them afterwards.',
          },
          {
            t: 'Arrange your own travel',
            d: 'Get there and back on your own — your own car, public transport or a ride service. Do not accept a lift from someone you have just met.',
          },
          {
            t: 'Never send money or share bank details',
            d: 'No genuine LocalHive member will ask for money, gift cards or bank details. If someone does, report them straight away.',
          },
          {
            t: 'Protect your address',
            d: 'LocalHive never shows your exact address. Be careful about sharing your home details, phone number or workplace early on.',
          },
          {
            t: 'Trust your instincts',
            d: 'If something feels off, step away. You never owe anyone a meeting, a reply or an explanation.',
          },
        ].map((s) => (
          <div key={s.t} className="rounded-xl border border-[#eee2c8] bg-[#fffaf0] p-4">
            <h2 className="font-bold text-[#0F6B5C]">{s.t}</h2>
            <p className="mt-1 text-sm text-gray-700">{s.d}</p>
          </div>
        ))}
      </div>

      <section className="mt-6 rounded-xl border border-[#eee2c8] p-4">
        <h2 className="font-bold text-[#0F6B5C]">How to report and block</h2>
        <p className="mt-1 text-sm text-gray-700">
          Every message thread has <strong>Report</strong> and <strong>Block</strong> buttons. Group
          posts and events have a <strong>Report</strong> button too. You can also use the
          &ldquo;Report a problem&rdquo; form in the footer of every page. Reporting alerts our
          moderators; blocking stops all contact and hides you from each other.
        </p>
      </section>

      <section className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
        <h2 className="font-bold text-red-700">In an emergency</h2>
        <p className="mt-1 text-sm text-red-700">
          Call your local emergency number first — whoever you are, wherever you are. Then report the
          person to us. The numbers below are common examples; always use the number for the country
          you are in.
        </p>
        <ul className="mt-2 grid grid-cols-1 gap-1 text-sm text-red-800 sm:grid-cols-2">
          {EMERGENCY.map((e) => (
            <li key={e.country}>
              <strong>{e.number}</strong> — {e.country}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-red-800">
          Everywhere else, use your country&rsquo;s local emergency number. If you are not sure what
          it is, look it up before you need it.
        </p>
      </section>

      <p className="mt-4 text-sm text-gray-700">
        Questions? See the{' '}
        <Link href="/faq" className="font-semibold underline">
          FAQ
        </Link>{' '}
        or the{' '}
        <Link href="/contact" className="font-semibold underline">
          Contact page
        </Link>
        .
      </p>
    </div>
  );
}
