'use client';

import { Button } from '@windmorph/react';
import { MediaViewer } from '@windmorph/react-pro';
import { useState } from 'react';
import { SAMPLE_PHOTOS } from './sample-photos';

/**
 * A set with no ends (`loop`): Next on the last photo goes on to the first, and a swipe does the
 * same. `zoomControl="pair"` shows Zoom in and Zoom out, up to four times, and with
 * `captionFallback="none"` a photo without a `caption` has nothing under it, where its `alt`
 * would stand.
 */
export function MediaViewerLoop() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="tonal" onPress={() => setOpen(true)}>
        Open photos
      </Button>
      <MediaViewer
        aria-label="Photos from Sam's post"
        items={SAMPLE_PHOTOS}
        open={open}
        onOpenChange={setOpen}
        loop
        zoomControl="pair"
        captionFallback="none"
      />
    </>
  );
}
