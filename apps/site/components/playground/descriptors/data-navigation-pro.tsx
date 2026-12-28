'use client';

import { Button, NavigationRail, TimeField } from '@windmorph/react';
import {
  CopyField,
  SidePanelRail,
  SidePanelRailItem,
  NavigationRailGroup,
  NavigationRailGroupItem,
  Popover,
  PopoverTrigger,
  TreeView,
  TreeViewItemContent,
  type TreeViewNode,
} from '@windmorph/react-pro';
import { createElement } from 'react';
import { SettingsIcon } from '../../icons';
import { DENSITY_OPTIONS, type PlaygroundDescriptor, asDensity, loose } from './shared';

const ButtonAny = loose(Button);
const NavigationRailGroupAny = loose(NavigationRailGroup);
const TreeViewAny = loose(TreeView);
const CopyFieldAny = loose(CopyField);
const SidePanelRailAny = loose(SidePanelRail);
const SidePanelRailItemAny = loose(SidePanelRailItem);
const PopoverAny = loose(Popover);
const TimeFieldAny = loose(TimeField);
const NavigationRailAny = loose(NavigationRail);
const NavigationRailGroupItemAny = loose(NavigationRailGroupItem);
const TreeViewItemContentAny = loose(TreeViewItemContent);
const PopoverTriggerAny = loose(PopoverTrigger);

interface Folder extends TreeViewNode {
  name: string;
  children?: Folder[];
}

const FOLDERS: Folder[] = [
  {
    id: 'documents',
    name: 'Documents',
    children: [
      { id: 'reports', name: 'Reports' },
      { id: 'notes', name: 'Notes' },
    ],
  },
  { id: 'photos', name: 'Photos' },
];

