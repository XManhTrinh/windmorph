import type { ComponentProps } from 'react';
import { IntentLink } from './intent-link';

/**
 * A link whose address comes from data: one of this site's pages opens through `IntentLink`,
 * without a reload; another site, a file or a place on this page is a plain `<a>`.
 */
export function SiteLink({ href, ...props }: ComponentProps<'a'> & { href: string }) {
  return href.startsWith('/') ? (
    <IntentLink href={href} {...props} />
  ) : (
    <a href={href} {...props} />
  );
}
