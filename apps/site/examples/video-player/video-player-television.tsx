'use client';

import { VideoPlayer, type VideoEngine } from '@windmorph/react-pro';
import { useMemo } from 'react';

/** The controls, with `cast` before full screen, in a narrow player and a wide one. */
const FOOT = { foot: { end: [['captions', 'settings', 'cast', 'pip', 'fullScreen']] } };

/**
 * A control for the browser's own picker of televisions: name `cast` in `layout`. It is there only
 * while the browser finds a device that can play the video, so most of the time you see nothing
 * of it. A file goes to the device as it is. A stream needs `castSource`, an address the device
 * fetches by itself, and an engine that adds a `<source>` rather than setting the element's
 * `src`, so that the address has a place beside it.
 */
export function VideoPlayerTelevision() {
  const engine = useMemo<VideoEngine>(
    () => ({
      attach(video) {
        // A streaming library would add its own source here, and leave remote playback allowed.
        const stream = document.createElement('source');
        stream.src = '/media/bento/bento-dark.webm';
        video.append(stream);
        video.load();
        return () => {
          stream.remove();
          video.load();
        };
      },
    }),
    [],
  );
  return (
    <VideoPlayer
      aria-label="A tour of the components"
      source={engine}
      castSource="/media/bento/bento-dark.mp4"
      poster={{ src: '/media/bento/bento-dark.jpg' }}
      width={1152}
      height={720}
      duration={18}
      layout={{ compact: FOOT, wide: FOOT }}
      className="aspect-[1152/720] w-full max-w-xl rounded-corner-large"
    />
  );
}
