/** Whether `render` holds something: `cond && <Link />` that failed counts as not given. */
export function hasLinkRender(render: unknown): boolean {
  return render != null && typeof render !== 'boolean';
}

/** Whether a component's props make it a link: an `href`, or a link element in `render`. */
export function isLinkProps(props: { href?: unknown; render?: unknown }): boolean {
  return props.href != null || hasLinkRender(props.render);
}

/** The name the app's element in `render` has, for a component that names its links itself. */
export function ownLabel(link: { own: Readonly<Record<string, unknown>> }): string | undefined {
  return link.own['aria-label'] as string | undefined;
}

/** A link's `rel`: as given on the component or the app's element, else safe for a new tab. */
export function linkRel(
  link: { own: Readonly<Record<string, unknown>> },
  { target, rel }: { target?: string | undefined; rel?: string | undefined },
): string | undefined {
  const opensIn = target ?? (link.own.target as string | undefined);
  return (
    rel ??
    (link.own.rel as string | undefined) ??
    (opensIn === '_blank' ? 'noopener noreferrer' : undefined)
  );
}
