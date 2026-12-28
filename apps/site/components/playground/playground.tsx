'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import { loadable } from '../loadable';
import type { PlaygroundDescriptor } from './descriptors/shared';
import { PlaygroundPanel, type PlaygroundProps } from './playground-panel';

/** The playground of the page a group's descriptors have under its slug. */
function panelOf(
  descriptors: Record<string, PlaygroundDescriptor>,
): ComponentType<PlaygroundProps> {
  return function GroupPlayground(props) {
    const descriptor = descriptors[props.slug];
    // The build renders every page, so a slug listed below in another group fails it.
    if (!descriptor) throw new Error(`No playground for ${props.slug} in its group`);
    return <PlaygroundPanel {...props} descriptor={descriptor} />;
  };
}

/*
 * Every component page is one route, so a descriptor imported here puts the component it draws
 * in every page. Each group of them is a chunk of its own instead, loaded by its own pages:
 * `next/dynamic` renders it into the page's HTML and has the browser fetch it with the page's
 * other scripts. With no `loading`, and so no Suspense boundary, nothing takes its place
 * meanwhile: a loaded page keeps its HTML and hydrates once the chunk is there, and a move from
 * another page waits for it. `loadable` keeps the page when a chunk never comes.
 */
const Actions = dynamic(() =>
  loadable(() =>
    import('./descriptors/actions').then((module) => panelOf(module.ACTIONS_DESCRIPTORS)),
  ),
);
const InputsM3 = dynamic(() =>
  loadable(() =>
    import('./descriptors/inputs-m3').then((module) => panelOf(module.INPUTS_M3_DESCRIPTORS)),
  ),
);
const InputsPro = dynamic(() =>
  loadable(() =>
    import('./descriptors/inputs-pro').then((module) => panelOf(module.INPUTS_PRO_DESCRIPTORS)),
  ),
);
const ContainmentM3 = dynamic(() =>
  loadable(() =>
    import('./descriptors/containment-m3').then((module) =>
      panelOf(module.CONTAINMENT_M3_DESCRIPTORS),
    ),
  ),
);
const ContainmentPro = dynamic(() =>
  loadable(() =>
    import('./descriptors/containment-pro').then((module) =>
      panelOf(module.CONTAINMENT_PRO_DESCRIPTORS),
    ),
  ),
);
const Navigation = dynamic(() =>
  loadable(() =>
    import('./descriptors/navigation').then((module) => panelOf(module.NAVIGATION_DESCRIPTORS)),
  ),
);
const DataNavigation = dynamic(() =>
  loadable(() =>
    import('./descriptors/data-navigation-pro').then((module) =>
      panelOf(module.DATA_NAVIGATION_DESCRIPTORS),
    ),
  ),
);
const DataTables = dynamic(() =>
  loadable(() =>
    import('./descriptors/data-tables-pro').then((module) =>
      panelOf(module.DATA_TABLES_DESCRIPTORS),
    ),
  ),
);
const Calendar = dynamic(() =>
  loadable(() =>
    import('./descriptors/calendar-pro').then((module) => panelOf(module.CALENDAR_DESCRIPTORS)),
  ),
);
const FeedbackPickers = dynamic(() =>
  loadable(() =>
    import('./descriptors/feedback-pickers').then((module) =>
      panelOf(module.FEEDBACK_PICKERS_DESCRIPTORS),
    ),
  ),
);
const ChartsFigures = dynamic(() =>
  loadable(() =>
    import('./descriptors/charts-figures').then((module) =>
      panelOf(module.CHARTS_FIGURES_DESCRIPTORS),
    ),
  ),
);
const ChartsCartesian = dynamic(() =>
  loadable(() =>
    import('./descriptors/charts-cartesian').then((module) =>
      panelOf(module.CHARTS_CARTESIAN_DESCRIPTORS),
    ),
  ),
);
const ChartsParts = dynamic(() =>
  loadable(() =>
    import('./descriptors/charts-parts').then((module) => panelOf(module.CHARTS_PARTS_DESCRIPTORS)),
  ),
);
const MediaPro = dynamic(() =>
  loadable(() =>
    import('./descriptors/media-pro').then((module) => panelOf(module.MEDIA_PRO_DESCRIPTORS)),
  ),
);

/** Each group's playground, with the page slugs it has. `descriptors.test.ts` compares them. */
export const PLAYGROUND_GROUPS: readonly {
  Group: ComponentType<PlaygroundProps>;
  slugs: readonly string[];
}[] = [
  {
    Group: Actions,
    slugs: [
      'button',
      'icon-button',
      'button-group',
      'split-button',
      'fab',
      'fab-menu',
      'reaction-picker',
      'reaction-summary',
    ],
  },
  {
    Group: InputsM3,
    slugs: [
      'text-field',
      'search-field',
      'select',
      'autocomplete',
      'checkbox',
      'radio-group',
      'switch',
      'slider',
      'chips',
    ],
  },
  {
    Group: InputsPro,
    slugs: [
      'media-time-slider',
      'message-field',
      'emoji-picker',
      'rich-message-field',
      'file-trigger',
      'image-crop',
      'media-upload-grid',
      'phone-field',
      'pin-input',
    ],
  },
  {
    Group: ContainmentM3,
    slugs: ['card', 'dialog', 'menu', 'tooltip', 'sheets', 'list', 'carousel', 'badge', 'divider'],
  },
  {
    Group: ContainmentPro,
    slugs: [
      'list-detail-layout',
      'confirm-dialog',
      'media-grid',
      'media-viewer',
      'shaped-icon',
      'comment-row',
      'accordion',
      'collapse',
      'expandable-text',
      'avatar',
      'tag',
    ],
  },
  {
    Group: Navigation,
    slugs: [
      'navigation-rail',
      'navigation-bar',
      'tabs',
      'top-app-bar',
      'search',
      'toolbars',
      'link',
    ],
  },
  {
    Group: DataNavigation,
    slugs: [
      'navigation-rail-group',
      'tree-view',
      'side-panel-rail',
      'copy-field',
      'popover',
      'time-field',
    ],
  },
  { Group: DataTables, slugs: ['data-table', 'data-grid'] },
  { Group: Calendar, slugs: ['calendar'] },
  {
    Group: FeedbackPickers,
    slugs: [
      'progress',
      'loading-indicator',
      'pull-to-refresh',
      'skeleton',
      'alert',
      'empty-state',
      'load-more',
      'snackbar',
      'date-picker',
      'time-picker',
      'picker-dialog',
    ],
  },
  { Group: ChartsFigures, slugs: ['stat-tile', 'meter'] },
  { Group: ChartsCartesian, slugs: ['line-chart', 'bar-chart'] },
  { Group: ChartsParts, slugs: ['segmented-bar', 'ranked-bars', 'chart-frame'] },
  {
    Group: MediaPro,
    slugs: ['duration-tag', 'shelf', 'featured-carousel', 'reorder-list', 'video-player'],
  },
];

/** The live playground of a component page; nothing for a page that has none. */
export function Playground(props: PlaygroundProps) {
  const group = PLAYGROUND_GROUPS.find(({ slugs }) => slugs.includes(props.slug));
  if (!group) return null;
  return (
    // A message about a playground that didn't load lies over it (`loadable`).
    <div className="has-data-load-failure:relative">
      <group.Group {...props} />
    </div>
  );
}
