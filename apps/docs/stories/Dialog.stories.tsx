import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Autocomplete,
  AutocompleteItem,
  Button,
  DateField,
  Dialog,
  DialogActions,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Fab,
  IconButton,
  Menu,
  MenuItem,
  MenuTrigger,
  Radio,
  RadioGroup,
  Select,
  SelectItem,
  Switch,
  TextField,
} from '@windmorph/react';
import { Activity, useEffect, useState } from 'react';
import { AddIcon, DeleteIcon, EditIcon } from './icons';
import {
  LAYOUT_OVERRIDE_NAMES,
  LAYOUT_OVERRIDES,
  type LayoutOverrideName,
} from './layout-overrides';

const meta = {
  title: 'Components/Dialog',
  component: Dialog,
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A basic dialog (an alert dialog on the web) with title, supporting text and two actions. */
export const Basic: Story = {
  render: () => (
    <DialogTrigger>
      <Button variant="tonal">Open dialog</Button>
      <Dialog data-testid="dialog">
        {({ close }) => (
          <>
            <DialogTitle>Discard draft?</DialogTitle>
            <DialogContent>Your changes to this message will be lost.</DialogContent>
            <DialogActions>
              <Button variant="text" onPress={close}>
                Cancel
              </Button>
              <Button variant="text" onPress={close}>
                Discard
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  ),
};

/** With an icon: the title is centred. */
export const WithIcon: Story = {
  render: () => (
    <DialogTrigger defaultOpen>
      <Button variant="tonal">Open dialog</Button>
      <Dialog icon={<DeleteIcon />} data-testid="dialog">
        {({ close }) => (
          <>
            <DialogTitle>Permanently delete?</DialogTitle>
            <DialogContent>
              Deleting the selected messages will also remove them from synced devices.
            </DialogContent>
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
  ),
};

/** Long content scrolls inside the dialog; long actions stack with the confirm action on top. */
export const LongContent: Story = {
  render: () => (
    <DialogTrigger defaultOpen>
      <Button variant="tonal">Open dialog</Button>
      <Dialog data-testid="dialog">
        {({ close }) => (
          <>
            <DialogTitle>Terms of service</DialogTitle>
            <DialogContent data-testid="content">
              {Array.from({ length: 40 }, (_, i) => (
                <p key={i} className="pb-2">
                  Paragraph {i + 1}. Lorem ipsum dolor sit amet, consectetur adipiscing elit.
                </p>
              ))}
            </DialogContent>
            <DialogActions>
              <Button variant="text" onPress={close}>
                Decline and close this window
              </Button>
              <Button variant="text" onPress={close}>
                Accept all the terms above
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  ),
};

/** A plain `role="dialog"`, which pressing outside dismisses. */
export const Plain: Story = {
  render: () => (
    <DialogTrigger>
      <Button variant="tonal">Open dialog</Button>
      <Dialog role="dialog" data-testid="dialog">
        {({ close }) => (
          <>
            <DialogTitle>Keyboard shortcuts</DialogTitle>
            <DialogContent>Press F6 to reach a snackbar's actions.</DialogContent>
            <DialogActions>
              <Button variant="text" onPress={close}>
                Close
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  ),
};

/** Placed at the top of the window, 56px from its edge on wider windows. */
export const PlacementTop: Story = {
  render: () => (
    <DialogTrigger defaultOpen>
      <Button variant="tonal">Open dialog</Button>
      <Dialog placement="top" data-testid="dialog">
        {({ close }) => (
          <>
            <DialogTitle>Discard draft?</DialogTitle>
            <DialogContent>Your changes to this message will be lost.</DialogContent>
            <DialogActions>
              <Button variant="text" onPress={close}>
                Cancel
              </Button>
              <Button variant="text" onPress={close}>
                Discard
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  ),
};

/** An alert dialog is not dismissed by pressing outside. */
export const Alert: Story = {
  render: () => (
    <DialogTrigger>
      <Button>Reset settings</Button>
      <Dialog role="alertdialog" data-testid="dialog">
        {({ close }) => (
          <>
            <DialogTitle>Reset all settings?</DialogTitle>
            <DialogActions>
              <Button variant="text" onPress={close}>
                Cancel
              </Button>
              <Button variant="text" onPress={close}>
                Reset
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  ),
};

/** Full screen on compact windows, a basic dialog on larger ones. */
export const FullScreenCompact: Story = {
  render: () => (
    <DialogTrigger>
      <Button variant="tonal">Edit name</Button>
      <Dialog fullScreen="compact" data-testid="dialog">
        {({ close }) => (
          <>
            <DialogHeader
              action={
                <Button variant="text" onPress={close}>
                  Save
                </Button>
              }
            >
              Edit name
            </DialogHeader>
            <DialogContent data-testid="content">
              <TextField label="Name" defaultValue="Sam Taylor" className="w-full" />
            </DialogContent>
            <DialogActions>
              <Button variant="text" onPress={close}>
                Cancel
              </Button>
              <Button variant="text" onPress={close}>
                Save
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  ),
};

/** Always full screen. */
export const FullScreen: Story = {
  render: () => (
    <DialogTrigger>
      <Button variant="tonal">New event</Button>
      <Dialog fullScreen="always" data-testid="dialog">
        {({ close }) => (
          <>
            <DialogHeader
              action={
                <Button variant="text" onPress={close}>
                  Save
                </Button>
              }
            >
              New event
            </DialogHeader>
            <DialogContent>
              <TextField label="Title" className="w-full" />
            </DialogContent>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  ),
};

/** Full screen without a header action: a divider under the header and a bottom action bar. */
export const FullScreenBottomBar: Story = {
  render: () => (
    <DialogTrigger>
      <Button variant="tonal">Filters</Button>
      <Dialog fullScreen="always" data-testid="dialog">
        {({ close }) => (
          <>
            <DialogHeader divider>Filters</DialogHeader>
            <DialogContent>
              <TextField label="Keyword" className="w-full" />
            </DialogContent>
            <DialogActions>
              <Button variant="text" onPress={close}>
                Clear
              </Button>
              <Button variant="text" onPress={close}>
                Apply
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  ),
};

/** A single action only acknowledges; short text still gets the 280px minimum width. */
export const Acknowledgement: Story = {
  render: () => (
    <DialogTrigger defaultOpen>
      <Button variant="tonal">Open dialog</Button>
      <Dialog data-testid="dialog">
        {({ close }) => (
          <>
            <DialogTitle>Saved</DialogTitle>
            <DialogContent>Done.</DialogContent>
            <DialogActions>
              <Button variant="text" onPress={close}>
                OK
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  ),
};

/** At the bottom of the window: it expands upward, away from the edge. */
export const PlacementBottom: Story = {
  render: () => (
    <DialogTrigger>
      <Button variant="tonal">Open dialog</Button>
      <Dialog placement="bottom" data-testid="dialog">
        {({ close }) => (
          <>
            <DialogTitle>Discard draft?</DialogTitle>
            <DialogContent>Your changes to this message will be lost.</DialogContent>
            <DialogActions>
              <Button variant="text" onPress={close}>
                Cancel
              </Button>
              <Button variant="text" onPress={close}>
                Discard
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  ),
};

/** Against the start edge: it slides and grows along the x axis, away from that edge. */
export const PlacementStart: Story = {
  render: () => (
    <DialogTrigger>
      <Button variant="tonal">Open dialog</Button>
      <Dialog placement="start" data-testid="dialog">
        {({ close }) => (
          <>
            <DialogTitle>Discard draft?</DialogTitle>
            <DialogContent>Your changes to this message will be lost.</DialogContent>
            <DialogActions>
              <Button variant="text" onPress={close}>
                Cancel
              </Button>
              <Button variant="text" onPress={close}>
                Discard
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  ),
};

/** Against the end edge: it slides and grows along the x axis, away from that edge. */
export const PlacementEnd: Story = {
  render: () => (
    <DialogTrigger>
      <Button variant="tonal">Open dialog</Button>
      <Dialog placement="end" data-testid="dialog">
        {({ close }) => (
          <>
            <DialogTitle>Discard draft?</DialogTitle>
            <DialogContent>Your changes to this message will be lost.</DialogContent>
            <DialogActions>
              <Button variant="text" onPress={close}>
                Cancel
              </Button>
              <Button variant="text" onPress={close}>
                Discard
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  ),
};

/**
 * Custom children take part in the motion: every child fades in with the content, and a
 * child marked `data-slot="actions"` fades in last, with the actions.
 */
export const CustomChildren: Story = {
  render: () => (
    <DialogTrigger>
      <Button variant="tonal">Open dialog</Button>
      <Dialog aria-labelledby="custom-title" data-testid="dialog">
        {({ close }) => (
          <>
            <h2 id="custom-title" className="pb-4 text-headline-small text-on-surface">
              Share with Priya?
            </h2>
            <p className="pb-6 text-body-medium text-on-surface-variant">
              She will be able to see and edit this album.
            </p>
            <div data-slot="actions" className="flex justify-end gap-2">
              <Button variant="text" onPress={close}>
                Cancel
              </Button>
              <Button variant="text" onPress={close}>
                Share
              </Button>
            </div>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  ),
};

/** `transition="scale"`: the original pop, a fade with a scale from 90% (and to 95%). */
export const TransitionScale: Story = {
  render: () => (
    <DialogTrigger>
      <Button variant="tonal">Open dialog</Button>
      <Dialog transition="scale" data-testid="dialog">
        {({ close }) => (
          <>
            <DialogTitle>Discard draft?</DialogTitle>
            <DialogContent>Your changes to this message will be lost.</DialogContent>
            <DialogActions>
              <Button variant="text" onPress={close}>
                Cancel
              </Button>
              <Button variant="text" onPress={close}>
                Discard
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  ),
};

/** `instant`: no enter or exit motion. */
export const Instant: Story = {
  render: () => (
    <DialogTrigger>
      <Button variant="tonal">Open dialog</Button>
      <Dialog instant data-testid="dialog">
        {({ close }) => (
          <>
            <DialogTitle>Discard draft?</DialogTitle>
            <DialogContent>Your changes to this message will be lost.</DialogContent>
            <DialogActions>
              <Button variant="text" onPress={close}>
                Cancel
              </Button>
              <Button variant="text" onPress={close}>
                Discard
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  ),
};

/** `onOpened` and `onClosed` report when the enter and exit motion have finished. */
export const MotionCallbacks: Story = {
  render: function MotionCallbacksStory() {
    const [status, setStatus] = useState('Closed');
    return (
      <div className="flex flex-col items-start gap-4">
        <DialogTrigger onOpenChange={(open) => setStatus(open ? 'Opening' : 'Closing')}>
          <Button variant="tonal">Open dialog</Button>
          <Dialog
            data-testid="dialog"
            onOpened={() => setStatus('Opened')}
            onClosed={() => setStatus('Closed')}
          >
            {({ close }) => (
              <>
                <DialogTitle>Discard draft?</DialogTitle>
                <DialogContent>Your changes to this message will be lost.</DialogContent>
                <DialogActions>
                  <Button variant="text" onPress={close}>
                    Cancel
                  </Button>
                  <Button variant="text" onPress={close}>
                    Discard
                  </Button>
                </DialogActions>
              </>
            )}
          </Dialog>
        </DialogTrigger>
        <p className="text-body-medium text-on-surface" data-testid="status" aria-live="polite">
          {status}
        </p>
      </div>
    );
  },
};

/** Custom-positioned with `classNames.positioner`: the top end corner, within the 56px margin. */
export const CustomPosition: Story = {
  render: () => (
    <DialogTrigger>
      <Button variant="tonal">Open dialog</Button>
      <Dialog classNames={{ positioner: 'items-start justify-end' }} data-testid="dialog">
        {({ close }) => (
          <>
            <DialogTitle>Sync across devices?</DialogTitle>
            <DialogContent>
              Your theme and layout will match on every device where you sign in.
            </DialogContent>
            <DialogActions>
              <Button variant="text" onPress={close}>
                Not now
              </Button>
              <Button variant="text" onPress={close}>
                Sync
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  ),
};

/**
 * Layout safety (architecture §10) for `classNames.positioner`: a consumer layout class on
 * the positioner, opened from inside an optional transformed ancestor. The panel keeps its
 * size, corners, motion and focus ring, the scrim covers the window, and pressing outside
 * still dismisses this plain dialog.
 */
export const PositionerOverride: StoryObj<{
  override: LayoutOverrideName;
  transformedAncestor: boolean;
}> = {
  args: { override: 'none', transformedAncestor: false },
  argTypes: { override: { control: 'select', options: LAYOUT_OVERRIDE_NAMES } },
  render: ({ override, transformedAncestor }) => (
    <div className={transformedAncestor ? 'translate-x-2' : undefined}>
      <DialogTrigger>
        <Button variant="tonal">Open dialog</Button>
        <Dialog role="dialog" classNames={{ positioner: LAYOUT_OVERRIDES[override] }}>
          {({ close }) => (
            <>
              <DialogTitle>Sync across devices?</DialogTitle>
              <DialogContent>
                Your theme and layout will match on every device where you sign in.
              </DialogContent>
              <DialogActions>
                <Button variant="text" onPress={close}>
                  Not now
                </Button>
                <Button variant="text" onPress={close}>
                  Sync
                </Button>
              </DialogActions>
            </>
          )}
        </Dialog>
      </DialogTrigger>
    </div>
  ),
};

const RINGTONES = ['Callisto', 'Ganymede', 'Luna', 'Oberon', 'Phobos', 'Titania', 'Umbriel'];

function RingtoneDialog() {
  const [choice, setChoice] = useState('');
  return (
    <DialogTrigger defaultOpen>
      <Button variant="tonal">Ringtone</Button>
      <Dialog data-testid="dialog">
        {({ close }) => (
          <>
            <DialogTitle>Phone ringtone</DialogTitle>
            <DialogContent dividers data-testid="content">
              <RadioGroup aria-label="Ringtone" value={choice} onChange={setChoice}>
                {RINGTONES.map((name) => (
                  <Radio key={name} value={name}>
                    {name}
                  </Radio>
                ))}
              </RadioGroup>
            </DialogContent>
            <DialogActions>
              <Button variant="text" onPress={close}>
                Cancel
              </Button>
              <Button variant="text" disabled={choice === ''} onPress={close}>
                OK
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  );
}

/**
 * The optional dividers around a list, and the confirming action disabled until a choice is
 * made (the dismissive action never is).
 */
export const Dividers: Story = { render: () => <RingtoneDialog /> };

type EdgeTargetsForm =
  | 'basic'
  | 'full screen'
  | 'compact'
  | 'fixed width'
  | 'content p-0'
  | 'content px-4'
  | 'content w-full px-4'
  | 'panel px-4';

/** A row with an icon button at each end of the content, whose touch targets reach past it. */
function EdgeRow({ name }: { name: string }) {
  return (
    <div className="flex items-center justify-between gap-2" data-testid="edge-row">
      <IconButton icon={<EditIcon />} aria-label={`Edit ${name}`} />
      <span className="min-w-0 flex-1 truncate">{name}</span>
      <IconButton icon={<DeleteIcon />} aria-label={`Remove ${name}`} />
    </div>
  );
}

function EdgeTargetsDialog({ form }: { form: EdgeTargetsForm }) {
  return (
    <DialogTrigger>
      <Button variant="tonal">{form}</Button>
      <Dialog
        role="dialog"
        fullScreen={form === 'full screen' ? 'always' : form === 'compact' ? 'compact' : 'never'}
        classNames={form === 'panel px-4' ? { panel: 'px-4' } : undefined}
      >
        {({ close }) => (
          <>
            {form === 'full screen' || form === 'compact' ? (
              <DialogHeader
                action={
                  <Button variant="text" onPress={close}>
                    Save
                  </Button>
                }
              >
                Guests
              </DialogHeader>
            ) : (
              <DialogTitle>Guests</DialogTitle>
            )}
            <DialogContent
              data-testid="content"
              className={
                form === 'fixed width'
                  ? 'w-[320px]'
                  : form.startsWith('content ')
                    ? form.slice('content '.length)
                    : undefined
              }
            >
              <div className="flex flex-col gap-2">
                <EdgeRow name="Alex Morgan" />
                <EdgeRow name="Priya Shah" />
                <div className="flex items-center justify-between" data-testid="edge-row">
                  <Button variant="outlined" size="xs">
                    Previous
                  </Button>
                  <Button variant="outlined" size="xs">
                    Next
                  </Button>
                </div>
              </div>
            </DialogContent>
            {form !== 'full screen' && (
              <DialogActions>
                <Button variant="text" onPress={close}>
                  Done
                </Button>
              </DialogActions>
            )}
          </>
        )}
      </Dialog>
    </DialogTrigger>
  );
}

/**
 * Controls at both edges of the content, whose 48px touch targets reach past it (a 40px icon
 * button by 4px, an extra-small button's height by 8px): they never make the dialog scroll
 * sideways, and their outer edges still take a press. The last four pad the content's or the
 * panel's sides, which keeps the meaning it had before the content took the panel's padding.
 */
export const EdgeTargets: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <EdgeTargetsDialog form="basic" />
      <EdgeTargetsDialog form="full screen" />
      <EdgeTargetsDialog form="compact" />
      <EdgeTargetsDialog form="fixed width" />
      <EdgeTargetsDialog form="content p-0" />
      <EdgeTargetsDialog form="content px-4" />
      <EdgeTargetsDialog form="content w-full px-4" />
      <EdgeTargetsDialog form="panel px-4" />
    </div>
  ),
};

/** A FAB grows into a full-screen dialog (a container transform) on compact windows. */
export const ContainerTransform: Story = {
  render: () => (
    <DialogTrigger>
      <Fab
        icon={<AddIcon />}
        aria-label="New event"
        tooltip={false}
        className="fixed end-[16px] bottom-[16px]"
      />
      <Dialog fullScreen="compact" origin="trigger" data-testid="dialog">
        {({ close }) => (
          <>
            <DialogHeader
              action={
                <Button variant="text" onPress={close}>
                  Save
                </Button>
              }
            >
              New event
            </DialogHeader>
            <DialogContent>
              <TextField label="Title" className="w-full" />
            </DialogContent>
            <DialogActions>
              <Button variant="text" onPress={close}>
                Cancel
              </Button>
              <Button variant="text" onPress={close}>
                Save
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  ),
};

function EventEditor() {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const finish = () => {
    setTitle('');
    setError('');
    setOpen(false);
  };
  const requestClose = (next: boolean) => {
    if (next) setOpen(true);
    else if (title !== '') setConfirming(true);
    else finish();
  };
  const save = () => {
    if (title.trim() === '') setError('Enter a title');
    else finish();
  };
  return (
    <>
      <DialogTrigger open={open} onOpenChange={requestClose}>
        <Button variant="tonal">New event</Button>
        <Dialog fullScreen="always" data-testid="dialog">
          <DialogHeader
            action={
              <Button variant="text" onPress={save}>
                Save
              </Button>
            }
          >
            New event
          </DialogHeader>
          <DialogContent>
            <TextField
              label="Title"
              value={title}
              onChange={(value) => {
                setTitle(value);
                setError('');
              }}
              invalid={error !== ''}
              errorMessage={error}
              className="w-full"
            />
          </DialogContent>
        </Dialog>
      </DialogTrigger>
      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogTitle>Discard event?</DialogTitle>
        <DialogContent>The title you entered will be lost.</DialogContent>
        <DialogActions>
          <Button variant="text" onPress={() => setConfirming(false)}>
            Keep editing
          </Button>
          <Button
            variant="text"
            onPress={() => {
              setConfirming(false);
              finish();
            }}
          >
            Discard
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

/**
 * Closing a full-screen dialog with unsaved changes asks to discard them in a basic dialog;
 * Save reports a missing title inline.
 */
export const DiscardConfirmation: Story = { render: () => <EventEditor /> };

function PostEditor() {
  const [linking, setLinking] = useState(false);
  return (
    <DialogTrigger>
      <Button variant="tonal">New post</Button>
      <Dialog role="dialog" data-testid="dialog">
        {({ close }) => (
          <>
            <DialogTitle>New post</DialogTitle>
            <DialogContent>
              <div className="flex flex-col items-start gap-2">
                <TextField label="Post" className="w-full" />
                <Button variant="text" onPress={() => setLinking(true)}>
                  Add a link
                </Button>
              </div>
              <Dialog role="dialog" open={linking} onOpenChange={setLinking}>
                <DialogTitle>Add a link</DialogTitle>
                <DialogContent>
                  <TextField label="Address" type="url" className="w-full" />
                </DialogContent>
                <DialogActions>
                  <Button variant="text" onPress={() => setLinking(false)}>
                    Cancel
                  </Button>
                  <Button variant="text" onPress={() => setLinking(false)}>
                    Save
                  </Button>
                </DialogActions>
              </Dialog>
            </DialogContent>
            <DialogActions>
              <Button variant="text" onPress={close}>
                Cancel
              </Button>
              <Button variant="text" onPress={close}>
                Post
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  );
}

/**
 * A dialog inside the content of a dialog its trigger opened (a form's own "Add a link"):
 * it keeps its own open state, so it stays closed until asked for and closes alone.
 */
export const DialogInside: Story = { render: () => <PostEditor /> };

/**
 * Layout safety (architecture §10): a consumer layout class on the trigger (`part:
 * trigger`) or on the dialog (`className`, which goes on its outermost element; `part:
 * panel`), inside an optional transformed ancestor. The trigger keeps
 * its size, corners, state layer and focus ring; the dialog still opens in the window,
 * keeps its width and corners, and moves and returns focus.
 */
export const LayoutOverride: StoryObj<{
  override: LayoutOverrideName;
  transformedAncestor: boolean;
  part: 'trigger' | 'panel';
}> = {
  args: { override: 'none', transformedAncestor: false, part: 'trigger' },
  argTypes: {
    override: { control: 'select', options: LAYOUT_OVERRIDE_NAMES },
    part: { control: 'inline-radio', options: ['trigger', 'panel'] },
  },
  render: ({ override, transformedAncestor, part }) => {
    const layout = LAYOUT_OVERRIDES[override];
    return (
      <div className={transformedAncestor ? 'translate-x-2' : undefined} style={{ minHeight: 200 }}>
        <DialogTrigger>
          <Button data-testid="target" className={part === 'trigger' ? layout : undefined}>
            Open dialog
          </Button>
          <Dialog role="dialog" className={part === 'panel' ? layout : undefined}>
            {({ close }) => (
              <>
                <DialogTitle>Sync across devices?</DialogTitle>
                <DialogContent>
                  Your theme and layout will match on every device where you sign in.
                </DialogContent>
                <DialogActions>
                  <Button variant="text" onPress={close}>
                    Not now
                  </Button>
                  <Button variant="text" onPress={close}>
                    Sync
                  </Button>
                </DialogActions>
              </>
            )}
          </Dialog>
        </DialogTrigger>
      </div>
    );
  },
};

const FIRST_FIELDS = {
  'outlined text': <TextField label="Name" variant="outlined" defaultValue="Alex" />,
  'filled text': <TextField label="Name" variant="filled" defaultValue="Alex" />,
  'outlined date': <TextField label="Start date" variant="outlined" type="date" />,
  'outlined time': <TextField label="Start time" variant="outlined" type="time" />,
  'outlined select': (
    <Select label="Team" variant="outlined" defaultValue="design">
      <SelectItem key="design">Design</SelectItem>
    </Select>
  ),
  'outlined autocomplete': (
    <Autocomplete label="City" variant="outlined" defaultInputValue="London">
      <AutocompleteItem key="london">London</AutocompleteItem>
    </Autocomplete>
  ),
  'date field': <DateField label="Due date" />,
};

/** One dialog per field type, each with that field first: its floated label must show whole. */
export const FirstField: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      {Object.entries(FIRST_FIELDS).map(([name, field]) => (
        <DialogTrigger key={name}>
          <Button>{name}</Button>
          <Dialog role="dialog">
            <DialogTitle>Details</DialogTitle>
            <DialogContent data-testid="content">{field}</DialogContent>
            <DialogActions>
              <Button variant="text" slot="close">
                Done
              </Button>
            </DialogActions>
          </Dialog>
        </DialogTrigger>
      ))}
    </div>
  ),
};

function LockSwitch() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Switch checked={open} onCheckedChange={setOpen}>
        App lock
      </Switch>
      <Dialog role="alertdialog" open={open} onOpenChange={setOpen}>
        <DialogTitle>Set a code</DialogTitle>
        <DialogContent>
          <TextField label="Code" variant="outlined" />
        </DialogContent>
        <DialogActions>
          <Button variant="text" onPress={() => setOpen(false)}>
            Cancel
          </Button>
          <Button variant="text" onPress={() => setOpen(false)}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

/**
 * Opened by a switch: Space on its native input is a click with no `detail`, which React
 * Aria treats as a screen reader's, so focus reaches the first field once the dialog is in.
 */
export const OpenedBySwitch: Story = { render: () => <LockSwitch /> };

function BackupSetup() {
  const [step, setStep] = useState(1);
  return (
    <DialogTrigger onOpenChange={() => setStep(1)}>
      <Button variant="tonal">Set up backup</Button>
      <Dialog fullScreen="always" data-testid="dialog">
        {({ close }) => (
          <>
            <DialogHeader divider>Back up photos</DialogHeader>
            <DialogContent>
              {step === 1
                ? 'Photos are copied to your account each night.'
                : 'Backup is on. The first copy starts tonight.'}
            </DialogContent>
            <DialogActions>
              {step === 1 ? (
                <Button key="next" variant="text" onPress={() => setStep(2)}>
                  Next
                </Button>
              ) : (
                <Button key="done" variant="text" onPress={close}>
                  Done
                </Button>
              )}
            </DialogActions>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  );
}

/**
 * Steps in one dialog: Next leaves with the first step, so focus moves to the dialog's first
 * control (the header's close button) without its tooltip, and one Escape closes the dialog.
 */
export const Steps: Story = { render: () => <BackupSetup /> };

function SharedWith() {
  const [people, setPeople] = useState(['Alex', 'Sam', 'Priya']);
  return (
    <DialogTrigger onOpenChange={() => setPeople(['Alex', 'Sam', 'Priya'])}>
      <Button variant="tonal">Shared with</Button>
      <Dialog role="dialog" data-testid="dialog">
        <DialogTitle>Shared with</DialogTitle>
        <DialogContent>
          <ul className="flex flex-col gap-2">
            {people.map((person) => (
              <li key={person} className="flex items-center justify-between gap-4">
                {person}
                <MenuTrigger>
                  <IconButton icon={<EditIcon />} aria-label={`Options for ${person}`} />
                  <Menu
                    aria-label={person}
                    onAction={() => setPeople((all) => all.filter((other) => other !== person))}
                  >
                    <MenuItem key="remove">Remove</MenuItem>
                  </Menu>
                </MenuTrigger>
              </li>
            ))}
          </ul>
        </DialogContent>
        <DialogActions>
          <Button variant="text" slot="close">
            Done
          </Button>
        </DialogActions>
      </Dialog>
    </DialogTrigger>
  );
}

/**
 * A row's menu removes the row and its own trigger: once the menu closes, focus moves to the
 * dialog's first control without its tooltip, never to the page.
 */
export const RowMenus: Story = { render: () => <SharedWith /> };

/** Two pages, the one left kept and hidden, as a router that keeps its pages does. */
function KeptPages() {
  const [page, setPage] = useState<'trip' | 'map'>('trip');
  useEffect(() => {
    if (page !== 'map') return;
    const back = () => setPage('trip');
    window.addEventListener('popstate', back, { once: true });
    return () => window.removeEventListener('popstate', back);
  }, [page]);
  return (
    <>
      <Activity mode={page === 'trip' ? 'visible' : 'hidden'}>
        <DialogTrigger>
          <Button variant="tonal">Edit trip</Button>
          <Dialog data-testid="trip">
            <DialogTitle>Trip</DialogTitle>
            <DialogContent>
              <TextField label="Trip name" />
              <DialogTrigger>
                <Button variant="text">Add a stop</Button>
                <Dialog data-testid="stop">
                  {({ close }) => (
                    <>
                      <DialogTitle>Stop</DialogTitle>
                      <DialogContent>
                        <TextField label="Stop name" />
                      </DialogContent>
                      <DialogActions>
                        <Button
                          variant="text"
                          onPress={() => {
                            history.pushState(null, '');
                            setPage('map');
                          }}
                        >
                          See the map
                        </Button>
                        <Button variant="text" onPress={close}>
                          Done
                        </Button>
                      </DialogActions>
                    </>
                  )}
                </Dialog>
              </DialogTrigger>
            </DialogContent>
          </Dialog>
        </DialogTrigger>
      </Activity>
      {page === 'map' && (
        <Button variant="tonal" onPress={() => history.back()}>
          Back to the trip
        </Button>
      )}
    </>
  );
}

/** A page hidden with two dialogs open, then shown again: the inner one is still on top. */
export const KeptPage: Story = { render: () => <KeptPages /> };
