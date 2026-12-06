'use client';

import {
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
  donePath,
  refresh,
}: {
  navigate: (href: string) => void;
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
