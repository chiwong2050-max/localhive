import Link from 'next/link';
import { BreadcrumbJsonLd } from '@/components/json-ld';

const SECTIONS: { t: string; items: string[] }[] = [
  {
    t: 'Overview',
    items: [
      'This policy explains, in plain language, what information LocalHive collects, how it is used and the choices you have.',
      'LocalHive is a neighbourhood community website for adults 18 and over. The short version: we collect what is needed to run the service, and we never show your exact address, exact location or email address to other members.',
    ],
  },
  {
    t: 'What we collect',
    items: [
      'Account details such as your email address and password, so you can sign in.',
      'Profile details you choose to add, such as your name, your suburb and your interests.',
      'The content you create, such as group posts, events and messages, and reports you send to moderators.',
      'Basic technical information needed to keep the service working and safe, such as session details.',
    ],
  },
  {
    t: 'What we never show',
    items: [
      'Your exact address.',
      'Your exact location. Other members see your suburb and an approximate distance only.',
      'Your email address. Other members cannot see it.',
    ],
  },
  {
    t: 'How we use your information',
    items: [
      'To create and run your account, and to show you people, groups and events near your suburb.',
      'To keep the community safe, including reviewing reports and removing content that breaks the rules.',
      'To understand and fix problems with the service.',
    ],
  },
  {
    t: 'Location and distance',
    items: [
      'When you use features like \u201cNear me\u201d, your device may share an approximate location once, only to work out your suburb.',
      'Distances shown to other members are approximate and rounded. Exact coordinates are never shown or stored on your profile.',
    ],
  },
  {
    t: 'Cookies and similar technologies',
    items: [
      'LocalHive uses cookies and session information to keep you signed in and to run the service securely. These are needed for the website to work.',
      'Small preferences are saved on your device so your choices are remembered next time. For example, the "Larger text" setting is stored in a cookie.',
      'We do not set advertising cookies or third-party analytics cookies ourselves. Google and its advertising partners may set their own cookies for advertising, as described in "Advertising and cookies" below.',
    ],
  },
  {
    t: 'Keeping your information safe',
    items: [
      'We take reasonable steps to protect your information and to limit access to it.',
      'No online service can promise perfect security, so please use a strong, unique password.',
    ],
  },
  {
    t: 'Your choices',
    items: [
      'You can edit your profile details at any time.',
      'You can delete your account and profile from your profile page. When you do, your account is removed.',
      'You can report content or members you are worried about using the Report buttons.',
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'Privacy Policy', path: '/privacy' },
        ]}
      />
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">Privacy Policy</h1>
      <p className="mt-2 text-gray-700">
        LocalHive is built to be private by design. Your suburb and an approximate distance are the
        most other members ever see.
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

        <section>
          <h2 className="font-bold text-[#0F6B5C]">Advertising and cookies</h2>
          <ul className="mt-2 list-disc pl-5 text-sm text-gray-700">
            <li className="mt-1">
              LocalHive may show advertising, for example Google AdSense. Advertising is served by
              third-party advertising vendors, including Google.
            </li>
            <li className="mt-1">
              Third-party vendors, including Google, use cookies and similar technologies to serve
              ads based on your prior visits to this site or other sites.
            </li>
            <li className="mt-1">
              Google&rsquo;s use of advertising cookies lets it and its partners serve ads based on
              your visits to this site and/or other sites on the Internet.
            </li>
            <li className="mt-1">
              You can opt out of personalised advertising in{' '}
              <a
                href="https://adssettings.google.com"
                className="font-semibold underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                Google Ads Settings
              </a>
              . You can also opt out of some third-party vendors&rsquo; use of cookies for
              personalised advertising at{' '}
              <a
                href="https://www.aboutads.info/choices/"
                className="font-semibold underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                aboutads.info
              </a>{' '}
              (or{' '}
              <a
                href="https://optout.networkadvertising.org"
                className="font-semibold underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                optout.networkadvertising.org
              </a>
              ). Read more about{' '}
              <a
                href="https://policies.google.com/technologies/partner-sites"
                className="font-semibold underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                how Google uses information from sites or apps that use its services
              </a>
              .
            </li>
            <li className="mt-1">
              You can also block or delete cookies in your browser settings. If you do, some
              features may work less well &mdash; for example, your saved settings may not be
              remembered.
            </li>
            <li className="mt-1">
              Visitors in the EEA, UK and Switzerland: where the law requires it, ads and cookies
              are only used after you give consent.
            </li>
            <li className="mt-1">
              If you have any questions, contact us at{' '}
              <a
                href="mailto:support@neighborlocal.community"
                className="font-semibold underline"
              >
                support@neighborlocal.community
              </a>{' '}
              or use the{' '}
              <Link href="/contact" className="font-semibold underline">
                Contact page
              </Link>
              .
            </li>
          </ul>
          <p className="mt-2 text-xs text-gray-500">Last updated: 13 December 2026.</p>
        </section>
      </div>

      <p className="mt-6 text-sm text-gray-700">
        See also the{' '}
        <Link href="/terms" className="font-semibold underline">
          Terms of Use
        </Link>
        . If you have a question about your information, use the{' '}
        <Link href="/contact" className="font-semibold underline">
          Contact page
        </Link>
        .
      </p>
    </div>
  );
}
