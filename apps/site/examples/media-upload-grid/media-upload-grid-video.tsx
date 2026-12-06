'use client';

import { MediaUploadGrid, type MediaUploadItem } from '@windmorph/react-pro';
import { useState } from 'react';
import { SAMPLE_PHOTOS } from './sample-photos';

/**
 * Videos beside a photo: a poster the app made, with a play mark and the length; a video
 * whose poster isn't ready yet, still processing on the server; and a tile that opens.
 */
export function MediaUploadGridVideo() {
  const [items, setItems] = useState<MediaUploadItem[]>([
    {
      key: 'lake',
      kind: 'video',
      previewUrl: SAMPLE_PHOTOS[2]!.url,
      alt: 'Lake at dusk',
      duration: 42,
      status: 'done',
    },
    {
      key: 'hills',
      previewUrl: SAMPLE_PHOTOS[0]!.url,
      alt: 'Hills under a blue sky',
      status: 'done',
    },
    {
      key: 'walk',
      kind: 'video',
      previewUrl: '',
      alt: 'A walk through the woods',
      duration: 95,
      status: 'uploading',
      statusText: 'Processing',
    },
  ]);
  const [opened, setOpened] = useState<string | null>(null);
  const openedItem = items.find((item) => item.key === opened);

  return (
    <div className="flex w-full max-w-[480px] flex-col gap-2">
      <MediaUploadGrid
        aria-label="Photos and videos in your post"
        items={items}
        accept={['image/*', 'video/*']}
        maxItems={6}
        onAction={setOpened}
        onRemove={(key) => setItems((current) => current.filter((item) => item.key !== key))}
      />
      <p className="text-body-medium text-on-surface-variant" aria-live="polite">
        {openedItem ? `Opened ${openedItem.alt}` : 'Press a tile to open it.'}
      </p>
    </div>
  );
}
