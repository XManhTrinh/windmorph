'use client';

import {
  VideoPlayer,
  VideoPlayerSettings,
  type VideoPlayerCaptionsLook as CaptionsLook,
} from '@windmorph/react-pro';
import { useState } from 'react';

/**
 * How the captions look: the `size` of their words and the `ground` behind them. The settings have
 * a row for each while there are captions. The player keeps nothing between visits: store what
 * `onCaptionsLookChange` tells you, and give it back.
 */
export function VideoPlayerCaptionsLook() {
  const [look, setLook] = useState<CaptionsLook>({ size: 'lg', ground: 'solid' });
  return (
    <div className="flex w-full flex-col gap-2">
      <VideoPlayer
        aria-label="A tour of the components"
        source="/media/bento/bento-light.mp4"
        poster={{ src: '/media/bento/bento-light.jpg' }}
        width={1152}
        height={720}
        duration={18}
        captions={[{ lang: 'en', src: '/media/captions/tour-en.vtt' }]}
        defaultCaptionsLang="en"
        captionsLook={look}
        onCaptionsLookChange={setLook}
        settings={<VideoPlayerSettings />}
        className="aspect-[1152/720] w-full max-w-xl rounded-corner-large"
      />
      <p className="text-body-medium text-on-surface-variant">
        Size {look.size}, ground {look.ground}.
      </p>
    </div>
  );
}
