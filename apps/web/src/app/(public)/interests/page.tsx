import Link from 'next/link';
import { INTERESTS } from '@/lib/constants';
import { pieSlug, pieSideUrl } from '@/lib/pie';
import { getPieManifest } from '@/lib/pie';
import { pageMetadata } from '@/lib/seo';
import { CollectionPageJsonLd } from '@/components/json-ld';
import { BreadcrumbJsonLd } from '@/components/json-ld';

export const revalidate = 300;

export async function generateMetadata() {
  const manifest = await getPieManifest();
  const built = buildPageMetadata(manifest);

  return pageMetadata({
    title: built.title,
    description: built.description,
    path: '/interests',
    ogImage: built.ogImage,
  });
}

export default async function InterestsPage() {
  const manifest = await getPieManifest();

  return (
    <div className="mx-auto max-w-2xl">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'Interests', path: '/interests' },
        ]}
      />
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">What are you interested in?</h1>
      <p className="mt-2 text-gray-700">
        Connect with local groups and events that match your interests. Join free, explore
        suburb-level privacy, and meet adults 18+ who share your passions.
      </p>

      <CollectionPageJsonLd
        name="Interests"
        description="Find groups and events matching your interests on LocalHive"
        path="/interests"
        items={INTERESTS.map((interest) => ({
          name: interest,
          path: `/interests/${pieSlug(interest)}`,
        }))}
      />

      <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {INTERESTS.map((interest) => {
          const slug = pieSlug(`/interests/${interest}`);
          const card = manifest?.[slug];
          return (
            <Link
              key={interest}
              href={`/interests/${encodeURIComponent(interest)}`}
              className="group rounded-xl border border-[#eee2c8] p-6 hover:border-[#F7B32B] transition-colors"
              style={{
                textDecoration: 'none',
                color: 'inherit',
              }}
            >
              <h3 className="font-bold text-[#0F6B5C] group-hover:text-[#F7B32B] transition-colors">
                {interest}
              </h3>
              <p className="mt-2 text-sm text-gray-600">
                {card
                  ? ` ${card.alt || ''}`.trim()
                  : `${INTERESTS.length} groups and events nearby`}
              </p>
              {card && (
                <div
                  style={{
                    margin: '0.5rem 0',
                    width: '100%',
                    height: 200,
                    borderRadius: 14,
                    overflow: 'hidden',
                  }}
                >
                  <img
                    src={pieSideUrl(slug)}
                    width={800}
                    height={500}
                    decoding="async"
                    alt={card.alt || `${interest} - illustrated header image`}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                  />
                </div>
              )}
            </Link>
          );
        })}
      </section>
    </div>
  );
}

/** Collection page metadata for SEO */
function buildPageMetadata(manifest: Awaited<ReturnType<typeof getPieManifest>> | null) {
  const ogImage =
    manifest && typeof manifest === 'object'
      ? Object.keys(manifest).find(
          (k) => k.toLowerCase() === 'walking-and-hiking'
        )
      : undefined;
  const ogImageData =
    ogImage && manifest && typeof manifest[ogImage] === 'object'
      ? {
          url: `/_pie/${ogImage}-og.jpg`,
          width: 1200,
          height: 630,
        }
      : undefined;

  return {
    title: 'Interests | LocalHive',
    description:
      'Find groups and events matching your interests. Free to join, suburb-level privacy, adults 18+.',
    ...(ogImageData && { ogImage: ogImageData }),
  };
}