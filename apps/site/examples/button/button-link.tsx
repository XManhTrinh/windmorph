import { Button } from '@windmorph/react';
import Link from 'next/link';
import { MenuBookIcon } from '../../components/icons';

/**
 * With `render` the button is your framework's own link, with all of its options. With `href` it
 * is a link too: `next/link` with its defaults in Next.js, otherwise an `<a>`.
 */
export function ButtonLink() {
  return (
    <>
      <Button render={<Link href="/getting-started" prefetch={false} />} variant="tonal">
        Get started
      </Button>
      <Button
        href="https://m3.material.io/components/buttons"
        variant="text"
        leadingIcon={<MenuBookIcon />}
      >
        Read the spec
      </Button>
    </>
  );
}
