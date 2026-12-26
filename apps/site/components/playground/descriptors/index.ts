import { FEEDBACK_PICKERS_DESCRIPTORS } from './feedback-pickers';
import { DATA_NAVIGATION_DESCRIPTORS } from './data-navigation-pro';
import { DATA_TABLES_DESCRIPTORS } from './data-tables-pro';
import { CALENDAR_DESCRIPTORS } from './calendar-pro';
import { NAVIGATION_DESCRIPTORS } from './navigation';
import { CONTAINMENT_PRO_DESCRIPTORS } from './containment-pro';
import { CONTAINMENT_M3_DESCRIPTORS } from './containment-m3';
import { INPUTS_PRO_DESCRIPTORS } from './inputs-pro';
import { INPUTS_M3_DESCRIPTORS } from './inputs-m3';
import { ACTIONS_DESCRIPTORS } from './actions';
import { CHARTS_FIGURES_DESCRIPTORS } from './charts-figures';
import { CHARTS_CARTESIAN_DESCRIPTORS } from './charts-cartesian';
import { CHARTS_PARTS_DESCRIPTORS } from './charts-parts';
import { MEDIA_PRO_DESCRIPTORS } from './media-pro';
import type { PlaygroundDescriptor } from './shared';

export type { PlaygroundDescriptor } from './shared';

/**
 * Every playground, by page slug. One file per group of pages, so the groups can be edited
 * side by side and load on their own: the site renders them from `../playground.tsx`, group by
 * group, and only its checks import them all from here.
 */
export const PLAYGROUND_DESCRIPTORS: Record<string, PlaygroundDescriptor> = {
  ...ACTIONS_DESCRIPTORS,
  ...INPUTS_M3_DESCRIPTORS,
  ...INPUTS_PRO_DESCRIPTORS,
  ...CONTAINMENT_M3_DESCRIPTORS,
  ...CONTAINMENT_PRO_DESCRIPTORS,
  ...NAVIGATION_DESCRIPTORS,
  ...DATA_NAVIGATION_DESCRIPTORS,
  ...DATA_TABLES_DESCRIPTORS,
  ...CALENDAR_DESCRIPTORS,
  ...FEEDBACK_PICKERS_DESCRIPTORS,
  ...CHARTS_FIGURES_DESCRIPTORS,
  ...CHARTS_CARTESIAN_DESCRIPTORS,
  ...CHARTS_PARTS_DESCRIPTORS,
  ...MEDIA_PRO_DESCRIPTORS,
};
