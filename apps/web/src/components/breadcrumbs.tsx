import Link from 'next/link';
import { BreadcrumbJsonLd } from '@/components/json-ld';

/** Visible breadcrumbs + BreadcrumbList JSON-LD on every inner page. */
export function Breadcrumbs({ items }: { items: { name: string; path: string }[] }) {
  return (
    <>
      <BreadcrumbJsonLd items={items} />
      <nav aria-label="Breadcrumb" className="mb-4">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-gray-600">
          {items.map((item, i) => {
            const last = i === items.length - 1;
            return (
              <li key={item.path} className="flex items-center gap-1">
                {last ? (
                  <span aria-current="page" className="font-semibold text-[#0F6B5C]">
                    {item.name}
                  </span>
                ) : (
                  <>
                    <Link href={item.path} className="underline hover:text-[#0F6B5C]">
                      {item.name}
                    </Link>
                    <span aria-hidden>/</span>
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
