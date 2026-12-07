'use client';

import {
  BottomSheet,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@windmorph/react';
import { useState, useSyncExternalStore } from 'react';

const noSubscription = () => () => {};

/**
 * Back closes the dialog on top (docs/plans/close-on-back.md): a draft in a dialog, "Save and
 * go" that closes it and navigates at once, a dialog that asks before closing, and one inside
 * another. `navigate` is the router's push, so both routers run the same demo.
 */
export function BackDemo({
  navigate,
  replace,
  donePath,
  refresh,
  panelOpen,
  setPanelOpen,
}: {
  navigate: (href: string) => void;
  /** The router's replace, as a dialog's action that deletes the record it was opened on. */
  replace: (href: string) => void;
  /** Whether the address asks for the notes panel (`?panel=notes`). */
  panelOpen: boolean;
  /** Opens the panel by adding `?panel=notes` (a push), or closes it by taking it off (a replace). */
  setPanelOpen: (open: boolean) => void;
  donePath: string;
  /** The router's refresh, which rewrites the entry's state while the dialog is open. */
  refresh: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const [askFirst, setAskFirst] = useState(false);
  const [askInside, setAskInside] = useState(false);
  const [nestedOpen, setNestedOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [closedCount, setClosedCount] = useState(0);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [item, setItem] = useState(1);
  // Set once the page has hydrated (and every effect of the first render has run), so a test
  // can wait for it instead of a fixed time.
  const hydrated = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );

  const close = () => {
    setOpen(false);
    setClosedCount((count) => count + 1);
  };
  // The page's own writes to its entry after a close, as a feed moving to its next item does.
  const nextItem = (method: 'pushState' | 'replaceState') => {
    const next = item + 1;
    setItem(next);
    // A null state, as the routers document for an address changed in place.
    history[method](null, '', `?item=${next}`);
  };
  const requestClose = () => {
    if (askFirst && draft !== '') setAsking(true);
    else close();
  };

  // The question, beside the note or inside it (its effects then run before the note's).
  const question = (
    <Dialog open={asking} onOpenChange={(next) => !next && setAsking(false)}>
      <DialogTitle>Discard your note?</DialogTitle>
      <DialogActions>
        <Button variant="text" onPress={() => setAsking(false)}>
          Keep editing
        </Button>
        <Button
          variant="text"
          onPress={() => {
            setAsking(false);
            setDraft('');
            close();
          }}
        >
          Discard
        </Button>
      </DialogActions>
    </Dialog>
  );

  return (
    <main className="flex flex-col items-start gap-4 p-8" data-hydrated={hydrated || undefined}>
      <h1 className="text-headline-medium">Back closes dialogs</h1>
      <p data-testid="closed-count">Closed {closedCount}</p>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={askFirst}
          onChange={(event) => setAskFirst(event.target.checked)}
        />
        Ask before discarding
      </label>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={askInside}
          onChange={(event) => setAskInside(event.target.checked)}
        />
        Ask inside the note
      </label>
      <Button onPress={() => setOpen(true)}>Write a note</Button>
      <Button onPress={() => setCommentsOpen(true)}>Show comments</Button>
      <Button onPress={() => setPanelOpen(true)}>Open the notes panel</Button>
      <Dialog open={panelOpen} onOpenChange={(next) => setPanelOpen(next)} role="dialog">
        <DialogTitle>Notes panel</DialogTitle>
        <DialogContent>The panel follows the address.</DialogContent>
        <DialogActions>
          <Button variant="text" onPress={() => setPanelOpen(false)}>
            Close the panel
          </Button>
        </DialogActions>
      </Dialog>
      <Button variant="text" onPress={() => nextItem('replaceState')}>
        Next item, replacing the entry
      </Button>
      <Button variant="text" onPress={() => nextItem('pushState')}>
        Next item, adding an entry
      </Button>
      <BottomSheet
        aria-label="Comments"
        variant="modal"
        open={commentsOpen}
        onOpenChange={setCommentsOpen}
      >
        <div className="flex flex-col items-start gap-2 px-4 pb-6">
          <p>No comments yet.</p>
          <Button variant="text" onPress={() => setCommentsOpen(false)}>
            Done
          </Button>
        </div>
      </BottomSheet>
      <Dialog
        open={open}
        onOpenChange={(next) => (next ? setOpen(true) : requestClose())}
        role="dialog"
      >
        <DialogTitle>New note</DialogTitle>
        <DialogContent>
          <TextField label="Note" value={draft} onChange={setDraft} />
          <Button variant="text" onPress={() => setNestedOpen(true)}>
            Formatting help
          </Button>
          <Button variant="text" onPress={refresh}>
            Refresh data
          </Button>
          <Button
            variant="text"
            // The router's replace while the dialog stays open, as a draft kept in the address.
            onPress={() => replace(`${location.pathname}?draft=1`)}
          >
            Keep the draft in the address
          </Button>
          <Button
            variant="text"
            // The router's push while the dialog stays open: an entry of the page's own above it.
            onPress={() => navigate(`${location.pathname}?draft=1`)}
          >
            Add the draft to the history
          </Button>
          <Button
            variant="text"
            onPress={() => {
              // The record is gone: the router replaces the address as the dialog closes.
              close();
              replace(donePath);
            }}
          >
            Delete and leave
          </Button>
          <Button
            variant="text"
            // A router's replace that ends as a document load, the dialog still open (Next does
            // this when it can't navigate in the page).
            onPress={() => location.replace(donePath)}
          >
            Leave by a full load
          </Button>
          <Button
            variant="text"
            onPress={() => {
              close();
              // The page writes its entry a moment after the close, while the step off the
              // note's entry may still be under way.
              setTimeout(() => nextItem('replaceState'), 0);
            }}
          >
            Close and move on
          </Button>
          <a href="#note-end">Jump to the end</a>
          <p id="note-end">The end of the note.</p>
          {askInside && question}
        </DialogContent>
        <DialogActions>
          <Button variant="text" onPress={requestClose}>
            Cancel
          </Button>
          <Button
            variant="text"
            onPress={() => {
              close();
              navigate(donePath);
            }}
          >
            Save and go
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog open={nestedOpen} onOpenChange={setNestedOpen} role="dialog">
        <DialogTitle>Formatting help</DialogTitle>
        <DialogContent>Wrap words in asterisks for bold.</DialogContent>
        <DialogActions>
          <Button variant="text" onPress={() => setNestedOpen(false)}>
            Done
          </Button>
        </DialogActions>
      </Dialog>
      {!askInside && question}
    </main>
  );
}
