'use client';

import { Button, Menu, MenuItem, MenuTrigger } from '@windmorph/react';
import { NextRouterProvider } from '@windmorph/react/next';
import Link from 'next/link';
import { createContext, use, type ComponentProps } from 'react';
import { Guarded, slow } from '../links';

const LocaleContext = createContext('en');

/** The app's own address for a page: here its locale goes before the last part. */
const localise = (href: string, locale: string) => href.replace(/([^/]+)$/, `${locale}-$1`);

/** An app's own wrapper around `next/link`, which reads a context from below the provider. */
function LocaleLink({
  href,
  ...props
}: Omit<ComponentProps<typeof Link>, 'href'> & { href: string }) {
  return <Link href={localise(href, use(LocaleContext))} replace {...props} />;
}

/** A button and a menu with one address, in an app with locales. */
export function LocaleLinks() {
  return (
    <NextRouterProvider link={LocaleLink}>
      <LocaleContext value="fr">
        <Guarded>
          <Button href={slow('trips')}>button</Button>
          <MenuTrigger>
            <Button>Menu</Button>
            <Menu aria-label="Pages">
              <MenuItem key="item" href={slow('trips')}>
                item
              </MenuItem>
            </Menu>
          </MenuTrigger>
        </Guarded>
      </LocaleContext>
    </NextRouterProvider>
  );
}
