'use client';

import { MediaGrid, MediaViewer, VideoPlayerSettings } from '@windmorph/react-pro';
import { useState } from 'react';
import { SAMPLE_MEDIA, thumbnailOf } from './sample-media';

const TILES = SAMPLE_MEDIA.map((item) => ({
  key: item.key,
  kind: item.kind ?? 'photo',
  duration: item.kind === 'video' ? item.duration : undefined,
  src: thumbnailOf(item),
  alt: item.alt,
}));

/**
 * Photos and videos in one set, opened from a `MediaGrid`. The video the viewer opens on starts
 * by itself (muted where the browser insists, with "Turn sound on"); one reached by a swipe or
 * a key waits on its poster, and one come back to starts where it was left. Only the open item
 * holds a player, and the player's code loads once a video is open or beside it.
 * `playerProps` sets the player for every video, here with its settings, and
 * `videoFit="window"` gives a video the whole window; left out, it stands between the top bar and
 * the caption. In a set with a video the position reads "2 of 4", and a video's slide is named
 * "Video: …".
 */
export function MediaViewerVideos() {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [origin, setOrigin] = useState<Element | undefined>();
  return (
    <div className="w-full max-w-sm">
      <MediaGrid
        aria-label="Sam's post"
        items={TILES}
        columns={2}
        onAction={(position, tile) => {
          setIndex(position);
          setOrigin(tile);
          setOpen(true);
        }}
      />
      <MediaViewer
        aria-label="Photos and videos from Sam's post"
        items={SAMPLE_MEDIA}
        open={open}
        onOpenChange={setOpen}
        index={index}
        onIndexChange={setIndex}
        origin={origin}
        playerProps={{ settings: <VideoPlayerSettings /> }}
        videoFit="window"
      />
    </div>
  );
}
