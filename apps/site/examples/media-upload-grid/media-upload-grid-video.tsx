'use client';

import {
  MediaUploadGrid,
  MediaViewer,
  type MediaUploadItem,
  type MediaViewerMedia,
} from '@windmorph/react-pro';
import { useState } from 'react';
import { SAMPLE_PHOTOS } from './sample-photos';

/** What each uploaded video plays; a chosen file's would be its object URL. */
const SOURCES: Record<string, string> = { tour: '/media/bento/bento-dark.mp4' };

/** An uploaded tile as the viewer shows it: a video's `previewUrl` is its poster. */
function toViewerItem(item: MediaUploadItem): MediaViewerMedia {
  return item.kind === 'video'
    ? {
        kind: 'video',
        key: item.key,
        source: SOURCES[item.key]!,
        poster: { src: item.previewUrl },
        alt: item.alt,
        width: 1152,
        height: 720,
        duration: item.duration,
      }
    : { key: item.key, src: item.previewUrl, alt: item.alt, width: 400, height: 300 };
}

/**
 * Videos beside a photo: a poster the app made, with a play mark and the length; a video
 * whose poster isn't ready yet, still processing on the server; and tiles that open.
 * `onAction` hands on the pressed tile too, so the viewer grows out of it (`origin`) and
 * plays the video there.
 */
export function MediaUploadGridVideo() {
  const [items, setItems] = useState<MediaUploadItem[]>([
    {
      key: 'tour',
      kind: 'video',
      previewUrl: '/media/bento/bento-dark.jpg',
      alt: 'A tour of the components',
      duration: 18,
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
  const [note, setNote] = useState('Press a tile to open it.');
  const [open, setOpen] = useState(false);
  // Kept apart from `open`, so the viewer still shows this item while it closes.
  const [shown, setShown] = useState<{ index: number; origin?: Element }>({ index: 0 });
  // Only what has finished uploading can be watched.
  const ready = items.filter((item) => item.status === 'done');

  return (
    <div className="flex w-full max-w-[480px] flex-col gap-2">
      <MediaUploadGrid
        aria-label="Photos and videos in your post"
        items={items}
        accept={['image/*', 'video/*']}
        maxItems={6}
        labels={{ add: 'Add photos or videos', dropHere: 'Drop photos or videos to add them' }}
        onAction={(key, tile) => {
          const index = ready.findIndex((item) => item.key === key);
          if (index === -1) setNote('That video is still processing.');
          else {
            setShown({ index, origin: tile });
            setOpen(true);
          }
        }}
        onRemove={(key) => setItems((current) => current.filter((item) => item.key !== key))}
      />
      <p className="text-body-medium text-on-surface-variant" aria-live="polite">
        {note}
      </p>
      <MediaViewer
        aria-label="Your post"
        items={ready.map(toViewerItem)}
        open={open}
        onOpenChange={setOpen}
        index={shown.index}
        // Another item has no tile here to close into, so the viewer closes as a dialog does.
        onIndexChange={(index) => setShown({ index })}
        origin={shown.origin}
      />
    </div>
  );
}
