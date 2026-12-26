'use client';

import { useLayoutEffect, type RefObject } from 'react';

/**
 * Reads a typed text again after each render while its limits refuse it: once they change to let
 * it (an end typed before its start is put right), the field shows it with no error, so the app
 * has to be given it, as if it were typed now. Not while the person types on, nor when a reset of
 * the form is taking the text away (`resetting`, or `resetRef` set as the field answers it): the
 * app may change the limits in the same go.
 *
 * In a layout effect, as `useInvalidChange`: a tap can change the limits and save in one task.
 */
export function useReadAgain(
  isRefusedByLimits: boolean,
  readAgain: () => void,
  resetting: RefObject<boolean>,
  resetRef: RefObject<boolean>,
) {
  // After every render: `isDateUnavailable` is often a new function each time.
  useLayoutEffect(() => {
    const wasReset = resetRef.current;
    resetRef.current = false;
    if (isRefusedByLimits && !wasReset && !resetting.current) readAgain();
  });
}
