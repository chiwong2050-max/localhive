import Link from 'next/link';
import { pageMetadata } from '@/lib/seo';
import { FaqJsonLd, BreadcrumbJsonLd } from '@/components/json-ld';

export const metadata = pageMetadata({
  title: 'LocalHive FAQ — Questions and answers',
  description:
    'How LocalHive works: joining free, privacy and distance, messaging, reporting problems, and contacting the team. Plain answers to common questions.',
  path: '/faq',
});

const GROUPS: { heading: string; faqs: { q: string; a: string }[] }[] = [
  {
    heading: 'What LocalHive is',
    faqs: [
      {
        q: 'What is LocalHive?',
        a: 'LocalHive is a free website that helps adults meet nearby people through shared interests. You can join local groups like walking or book clubs, and create or join small local events.',
      },
      {
        q: 'Who can join LocalHive?',
        a: 'Adults aged 18 and over. Everyone confirms they are 18 or older when they sign up.',
      },
      {
        q: 'Is LocalHive free?',
        a: 'Yes. There are no payments, subscriptions or ads. The app does not take payments of any kind.',
      },
      {
        q: 'Which areas does LocalHive cover?',
        a: 'LocalHive covers neighbourhoods in Australia, New Zealand, the United Kingdom and the United States. You pick your suburb or postcode from a list when you join.',
      },
    ],
  },
  {
    heading: 'How it works',
    faqs: [
      {
        q: 'How do I start?',
        a: 'Sign up with your email and a password, confirm you are 18 or over, then set up a short profile: your name, your suburb, and up to 12 interests. After that you can browse People nearby, Groups and Events.',
      },
      {
        q: 'How do groups work?',
        a: 'Anyone can create a group for an interest, like gardening or board games. Groups can be public or members-only. You join a group to see its members, posts and events.',
      },
      {
        q: 'How do events work?',
        a: 'Any member can create an event with a title, time and suburb. Others RSVP to say they are going or maybe. Events are small and meant for public places like cafés, parks and libraries.',
      },
      {
        q: 'How do I message someone?',
        a: 'You send a connection request from their card on the People nearby page. If they accept, you can both message each other. You cannot message someone who has not accepted your request.',
      },
    ],
  },
  {
    heading: 'Privacy and safety',
    faqs: [
      {
        q: 'What does LocalHive show about my location?',
        a: 'Other members see your suburb and, if you turn it on, an approximate distance like "about 3 km". Your exact address and exact location are never shown to anyone.',
      },
      {
        q: 'Who can see my profile?',
        a: 'You choose: everyone on LocalHive, only your accepted connections, or nobody (hidden). You can also limit how far away people can find you: 5, 10, 25 or 50 km.',
      },
      {
        q: 'Can I hide or delete my profile?',
        a: 'Yes. In "My profile and settings" you can pause your profile to hide it temporarily, or delete your account and data for good. Deleting removes your profile, messages, connections and RSVPs.',
      },
      {
        q: 'How do I stay safe at a meet-up?',
        a: 'Meet in public places, tell a friend where you are going, and never send money to anyone you meet online. The Safety Centre page has the full list of tips.',
      },
    ],
  },
  {
    heading: 'Problems and contact',
    faqs: [
      {
        q: 'How do I report someone?',
        a: 'Use the Report button in any message thread, or the "Report a problem" form in the footer of every page. Moderators review every report.',
      },
      {
        q: 'How do I block someone?',
        a: 'Use the Block button in the message thread with that person, or on their connection request. Blocking stops them from seeing you or contacting you.',
      },
      {
        q: 'How do I contact the team?',
        a: 'Use the "Report a problem / Suggest an idea" form in the footer of any page, or the Contact page. A moderator reads these and replies.',
      },
    ],
  },
];

const ALL_FAQS = GROUPS.flatMap((g) => g.faqs);

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <FaqJsonLd faqs={ALL_FAQS} />
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'FAQ', path: '/faq' },
        ]}
      />
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">Frequently asked questions</h1>
      <p className="mt-2 text-gray-700">Short, honest answers about how LocalHive works.</p>

      {GROUPS.map((group) => (
        <section key={group.heading} className="mt-6">
          <h2 className="text-lg font-bold text-[#0F6B5C]">{group.heading}</h2>
          <div className="mt-2 flex flex-col gap-3">
            {group.faqs.map((f) => (
              <div key={f.q} className="rounded-xl border border-[#eee2c8] p-4">
                <h3 className="font-bold text-[#0F6B5C]">{f.q}</h3>
                <p className="mt-1 text-sm text-gray-700">{f.a}</p>
              </div>
            ))}
          </div>
        </section>
      ))}

      <p className="mt-6 text-sm text-gray-600">
        Still stuck?{' '}
        <Link href="/contact" className="font-semibold underline">
          Contact us
        </Link>{' '}
        or use the form in the footer of any page.
      </p>
    </div>
  );
}
