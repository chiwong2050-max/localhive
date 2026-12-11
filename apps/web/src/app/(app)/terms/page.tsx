import Link from 'next/link';
import { BreadcrumbJsonLd } from '@/components/json-ld';

const SECTIONS: { t: string; items: string[] }[] = [
  {
    t: 'About these terms',
    items: [
      'These are plain-language terms for using LocalHive. By creating an account or using the website, you agree to them.',
      'If you do not agree with these terms, please do not use LocalHive.',
    ],
  },
  {
    t: 'Who can use LocalHive',
    items: [
      'You must be 18 or older to use LocalHive. Everyone confirms they are 18 or over when they sign up.',
      'You must give accurate information and keep your account details secure. Do not share your account with anyone else.',
    ],
  },
  {
    t: 'Behaviour and content',
    items: [
      'Be respectful. Do not harass, threaten, deceive or impersonate anyone.',
      'Do not post unlawful, hateful, sexually explicit or spam content, and do not post anyone\u2019s private information.',
      'Do not use LocalHive to sell goods or services, to ask for money, or to promote scams.',
      'You are responsible for the content you post. We may remove content and suspend accounts that break these rules.',
    ],
  },
  {
    t: 'Meeting other members',
    items: [
      'LocalHive helps people arrange meet-ups, but it does not run them and is not present at them.',
      'Meet in public places, tell someone where you are going, and arrange your own travel. You take part in any meeting at your own risk.',
      'Never send money or share bank details with someone you have met on LocalHive.',
    ],
  },
  {
    t: 'Reporting and moderation',
    items: [
      'Every message thread, group post and event has a Report button. Blocking stops contact and hides you from each other.',
      'We review reports and may remove content or restrict accounts. We may also remove accounts that repeatedly break the rules.',
    ],
  },
  {
    t: 'Privacy',
    items: [
      'How we handle your information is explained in the Privacy Policy.',
      'LocalHive shows your suburb and an approximate distance only. Your exact address and exact location are never shown.',
    ],
  },
  {
    t: 'Ending your account',
    items: [
      'You can delete your account and profile at any time from your profile page.',
      'We may suspend or end access if these terms are broken.',
    ],
  },
  {
    t: 'Changes to these terms',
    items: [
      'We may update these terms from time to time. The current version always appears on this page.',
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'Terms of Use', path: '/terms' },
        ]}
      />
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">Terms of Use</h1>
      <p className="mt-2 text-gray-700">
        These terms set out the rules for using LocalHive. They are written in plain language.
      </p>

      <div className="mt-4 flex flex-col gap-4">
        {SECTIONS.map((s) => (
          <section key={s.t}>
            <h2 className="font-bold text-[#0F6B5C]">{s.t}</h2>
            <ul className="mt-2 list-disc pl-5 text-sm text-gray-700">
              {s.items.map((it) => (
                <li key={it} className="mt-1">
                  {it}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <p className="mt-6 text-sm text-gray-700">
        See also the{' '}
        <Link href="/privacy" className="font-semibold underline">
          Privacy Policy
        </Link>{' '}
        and the{' '}
        <Link href="/guidelines" className="font-semibold underline">
          Community Guidelines
        </Link>
        . If you have a question, use the{' '}
        <Link href="/contact" className="font-semibold underline">
          Contact page
        </Link>
        .
      </p>
    </div>
  );
}
