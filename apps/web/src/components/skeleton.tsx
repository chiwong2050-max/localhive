"use client";
/** Skeleton loading state — used while lists load. */
export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <>
      <style jsx global>{`
        @keyframes lh-pulse {
          0%,
          100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }
        .lh-skeleton {
          animation: lh-pulse 1.5s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .lh-skeleton {
            animation: none;
          }
        }
      `}</style>
      <div className="mt-3 grid gap-3 sm:grid-cols-2" aria-busy="true" aria-live="polite">
        {Array.from({ length: lines }, (_, i) => (
          <div key={i} className="rounded-xl border border-[#eee2c8] p-4">
            <div className="lh-skeleton h-5 w-2/3 rounded bg-gray-200" />
            <div className="lh-skeleton mt-2 h-4 w-1/2 rounded bg-gray-100" />
            <div className="lh-skeleton mt-2 h-4 w-1/3 rounded bg-gray-100" />
          </div>
        ))}
      </div>
    </>
  );
}

/** Skeleton for a single card row. */
export function SkeletonRow() {
  return (
    <div className="rounded-xl border border-[#eee2c8] p-4" aria-busy="true">
      <div className="lh-skeleton h-5 w-1/2 rounded bg-gray-200" />
      <div className="lh-skeleton mt-2 h-4 w-2/3 rounded bg-gray-100" />
    </div>
  );
}
