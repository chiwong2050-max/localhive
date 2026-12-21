import type { Metadata } from 'next';
import './global.css';
import { Providers } from './providers';
import { WebSiteJsonLd, OrganizationJsonLd } from '@/components/json-ld';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'LocalHive — Find your people nearby',
  description:
    'Meet nearby people through shared interests, join local groups, and create small local events. Free, friendly and privacy-first. For adults 18+.',
  path: '/',
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.png" type="image/png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <meta name="theme-color" content="#0F6B5C" />
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css"
        />
        <WebSiteJsonLd />
        <OrganizationJsonLd />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
