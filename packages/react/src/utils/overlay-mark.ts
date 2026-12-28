// The mark `useCloseOnBack` keeps in `history.state` (docs/plans/close-on-back.md), on its own so
// `useScrollRestoration` can tell a Back that closes a dialog from a step to another page without
// loading the history code. Internal notes are line comments: the build keeps doc comments, and
// they would count in the size of every component that imports this.

// Where the marks live in `history.state`.
export const STATE_KEY = '__windmorphOverlay';

export interface Mark {
  /** The entry the overlays were opened on, shared by the entries above it. */
  base: string;
  /** The overlays open on this entry, oldest first. */
  open: readonly string[];
  /** Overlays closed by other means than Back, whose entry is still in history. */
  spent?: boolean;
  /**
   * How many of the overlays listed have their entry under one of the page's own (a router's push
   * from inside them), so the steps down to that entry are the rest. All of them on that entry
   * itself; one fewer for each fragment's entry on the way, which is a step too.
   */
  under?: number;
}

// Whether the entry is one of the page's own, every overlay listed open over it.
export function isPageEntry(mark: Mark | null | undefined): boolean {
  return mark?.under !== undefined && mark.under === mark.open.length;
}

export function readMark(state: unknown = history.state): Mark | null {
  if (!state || typeof state !== 'object') return null;
  const mark = (state as Record<string, unknown>)[STATE_KEY];
  if (!mark || typeof mark !== 'object') return null;
  const { base, open, spent, under } = mark as Partial<Mark>;
  return typeof base === 'string' && Array.isArray(open)
    ? { base, open, ...(spent === true && { spent }), ...(typeof under === 'number' && { under }) }
    : null;
}

// The mark of the entry last seen: `close-on-back.ts` notes each entry it sees, and a page loaded
// on an overlay's entry (a reload) notes it now, before a router rewrites the entry's state.
let lastSeen: Mark | null = typeof window === 'undefined' ? null : readMark();
// The address that mark was seen at.
let seenAt = typeof window === 'undefined' ? '' : location.href;

export function lastSeenMark(): Mark | null {
  return lastSeen;
}

export function noteSeenMark(mark: Mark | null) {
  lastSeen = mark;
  seenAt = location.href;
}

// Set while `close-on-back.ts` steps back off a closed overlay's entry, a step of its own.
let ownStep = false;

export function noteOwnStep(on: boolean) {
  ownStep = on;
}

const page = (href: string) => href.split('#')[0];

/**
 * Notes the entry the page is on, if it has moved to another page since the last mark seen
 * without a step through history (a router's push, after a dialog's "Save and go" left its
 * entry spent): a Back from there leaves that entry, not the dialog's. A router that rewrites
 * the state without the mark at the same address (decision 11) keeps the mark seen.
 */
export function refreshSeenMark() {
  if (page(location.href) === page(seenAt)) return;
  lastSeen = readMark();
  seenAt = location.href;
}

/**
 * Whether the step through history under way leaves an overlay's entry (Back closing a dialog,
 * or the extra step past a spent one), rather than going to another page: `useScrollRestoration`
 * passes over such steps. Read in a `navigate` listener (the entry being left is still current)
 * or a capturing `popstate` one (before `close-on-back.ts` notes the new entry). It reads only the
 * entry being left, so a jump of several entries from an overlay's entry to another page
 * (`history.go(-2)`, or the Back button's list) is passed over too: that page keeps the
 * position it has rather than the one kept for it.
 */
export function isOverlayStep(when: 'navigate' | 'popstate'): boolean {
  if (ownStep) return true;
  const from = when === 'navigate' ? readMark() : lastSeen;
  // The page's own entry, a dialog open over it, is a page of its own.
  return !isPageEntry(from) && (from?.open.length ?? 0) > 0;
}
