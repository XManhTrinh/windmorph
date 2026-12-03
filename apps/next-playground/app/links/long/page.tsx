import { Card } from '@windmorph/react';
import Link from 'next/link';

/**
 * Links given by a Server Component on a page long enough that React sends their elements as lazy
 * ones (past 3,200 characters of props in a row).
 */
export default function LongPage() {
  return (
    <main className="grid grid-cols-4 gap-4 p-4">
      {Array.from({ length: 24 }, (_, index) => (
        <Card
          key={index}
          render={
            <Link
              href={`/links/slow?from=long-${index}`}
              className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-corner-extra-large border border-outline-variant p-4 text-center text-title-medium"
            />
          }
        >
          {`long-${index}`}
        </Card>
      ))}
    </main>
  );
}
