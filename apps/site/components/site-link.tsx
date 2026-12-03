import type { ComponentProps } from 'react';
import { IntentLink } from './intent-link';

/** A path on this site, without a file's name at its end. */
const OWN_PAGE = /^\/(?!\/)(?!.*\.\w+(?:[?#]|$))/;

/**
 * A link whose address comes from data: one of this site's pages opens through `IntentLink`,
 * without a reload; another site, a file or a place on this page is a plain `<a>`.
 */
export function SiteLink({ href, ...props }: ComponentProps<'a'> & { href: string }) {
  return OWN_PAGE.test(href) ? <IntentLink href={href} {...props} /> : <a href={href} {...props} />;
}
