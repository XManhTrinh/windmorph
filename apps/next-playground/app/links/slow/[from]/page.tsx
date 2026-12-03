import { setTimeout } from 'node:timers/promises';
import { connection } from 'next/server';

/** A page whose server takes a second, behind a `loading.tsx`. */
export default async function SlowPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  await connection();
  const { from } = await searchParams;
  await setTimeout(1000);
  return <h1 data-testid="arrived">{from ?? 'Arrived'}</h1>;
}
