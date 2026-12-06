import type { MediaViewerMedia } from '@windmorph/react-pro';
import { SAMPLE_PHOTOS } from './sample-photos';

/**
 * A post's photos and videos: two of the sample photos, and two videos played by Pro's
 * `VideoPlayer` inside the viewer, one with caption tracks in English and French.
 */
export const SAMPLE_MEDIA: MediaViewerMedia[] = [
  SAMPLE_PHOTOS[0]!,
  {
    kind: 'video',
    key: 'tour-dark',
    source: '/media/bento/bento-dark.mp4',
    poster: { src: '/media/bento/bento-dark.jpg' },
    width: 1152,
    height: 720,
    duration: 18,
    alt: 'A tour of the components, dark theme',
    caption: 'Themes, motion and your own colours, in eighteen seconds.',
    captions: [
      { lang: 'en', src: '/media/captions/tour-en.vtt' },
      { lang: 'fr', src: '/media/captions/tour-fr.vtt' },
    ],
  },
  SAMPLE_PHOTOS[1]!,
  {
    kind: 'video',
    key: 'tour-light',
    source: '/media/bento/bento-light.mp4',
    poster: { src: '/media/bento/bento-light.jpg' },
    width: 1152,
    height: 720,
    duration: 18,
    alt: 'A tour of the components, light theme',
  },
];

/** The picture a thumbnail shows: a photo's `src`, a video's poster. */
export function thumbnailOf(item: MediaViewerMedia) {
  return item.kind === 'video' ? (item.poster?.src ?? '') : item.src;
}
