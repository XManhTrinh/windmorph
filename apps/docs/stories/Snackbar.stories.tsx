import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Menu,
  MenuItem,
  MenuTrigger,
  Snackbar,
  SnackbarHost,
  useSnackbarHostState,
} from '@windmorph/react';
import { useState } from 'react';
import {
  LAYOUT_OVERRIDES,
  LAYOUT_OVERRIDE_NAMES,
  type LayoutOverrideName,
} from './layout-overrides';

const meta = {
  title: 'Components/Snackbar',
  component: Snackbar,
  args: { children: 'Message archived', actionLabel: 'Undo', actionOnNewLine: false },
} satisfies Meta<typeof Snackbar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A snackbar shown directly. */
export const Playground: Story = {};

/** The layouts: message only, with an action, with a dismiss button, and stacked. */
export const Layouts: Story = {
  render: () => (
    <div className="flex w-[480px] flex-col gap-4" data-testid="layouts">
      <Snackbar>Photo saved</Snackbar>
      <Snackbar actionLabel="Undo">Message archived</Snackbar>
      <Snackbar actionLabel="Retry" onClose={() => {}}>
        Couldn’t send message
      </Snackbar>
      <Snackbar onClose={() => {}}>
        Your storage is almost full. Delete files to keep syncing across your devices.
      </Snackbar>
      <Snackbar actionLabel="Open settings" actionOnNewLine onClose={() => {}}>
        Notifications are off for this app
      </Snackbar>
    </div>
  ),
};

/**
 * A snackbar shown at launch, before its host mounts: the host's live region goes in empty and
 * the snackbar follows once screen readers have registered it, so it's announced.
 */
export const AtLaunch: Story = {
  render: function AtLaunchStory() {
    const snackbar = useSnackbarHostState();
    useState(() => void snackbar.showSnackbar('Welcome back, Priya'));
    return (
      <div className="relative h-[200px] max-w-[640px] overflow-hidden rounded-corner-large bg-surface-container">
        <SnackbarHost state={snackbar} data-testid="host" className="absolute inset-x-0 bottom-0" />
      </div>
    );
  },
};

/** `SnackbarHost` with a queue: each button queues a snackbar. */
export const Host: Story = {
  render: function HostStory() {
    const snackbar = useSnackbarHostState();
    const [result, setResult] = useState('none');
    return (
      <div className="relative flex h-[360px] max-w-[640px] flex-col gap-4 overflow-hidden rounded-corner-large bg-surface-container p-4">
        <div className="flex flex-wrap gap-2">
          <Button onPress={() => void snackbar.showSnackbar('Photo saved')}>Short</Button>
          <Button
            onPress={async () =>
              setResult(
                await snackbar.showSnackbar({ message: 'Message archived', actionLabel: 'Undo' }),
              )
            }
          >
            With action
          </Button>
          <Button
            onPress={() =>
              void snackbar.showSnackbar({
                message: 'Draft discarded',
                withDismissAction: true,
                duration: 'long',
              })
            }
          >
            Dismissible
          </Button>
          <Button onPress={() => void snackbar.showSnackbar('Photos uploaded', { replace: true })}>
            Replace
          </Button>
        </div>
        <p className="text-body-medium" data-testid="result">
          Result: {result}
        </p>
        <SnackbarHost state={snackbar} data-testid="host" className="absolute inset-x-0 bottom-0" />
      </div>
    );
  },
};

/**
 * A snackbar shown while a menu or a modal dialog is open: the host is never hidden by the
 * overlay, so the snackbar is announced, F6 reaches its action and pressing it leaves the
 * overlay open. The host sits on the snackbar layer (`z-(--md-sys-z-snackbar)`), above the
 * dialog's scrim.
 */
export const OverOverlays: Story = {
  render: function OverOverlaysStory() {
    const snackbar = useSnackbarHostState();
    const [retries, setRetries] = useState(0);
    const fail = async (message: string) => {
      const result = await snackbar.showSnackbar(
        { message, actionLabel: 'Retry' },
        { replace: true },
      );
      if (result === 'action-performed') setRetries((count) => count + 1);
    };
    return (
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap gap-2">
          <MenuTrigger>
            <Button>View</Button>
            <Menu
              aria-label="View"
              selectionMode="multiple"
              onSelectionChange={() => void fail('Couldn’t save the view')}
            >
              <MenuItem key="sizes">Show sizes</MenuItem>
              <MenuItem key="dates">Show dates</MenuItem>
            </Menu>
          </MenuTrigger>
          <DialogTrigger>
            <Button>Rename</Button>
            <Dialog>
              {({ close }) => (
                <>
                  <DialogTitle>Rename file</DialogTitle>
                  <DialogContent>Report.pdf becomes Report final.pdf.</DialogContent>
                  <DialogActions>
                    <Button variant="text" onPress={close}>
                      Cancel
                    </Button>
                    <Button variant="text" onPress={() => void fail('Couldn’t rename the file')}>
                      Save
                    </Button>
                  </DialogActions>
                </>
              )}
            </Dialog>
          </DialogTrigger>
        </div>
        <p className="text-body-medium" data-testid="retries">
          Retries: {retries}
        </p>
        <SnackbarHost
          state={snackbar}
          data-testid="host"
          className="fixed inset-x-0 bottom-0 z-(--md-sys-z-snackbar)"
        />
      </div>
    );
  },
};

export const LayoutOverride: StoryObj<{
  override: LayoutOverrideName;
  transformedAncestor: boolean;
}> = {
  args: { override: 'none', transformedAncestor: false },
  argTypes: { override: { control: 'select', options: LAYOUT_OVERRIDE_NAMES } },
  render: function LayoutOverrideStory({ override, transformedAncestor }) {
    const [count, setCount] = useState(0);
    return (
      <div className={transformedAncestor ? 'translate-x-2' : undefined} style={{ minHeight: 200 }}>
        <p className="mb-4 text-body-medium" data-testid="count">
          Pressed {count}
        </p>
        <Snackbar
          data-testid="target"
          className={`w-[360px] ${LAYOUT_OVERRIDES[override]}`}
          actionLabel="Undo"
          onAction={() => setCount((c) => c + 1)}
        >
          Archived
        </Snackbar>
      </div>
    );
  },
};
