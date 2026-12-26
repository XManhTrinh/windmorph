import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  IconButton,
  Menu,
  MenuItem,
  MenuTrigger,
  RichTooltip,
  RichTooltipTrigger,
  Tooltip,
  TooltipProvider,
  TooltipTrigger,
  TopAppBar,
  type TooltipPlacement,
} from '@windmorph/react';
import { useState } from 'react';
import { ArrowBackIcon, DeleteIcon, EditIcon, MoreVertIcon, SearchIcon, StarIcon } from './icons';
import {
  LAYOUT_OVERRIDES,
  LAYOUT_OVERRIDE_NAMES,
  type LayoutOverrideName,
} from './layout-overrides';

interface Args {
  placement: TooltipPlacement;
  caret: boolean;
}

const meta = {
  title: 'Components/Tooltip',
  args: { placement: 'top', caret: false },
  argTypes: {
    placement: {
      control: 'select',
      options: [
        'top',
        'bottom',
        'left',
        'right',
        'start',
        'end',
        'top-start',
        'top-end',
        'bottom-start',
        'bottom-end',
      ],
    },
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

/** Plain tooltips on icon buttons: hover or focus them. */
export const Plain: Story = {
  render: ({ placement, caret }) => (
    <div className="flex gap-2 p-16" data-testid="plain">
      {[
        { icon: <StarIcon />, label: 'Favourite', tip: 'Add to favourites' },
        { icon: <EditIcon />, label: 'Edit', tip: 'Edit message' },
        { icon: <SearchIcon />, label: 'Search', tip: 'Search messages in all folders' },
      ].map(({ icon, label, tip }) => (
        <TooltipTrigger key={label} placement={placement}>
          <IconButton variant="standard" icon={icon} aria-label={label} />
          <Tooltip caret={caret}>{tip}</Tooltip>
        </TooltipTrigger>
      ))}
    </div>
  ),
};

/** Tooltips on buttons that open a menu and a dialog: put the trigger inside the tooltip. */
export const OnOverlayTriggers: Story = {
  render: ({ placement, caret }) => (
    <div className="flex gap-2 p-16" data-testid="overlay-triggers">
      <TooltipTrigger placement={placement}>
        <MenuTrigger>
          <IconButton variant="standard" icon={<MoreVertIcon />} aria-label="More" />
          <Menu aria-label="More">
            <MenuItem key="edit">Edit</MenuItem>
            <MenuItem key="share">Share</MenuItem>
          </Menu>
        </MenuTrigger>
        <Tooltip caret={caret}>More options</Tooltip>
      </TooltipTrigger>
      <TooltipTrigger placement={placement}>
        <DialogTrigger>
          <IconButton variant="standard" icon={<DeleteIcon />} aria-label="Delete" />
          <Dialog>
            {({ close }) => (
              <>
                <DialogTitle>Delete message?</DialogTitle>
                <DialogContent>It will be removed for everyone.</DialogContent>
                <DialogActions>
                  <Button variant="text" onPress={close}>
                    Cancel
                  </Button>
                  <Button variant="text" onPress={close}>
                    Delete
                  </Button>
                </DialogActions>
              </>
            )}
          </Dialog>
        </DialogTrigger>
        <Tooltip caret={caret}>Delete message</Tooltip>
      </TooltipTrigger>
    </div>
  ),
};

/** A persistent rich tooltip with a subhead and an action; press to open, Escape or outside to close. */
export const Rich: Story = {
  render: ({ placement, caret }) => (
    <div className="flex p-48" data-testid="rich">
      <RichTooltipTrigger persistent placement={placement}>
        <Button variant="tonal">What are grouped tabs?</Button>
        <RichTooltip
          caret={caret}
          title="Grouped tabs"
          action={<Button variant="text">Learn more</Button>}
        >
          Tabs from the same site stay together, so related pages are easy to find.
        </RichTooltip>
      </RichTooltipTrigger>
    </div>
  ),
};

/**
 * Keyboard order: a persistent rich tooltip is next in the Tab order after its trigger
 * (trigger → link → button → the rest of the page), though it's portalled. Opening it leaves
 * focus on the trigger.
 */
export const RichKeyboard: Story = {
  render: () => (
    <div className="flex items-start gap-4 p-48" data-testid="rich-keyboard">
      <Button variant="outlined">Before</Button>
      <RichTooltipTrigger persistent>
        <Button variant="tonal">What are grouped tabs?</Button>
        <RichTooltip
          title="Grouped tabs"
          action={
            <>
              <Button variant="text" href="#grouped-tabs">
                Learn more
              </Button>
              <Button variant="text">Got it</Button>
            </>
          }
        >
          Tabs from the same site stay together, so related pages are easy to find.
        </RichTooltip>
      </RichTooltipTrigger>
      <Button variant="outlined">After</Button>
    </div>
  ),
};

/**
 * The same order in a modal dialog whose last control opens one: Tab goes from the tooltip round
 * to the dialog's first control, never to the page behind.
 */
export const RichInDialog: Story = {
  render: () => (
    <DialogTrigger>
      <Button variant="tonal">Tab settings</Button>
      <Dialog>
        <DialogTitle>Tab settings</DialogTitle>
        <DialogContent>Choose how your tabs are kept.</DialogContent>
        <DialogActions>
          <Button variant="text">Reset</Button>
          <Button variant="text">Save</Button>
          <RichTooltipTrigger persistent>
            <Button variant="text">Help</Button>
            <RichTooltip title="Grouped tabs" action={<Button variant="text">Got it</Button>}>
              Tabs from the same site stay together, so related pages are easy to find.
            </RichTooltip>
          </RichTooltipTrigger>
        </DialogActions>
      </Dialog>
    </DialogTrigger>
  ),
};

/** A transient rich tooltip (the default): hover, focus or long-press; below and to the end. */
export const RichTransient: Story = {
  args: { placement: 'bottom-start' },
  render: ({ placement, caret }) => (
    <div className="flex p-48" data-testid="rich-transient">
      <RichTooltipTrigger placement={placement}>
        <Button variant="tonal">Grouped tabs</Button>
        <RichTooltip caret={caret} title="Grouped tabs">
          Tabs from the same site stay together, so related pages are easy to find.
        </RichTooltip>
      </RichTooltipTrigger>
    </div>
  ),
};

/**
 * Anchors at the window's end edge: the tooltips keep their natural width and move inside
 * the 8px margin instead of being squeezed. Try it at phone width.
 */
export const AtTheEdge: Story = {
  render: () => (
    <div className="flex flex-col items-end gap-24 py-16" data-testid="edge">
      <TooltipTrigger placement="bottom">
        <IconButton variant="standard" icon={<SearchIcon />} aria-label="Search" tooltip={false} />
        <Tooltip>Search messages in all folders</Tooltip>
      </TooltipTrigger>
      <RichTooltipTrigger persistent>
        <Button variant="tonal">Tabs</Button>
        <RichTooltip title="Grouped tabs" action={<Button variant="text">Learn more</Button>}>
          Tabs from the same site stay together, so related pages are easy to find.
        </RichTooltip>
      </RichTooltipTrigger>
    </div>
  ),
};

/** In an app bar, icon buttons' tooltips open below them (M3). */
export const InAppBar: Story = {
  render: () => (
    <div className="w-[412px] pt-64" data-testid="app-bar">
      <TopAppBar
        title="Inbox"
        navigationIcon={<IconButton icon={<ArrowBackIcon />} aria-label="Back" />}
        actions={
          <>
            <IconButton icon={<StarIcon />} aria-label="Favourite" />
            <IconButton icon={<MoreVertIcon />} aria-label="More" />
          </>
        }
      />
    </div>
  ),
};

/**
 * One setting for every tooltip below (`TooltipProvider`): a row of icon buttons, whose own
 * tooltips wait 300ms before showing and go 500ms after the pointer leaves; once one has shown,
 * the next opens at once. "Pinned" sets its own delays, which win. A close delay is at least
 * 100ms, so the pointer can move onto a tooltip.
 */
export const AppWideDelays: StoryObj<{ openDelay: number; closeDelay: number }> = {
  args: { openDelay: 300, closeDelay: 500 },
  render: ({ openDelay, closeDelay }) => (
    <TooltipProvider openDelay={openDelay} closeDelay={closeDelay}>
      <div className="flex gap-2 pt-16" data-testid="row">
        <IconButton icon={<ArrowBackIcon />} aria-label="Back" />
        <IconButton icon={<SearchIcon />} aria-label="Search" />
        <IconButton icon={<EditIcon />} aria-label="Edit" />
        <IconButton icon={<DeleteIcon />} aria-label="Delete" />
        <TooltipTrigger openDelay={0} closeDelay={1500}>
          <IconButton icon={<StarIcon />} aria-label="Pinned" tooltip={false} />
          <Tooltip>Pinned to the top</Tooltip>
        </TooltipTrigger>
      </div>
    </TooltipProvider>
  ),
};
/** Open tooltips for visual regression. */
export const Open: Story = {
  render: () => (
    <div className="flex w-fit items-end gap-24 ps-16 pe-48 pt-40 pb-56" data-testid="open">
      <TooltipTrigger defaultOpen>
        <IconButton variant="standard" icon={<StarIcon />} aria-label="Favourite" />
        <Tooltip>Add to favourites</Tooltip>
      </TooltipTrigger>
      <TooltipTrigger defaultOpen placement="bottom">
        <IconButton variant="standard" icon={<EditIcon />} aria-label="Edit" />
        <Tooltip caret>Edit message</Tooltip>
      </TooltipTrigger>
      <RichTooltipTrigger defaultOpen>
        <Button variant="text">Info</Button>
        <RichTooltip>Synced just now</RichTooltip>
      </RichTooltipTrigger>
    </div>
  ),
};

/**
 * Layout safety (architecture §10): a consumer layout class on the trigger (`part:
 * trigger`) or on the tooltip (`className`, which goes on its outermost element; `part:
 * panel`), for a plain tooltip on an icon button or a persistent rich tooltip on a button,
 * inside an optional transformed ancestor. The trigger keeps its size, corners, state
 * layer, presses and focus ring; the tooltip still shows 4px from it in the window and
 * keeps its size and corners.
 */
export const LayoutOverride: StoryObj<{
  override: LayoutOverrideName;
  transformedAncestor: boolean;
  part: 'trigger' | 'panel';
  variant: 'plain' | 'rich';
}> = {
  args: { override: 'none', transformedAncestor: false, part: 'trigger', variant: 'plain' },
  argTypes: {
    override: { control: 'select', options: LAYOUT_OVERRIDE_NAMES },
    part: { control: 'inline-radio', options: ['trigger', 'panel'] },
    variant: { control: 'inline-radio', options: ['plain', 'rich'] },
  },
  render: function LayoutOverrideStory({ override, transformedAncestor, part, variant }) {
    const [count, setCount] = useState(0);
    const layout = LAYOUT_OVERRIDES[override];
    const trigger = part === 'trigger' ? layout : undefined;
    const panel = part === 'panel' ? layout : undefined;
    return (
      <div className={transformedAncestor ? 'translate-x-2' : undefined} style={{ minHeight: 200 }}>
        <p className="mb-4 text-body-medium" data-testid="count">
          Pressed {count}
        </p>
        {variant === 'plain' ? (
          <TooltipTrigger>
            <IconButton
              data-testid="target"
              variant="filled"
              icon={<EditIcon />}
              aria-label="Edit"
              className={trigger}
              onPress={() => setCount((c) => c + 1)}
            />
            <Tooltip className={panel}>Edit message</Tooltip>
          </TooltipTrigger>
        ) : (
          <RichTooltipTrigger persistent>
            <Button data-testid="target" variant="tonal" className={trigger}>
              What are grouped tabs?
            </Button>
            <RichTooltip
              title="Grouped tabs"
              className={panel}
              action={<Button variant="text">Learn more</Button>}
            >
              Tabs from the same site stay together, so related pages are easy to find.
            </RichTooltip>
          </RichTooltipTrigger>
        )}
      </div>
    );
  },
};
