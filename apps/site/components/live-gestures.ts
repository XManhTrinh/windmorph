/**
 * For what is live on a component page: an example, its code, the playground. The page is a
 * swipeable tab panel, which leaves a swipe alone where `touch-action` takes the sideways drags,
 * so sliders, carousels and sheets there keep their gestures and no swipe changes the tab. Put it
 * around a sideways scroller, never on it: the scroller couldn't be swiped either.
 */
export const LIVE_GESTURES = 'touch-pan-y touch-pinch-zoom';
