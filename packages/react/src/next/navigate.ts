import type { useRouter } from 'next/navigation.js';

type Router = ReturnType<typeof useRouter>;

/** The router's own options for a navigation, whichever the installed Next has, and `replace`. */
export type NavigateOptions = NonNullable<Parameters<Router['push']>[1]> & {
  /** Takes the current page's place in the history instead of adding to it. @default false */
  replace?: boolean;
};

/** Navigates with the router, passing its options on as they are; @internal */
export function navigateWith(router: Router, href: string, options?: NavigateOptions): void {
  if (!options) {
    router.push(href);
    return;
  }
  const { replace = false, ...rest } = options;
  if (replace) router.replace(href, rest);
  else router.push(href, rest);
}
