import Link from 'next/link';
import { BreadcrumbJsonLd } from '@/components/json-ld';
import { ContactForm } from './contact-form';

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'Contact', path: '/contact' },
        ]}
      />
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">Contact LocalHive</h1>
      <p className="mt-2 text-gray-700">
        Send us a message and our moderators will read it. Use this form to report a problem, report
        a safety concern, or suggest an idea.
      </p>

      <ContactForm />

      <p className="mt-4 text-sm text-gray-700">
        In an emergency, call your local emergency number first. Then report the person to us using
        the Report button on their profile or message thread. See the{' '}
        <Link href="/safety" className="font-semibold underline">
          Safety Centre
        </Link>{' '}
        for more.
      </p>
    </div>
  );
}
