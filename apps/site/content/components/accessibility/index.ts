import { button } from './button';
import { iconButton } from './icon-button';
import { buttonGroup } from './button-group';
import { splitButton } from './split-button';
import { fab } from './fab';
import { fabMenu } from './fab-menu';
import { reactionPicker } from './reaction-picker';
import { reactionSummary } from './reaction-summary';
import { textField } from './text-field';
import { messageField } from './message-field';
import { richMessageField } from './rich-message-field';
import { emojiPicker } from './emoji-picker';
import { select } from './select';
import { autocomplete } from './autocomplete';
import { fileTrigger } from './file-trigger';
import { imageCrop } from './image-crop';
import { mediaUploadGrid } from './media-upload-grid';
import { phoneField } from './phone-field';
import { pinInput } from './pin-input';
import { checkbox } from './checkbox';
import { radioGroup } from './radio-group';
import { switchControl } from './switch';
import { slider } from './slider';
import { chips } from './chips';
import { card } from './card';
import { dialog } from './dialog';
import { menu } from './menu';
import { tooltip } from './tooltip';
import { sheets } from './sheets';
import { list } from './list';
import { listDetailLayout } from './list-detail-layout';
import { carousel } from './carousel';
import { mediaGrid } from './media-grid';
import { mediaTimeSlider } from './media-time-slider';
import { durationTag } from './duration-tag';
import { shelf } from './shelf';
import { featuredCarousel } from './featured-carousel';
import { reorderList } from './reorder-list';
import { videoPlayer } from './video-player';
import { videoPlayerParts } from './video-player-parts';
import { videoPlayerSettings } from './video-player-settings';
import { statTile } from './stat-tile';
import { meter } from './meter';
import { lineChart } from './line-chart';
import { barChart } from './bar-chart';
import { segmentedBar } from './segmented-bar';
import { rankedBars } from './ranked-bars';
import { chartFrame } from './chart-frame';
import { mediaViewer } from './media-viewer';
import { shapedIcon } from './shaped-icon';
import { commentRow } from './comment-row';
import { collapse } from './collapse';
import { accordion } from './accordion';
import { dataTable } from './data-table';
import { dataGrid } from './data-grid';
import { calendar } from './calendar';
import { navigationRailGroup } from './navigation-rail-group';
import { treeView } from './tree-view';
import { copyField } from './copy-field';
import { confirmDialog } from './confirm-dialog';
import { sidePanelRail } from './side-panel-rail';
import { popover } from './popover';
import { timeField } from './time-field';
import { expandableText } from './expandable-text';
import { avatar } from './avatar';
import { badge } from './badge';
import { tag } from './tag';
import { divider } from './divider';
import { skipLink } from './skip-link';
import { codeBlock } from './code-block';
import { propsTable } from './props-table';
import { link } from './link';
import { navigationRail } from './navigation-rail';
import { navigationBar } from './navigation-bar';
import { tabs } from './tabs';
import { topAppBar } from './top-app-bar';
import { search } from './search';
import { searchField } from './search-field';
import { toolbars } from './toolbars';
import { alert } from './alert';
import { snackbar } from './snackbar';
import { progress } from './progress';
import { loadMore } from './load-more';
import { loadingIndicator } from './loading-indicator';
import { pullToRefresh } from './pull-to-refresh';
import { skeleton } from './skeleton';
import { emptyState } from './empty-state';
import { datePicker } from './date-picker';
import { timePicker } from './time-picker';
import { pickerDialog } from './picker-dialog';
import { primitives } from './primitives';
import type { ComponentAccessibility } from './types';

/**
 * Every component page's Accessibility tab, by slug. Each claim is checked against the
 * component's code and tests; `accessibility.test.ts` checks every page has every section.
 */
export const ACCESSIBILITY: Record<string, ComponentAccessibility> = {
  button: button,
  'icon-button': iconButton,
  'button-group': buttonGroup,
  'split-button': splitButton,
  fab: fab,
  'fab-menu': fabMenu,
  'reaction-picker': reactionPicker,
  'reaction-summary': reactionSummary,
  'text-field': textField,
  'message-field': messageField,
  'rich-message-field': richMessageField,
  'emoji-picker': emojiPicker,
  select: select,
  autocomplete: autocomplete,
  'file-trigger': fileTrigger,
  'image-crop': imageCrop,
  'media-upload-grid': mediaUploadGrid,
  'phone-field': phoneField,
  'pin-input': pinInput,
  checkbox: checkbox,
  'radio-group': radioGroup,
  switch: switchControl,
  slider: slider,
  chips: chips,
  card: card,
  dialog: dialog,
  menu: menu,
  tooltip: tooltip,
  sheets: sheets,
  list: list,
  'list-detail-layout': listDetailLayout,
  carousel: carousel,
  'media-grid': mediaGrid,
  'media-viewer': mediaViewer,
  'media-time-slider': mediaTimeSlider,
  'duration-tag': durationTag,
  shelf,
  'featured-carousel': featuredCarousel,
  'reorder-list': reorderList,
  'video-player': videoPlayer,
  'video-player-parts': videoPlayerParts,
  'video-player-settings': videoPlayerSettings,
  'stat-tile': statTile,
  meter: meter,
  'line-chart': lineChart,
  'bar-chart': barChart,
  'segmented-bar': segmentedBar,
  'ranked-bars': rankedBars,
  'chart-frame': chartFrame,
  'shaped-icon': shapedIcon,
  'comment-row': commentRow,
  collapse: collapse,
  accordion: accordion,
  'data-table': dataTable,
  'data-grid': dataGrid,
  calendar: calendar,
  'navigation-rail-group': navigationRailGroup,
  'tree-view': treeView,
  'copy-field': copyField,
  'confirm-dialog': confirmDialog,
  'side-panel-rail': sidePanelRail,
  popover: popover,
  'time-field': timeField,
  'expandable-text': expandableText,
  avatar: avatar,
  badge: badge,
  tag: tag,
  'code-block': codeBlock,
  'props-table': propsTable,
  divider: divider,
  'skip-link': skipLink,
  link: link,
  'navigation-rail': navigationRail,
  'navigation-bar': navigationBar,
  tabs: tabs,
  'top-app-bar': topAppBar,
  search: search,
  'search-field': searchField,
  toolbars: toolbars,
  alert: alert,
  snackbar: snackbar,
  progress: progress,
  'load-more': loadMore,
  'loading-indicator': loadingIndicator,
  'pull-to-refresh': pullToRefresh,
  skeleton: skeleton,
  'empty-state': emptyState,
  'date-picker': datePicker,
  'time-picker': timePicker,
  'picker-dialog': pickerDialog,
  primitives: primitives,
};
