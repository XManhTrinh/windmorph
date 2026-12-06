import { Suspense } from 'react';
import { AppBack } from './app-back';

/** Back closes dialogs, under the App Router. */
export default function BackPage() {
  // The notes panel follows the address's query, read on the client.
  return (
    <Suspense>
      <AppBack />
    </Suspense>
  );
}