/** The other data and navigation pages' playgrounds. */
export const DATA_NAVIGATION_DESCRIPTORS: Record<string, PlaygroundDescriptor> = {
  'navigation-rail-group': {
    component: 'NavigationRailGroup',
    importFrom: '@windmorph/react-pro',
    notRendered: {
      NavigationRailGroupItem: 'The column’s links, composed in the preview.',
    },
    notControlled: {
      href: 'A link for the destination, which the preview leaves to its first item.',
      currentPath:
        'The preview has no routes, so its first link is marked `current`; the snippet shows the prop.',
      expandIcon: 'A replacement icon, shown only in an expanded rail.',
    },
    render: (props) =>
      createElement(
        'div',
        { className: 'relative flex h-[320px] w-full overflow-hidden' },
        createElement(
          NavigationRailAny,
          { 'aria-label': 'Playground sections', className: 'h-full' },
          createElement(
            NavigationRailGroupAny,
            {
              ...props,
              id: 'reports',
              icon: createElement(SettingsIcon),
            },
            createElement(
              NavigationRailGroupItemAny,
              { href: '#demo-sales', current: true },
              'Sales',
            ),
            createElement(NavigationRailGroupItemAny, { href: '#demo-costs' }, 'Costs'),
          ),
        ),
      ),
    defaultProps: { pinned: false, open: false, openDelay: 60, closeDelay: 250 },
    initialState: { label: 'Reports', title: 'Reports' },
    surfacedProps: ['label', 'title', 'pinned', 'open', 'openDelay', 'closeDelay'],
    numberRanges: {
      openDelay: { min: 0, max: 500, step: 10 },
      closeDelay: { min: 0, max: 1000, step: 10 },
    },
    importMembers: ['NavigationRailGroupItem'],
    codeSlots: { id: '"reports"', icon: '<SettingsIcon />', currentPath: '"/reports/sales"' },
    codeChildren:
      '\n  <NavigationRailGroupItem href="/reports/sales">Sales</NavigationRailGroupItem>\n',
  },
  'tree-view': {
    component: 'TreeView',
    importFrom: '@windmorph/react-pro',
    notRendered: { TreeViewItemContent: 'A row’s content, composed in the preview.' },
    notControlled: {
      defaultExpandedKeys: 'Sampled in the preview, so Documents starts open.',
      defaultSelectedKeys: 'A starting set of keys, as `selectedKeys`.',
      expandedKeys: 'A controlled set of keys, made by opening rows in the preview.',
      selectedKeys: 'A controlled set of keys, made by selecting rows in the preview.',
      disabledKeys:
        'A set of keys of your own; the "Selection, with a disabled row" example shows it.',
      expandIcon: 'A replacement icon.',
      empty: 'Content for a tree with no rows.',
    },
    render: ({ density, ...props }) =>
      createElement(TreeViewAny, {
        ...props,
        'aria-label': 'Files',
        className: 'w-full max-w-sm',
        items: FOLDERS,
        textValue: (node: Folder) => node.name,
        defaultExpandedKeys: ['documents'],
        density: asDensity(density),
        children: (node: Folder) => createElement(TreeViewItemContentAny, { title: node.name }),
      }),
    defaultProps: { selectionMode: 'none', density: 0 },
    surfacedProps: ['selectionMode', 'density'],
    enumOptions: DENSITY_OPTIONS,
    controlKinds: { density: 'number' },
    codeSlots: {
      'aria-label': '"Files"',
      items: "[{ id: 'photos', name: 'Photos' }]",
      textValue: '(node) => node.name',
    },
    importMembers: ['TreeViewItemContent'],
    codeChildren: '{(node) => <TreeViewItemContent title={node.name} />}',
  },
  'side-panel-rail': {
    component: 'SidePanelRail',
    importFrom: '@windmorph/react-pro',
    notRendered: {
      SidePanelRailItem: 'The strip’s links and buttons, composed in the preview.',
    },
    notControlled: {
      open: 'The arrow in the preview opens and closes it; the "Controlled by the app" example drives it.',
      defaultOpen: 'Read once, on mount; the arrow in the preview shows both states.',
      toggleIcon: 'A replacement icon.',
      hideBelow: 'The preview always shows the strip, whatever the window’s size.',
      role: 'A landmark choice, left at its default in the preview.',
    },
    render: (props) =>
      createElement(
        'div',
        { className: 'flex h-[320px] w-full overflow-hidden bg-surface-container' },
        createElement('div', {
          className: 'my-4 ms-4 min-w-0 flex-1 rounded-corner-large bg-surface',
        }),
        createElement(
          SidePanelRailAny,
          {
            ...props,
            hideBelow: false,
            style: { '--wm-side-panel-rail-items-padding-top': '16px' },
          },
          createElement(
            SidePanelRailItemAny,
            { href: '#demo-settings', icon: createElement(SettingsIcon) },
            'Settings',
          ),
        ),
      ),
    defaultProps: {},
    initialState: { 'aria-label': 'More links' },
    surfacedProps: ['aria-label'],
    importMembers: ['SidePanelRailItem'],
    codeChildren:
      '<SidePanelRailItem href="/settings" icon={<SettingsIcon />}>Settings</SidePanelRailItem>',
  },
  'copy-field': {
    component: 'CopyField',
    importFrom: '@windmorph/react-pro',
    notControlled: {
      copyValue:
        'For a masked value; the "Copying something other than what shows" example shows it.',
      copyIcon: 'A replacement icon.',
      copiedIcon: 'A replacement icon.',
      errorIcon: 'A replacement icon.',
    },
    render: ({ density, ...props }) =>
      createElement(CopyFieldAny, {
        ...props,
        className: 'w-full max-w-sm',
        value: 'https://example.com/invite/4f2a',
        density: asDensity(density),
      }),
    defaultProps: {
      variant: 'outlined',
      density: 0,
      disabled: false,
      confirmationDuration: 2000,
    },
    initialState: { label: 'Invite link' },
    surfacedProps: [
      'label',
      'supportingText',
      'variant',
      'density',
      'disabled',
      'confirmationDuration',
    ],
    enumOptions: DENSITY_OPTIONS,
    controlKinds: { density: 'number' },
    numberRanges: { confirmationDuration: { min: 500, max: 5000, step: 100 } },
    codeSlots: { value: '"https://example.com/invite/4f2a"' },
  },
  popover: {
    component: 'Popover',
    importFrom: '@windmorph/react-pro',
    notRendered: { PopoverTrigger: 'Wraps the button in the preview.' },
    notControlled: {
      defaultOpen: 'Pressing the preview’s button opens it.',
      open: 'Pressing the preview’s button opens it.',
      closeIcon: 'A replacement icon, shown only in the full-screen form below 600px.',
      autoFocus:
        'Whether its first control takes focus as it opens; the preview’s popover holds only text, so there is nothing to see.',
      modal:
        'For a popover that works beside a field (the emoji picker in a message field); the EmojiPicker page shows it.',
    },
    render: (props) =>
      createElement(
        PopoverTriggerAny,
        null,
        createElement(ButtonAny, { variant: 'tonal' }, 'Account'),
        createElement(
          PopoverAny,
          { ...props, 'aria-label': 'Account' },
          createElement(
            'p',
            { className: 'm-0 text-body-medium text-on-surface' },
            'Signed in as Alex Morgan',
          ),
        ),
      ),
    defaultProps: {
      placement: 'bottom-start',
      offset: 4,
      crossOffset: 0,
      closedBy: 'any',
      fullScreenOnCompact: true,
    },
    initialState: { title: 'Account' },
    surfacedProps: [
      'title',
      'placement',
      'offset',
      'crossOffset',
      'closedBy',
      'fullScreenOnCompact',
    ],
    numberRanges: {
      offset: { min: 0, max: 24, step: 1 },
      crossOffset: { min: -24, max: 24, step: 1 },
    },
    codeImports: ["import { Button } from '@windmorph/react';"],
    importMembers: ['PopoverTrigger'],
    codeSlots: { 'aria-label': '"Account"' },
    codeWrap: {
      before: '<PopoverTrigger>\n  <Button variant="tonal">Account</Button>',
      after: '</PopoverTrigger>',
    },
    codeChildren: '<p>Signed in as Alex Morgan</p>',
  },
  'time-field': {
    component: 'TimeField',
    notControlled: {
      defaultValue: 'A starting time, as `value`.',
      defaultOpen: 'Pressing the preview’s clock opens it.',
      value: 'A time, which typing in the preview changes.',
      min: 'A time; the "Controlled, with limits" example shows it.',
      max: 'A time; the "Controlled, with limits" example shows it.',
      open: 'Pressing the preview’s clock opens it.',
      name: 'For a form.',
      clockIcon: 'A replacement icon.',
    },
    render: ({ density, hourCycle, step, ...props }) =>
      createElement(TimeFieldAny, {
        ...props,
        className: 'w-full max-w-xs',
        hourCycle: hourCycle == null ? undefined : Number(hourCycle),
        step: step == null ? undefined : Number(step),
        density: asDensity(density),
      }),
    defaultProps: {
      variant: 'outlined',
      presentation: 'dialog',
      step: 30,
      invalid: false,
      required: false,
      disabled: false,
      readOnly: false,
      density: 0,
    },
    initialState: { label: 'Start' },
    surfacedProps: [
      'label',
      'supportingText',
      'errorMessage',
      'variant',
      'presentation',
      'step',
      'hourCycle',
      'invalid',
      'required',
      'disabled',
      'readOnly',
      'density',
    ],
    enumOptions: { ...DENSITY_OPTIONS, hourCycle: ['12', '24'], step: ['15', '30', '60'] },
    controlKinds: { density: 'number', hourCycle: 'number', step: 'number' },
  },
};
