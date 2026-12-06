import { useRouter } from 'next/router';
import { BackDemo } from '../app/back/back-demo';

/** Back closes dialogs, under the Pages Router. */
export default function PagesBackPage() {
  const router = useRouter();
  return (
    <BackDemo
      navigate={(href) => void router.push(href)}
      donePath="/pages-back-done"
      refresh={() => void router.replace(router.asPath)}
    />
  );
}
