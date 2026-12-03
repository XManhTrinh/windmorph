import { setTimeout } from 'node:timers/promises';
import { connection } from 'next/server';

/** A page whose server takes a second, behind a `loading.tsx`. */
export default async function SlowPage({ params }: { params: Promise<{ from: string }> }) {
  await connection();
  const { from } = await params;
  await setTimeout(1000);
  return <h1 data-testid="arrived">{from}</h1>;
}
