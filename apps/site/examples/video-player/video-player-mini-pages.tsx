'use client';

import { Button } from '@windmorph/react';
import { VideoPlayer } from '@windmorph/react-pro';
import { useState, type ReactNode } from 'react';

/**
 * The layout round every page. It stays as the pages change, and so do the player in it and what
 * it plays. On the page of the video the player has its place; on any other that place takes no
 * room but keeps its size (`h-0 overflow-hidden`), since a player whose place isn't laid out at
 * all (`hidden`) can't be small. With nothing playing there, it is hidden.
 */
function Layout({
  watching,
  onWatch,
  children,
}: {
  /** Whether the page is the video's: from the router, in an app. */
  watching: boolean;
  /** Goes to the video's page. */
  onWatch: () => void;
  children: ReactNode;
}) {
  const [playing, setPlaying] = useState(false);
  const [small, setSmall] = useState(false);
  const elsewhere = playing || small ? 'h-0 overflow-hidden' : 'hidden';
  return (
    <div className="flex w-full flex-col gap-4">
      <div className={watching ? undefined : elsewhere}>
        <VideoPlayer
          aria-label="A tour of the components"
          source="/media/bento/bento-dark.mp4"
          poster={{ src: '/media/bento/bento-dark.jpg' }}
          width={1152}
          height={720}
          duration={18}
          loop
          mini={watching ? 'scroll' : true}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onMiniChange={(mini, reason) => {
            setSmall(mini);
            // Its place is on the video's page, so its way back goes there.
            if (reason === 'back') onWatch();
          }}
          className="aspect-[1152/720] w-full max-w-xl rounded-corner-large"
        />
      </div>
      {children}
    </div>
  );
}

/**
 * From page to page: press Play, then Read. The video goes on in the small player, and its button
 * back to the page opens the video's page again. Two buttons stand in for an app's links here.
 */
export function VideoPlayerMiniPages() {
  const [page, setPage] = useState<'watch' | 'read'>('watch');
  return (
    <Layout watching={page === 'watch'} onWatch={() => setPage('watch')}>
      <div className="flex gap-2">
        <Button
          variant={page === 'watch' ? 'filled' : 'outlined'}
          onPress={() => setPage('watch')}
          aria-current={page === 'watch' ? 'page' : undefined}
        >
          Watch
        </Button>
        <Button
          variant={page === 'read' ? 'filled' : 'outlined'}
          onPress={() => setPage('read')}
          aria-current={page === 'read' ? 'page' : undefined}
        >
          Read
        </Button>
      </div>
      <p className="text-body-medium text-on-surface-variant">
        {page === 'watch'
          ? 'The page of the video: the player is in its place.'
          : 'Another page. The video goes on in the corner while you read.'}
      </p>
    </Layout>
  );
}
