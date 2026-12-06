'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { BackDemo } from './back-demo';

export function AppBack() {
  const router = useRouter();
  const pathname = usePathname() ?? '/back';
  const panelOpen = useSearchParams()?.get('panel') === 'notes';
  return (
    <BackDemo
      navigate={(href) => router.push(href)}
      replace={(href) => router.replace(href)}
      donePath="/back/done"
      refresh={() => router.refresh()}
      panelOpen={panelOpen}
      setPanelOpen={(open) =>
        open ? router.push(`${pathname}?panel=notes`) : router.replace(pathname)
      }
    />
  );
}
