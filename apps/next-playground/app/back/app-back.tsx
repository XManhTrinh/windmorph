'use client';

import { useRouter } from 'next/navigation';
import { BackDemo } from './back-demo';

export function AppBack() {
  const router = useRouter();
  return (
    <BackDemo
      navigate={(href) => router.push(href)}
      donePath="/back/done"
      refresh={() => router.refresh()}
    />
  );
}
