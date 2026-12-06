import { useRouter } from 'next/router';
import { BackDemo } from '../app/back/back-demo';

/** Back closes dialogs, under the Pages Router. */
export default function PagesBackPage() {
  const router = useRouter();
  return (
    <BackDemo
      navigate={(href) => void router.push(href)}
      replace={(href) => void router.replace(href)}
      donePath="/pages-back-done"
      refresh={() => void router.replace(router.asPath)}
      panelOpen={router.query.panel === 'notes'}
      setPanelOpen={(open) =>
        void (open ? router.push('/pages-back?panel=notes') : router.replace('/pages-back'))
      }
    />
  );
}
