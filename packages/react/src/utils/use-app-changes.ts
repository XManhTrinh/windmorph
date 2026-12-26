import { useCallback, useState } from 'react';

/** Answers waited for: enough for an app some presses behind, and no more for one that never answers. */
const MAX_GIVEN = 20;

/**
 * Tells the app's own change of a value from its answer to one it was given, which may come at
 * once, late (once a save or a transition is done) or not at all. `value` is the value as text, so
 * the same one in a new object is no change. Call `give` with each one before the app is told.
 *
 * `changes` counts the app's own: what a field or a picker keeps beside its value (a draft, an open
 * start, a number being typed) gives way when it moves. A late answer is one of those given since
 * the last answer; an app that gives back one it never answered can't be told from a late one.
 */
export function useAppChanges(value: string): [changes: number, give: (value: string) => void] {
  const [given, setGiven] = useState<string[]>([]);
  const [before, setChanges] = useState(0);
  let changes = before;
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    // Answers come in order, and one stands for those before it.
    const answer = given.indexOf(value);
    setGiven(answer < 0 ? [] : given.slice(answer + 1));
    // Moved in this very render, with what the change came with.
    if (answer < 0) setChanges((changes += 1));
  }
  const give = useCallback(
    (next: string) => setGiven((earlier) => [...earlier, next].slice(-MAX_GIVEN)),
    [],
  );
  return [changes, give];
}
