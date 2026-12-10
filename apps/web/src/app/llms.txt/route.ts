import { SITE_URL } from '@/lib/seo';

export default function llms() {
  const content = `# LocalHive

> LocalHive is a free, family-friendly neighbourhood community web app for adults 18 and over. It helps people meet nearby neighbours through shared interests, join local interest groups, and create or join small local events. Privacy and safety come first: profiles show suburb and approximate distance only, never exact addresses.

Main sections:

- [Home](${SITE_URL}/): what LocalHive is and how it works.
- [Groups](${SITE_URL}/groups): browse and join local interest groups.
- [Events](${SITE_URL}/events): browse and RSVP to small local events.
- [Safety Centre](${SITE_URL}/safety): practical safety advice for meeting people.
- [Community Guidelines](${SITE_URL}/guidelines): the rules of the community.
- [FAQ](${SITE_URL}/faq): answers to common questions.
- [About](${SITE_URL}/about): what makes LocalHive different.
- [Terms of Use](${SITE_URL}/terms) and [Privacy Policy](${SITE_URL}/privacy).
- [Contact](${SITE_URL}/contact): how to reach the team.

LocalHive is for adults 18 and over. It is free, with no payments and no advertising. Members confirm they are 18 or over at sign-up. Meet-ups happen in public places.
`;
  return new Response(content, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
