// Line comments: the build keeps doc comments, and every overlay would carry them.

// Each document's one observer, and what to read again when a `dir` in it changes.
const watched = new WeakMap<Document, { observer: MutationObserver; reads: Set<() => void> }>();

// Calls `read` when any `dir` in the page changes: the page's own, or one on a region around the
// element. One observer for every component on the page, which costs nothing until then.
export function watchDir(page: Document, read: () => void): () => void {
  let watch = watched.get(page);
  if (!watch) {
    const reads = new Set<() => void>();
    const observer = new MutationObserver(() => reads.forEach((each) => each()));
    observer.observe(page, { attributes: true, attributeFilter: ['dir'], subtree: true });
    watch = { observer, reads };
    watched.set(page, watch);
  }
  const { observer, reads } = watch;
  reads.add(read);
  return () => {
    reads.delete(read);
    if (reads.size > 0) return;
    observer.disconnect();
    watched.delete(page);
  };
}
