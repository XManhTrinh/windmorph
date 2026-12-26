import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Button,
  CircularProgressIndicator,
  Tooltip,
  TooltipTrigger,
  type ButtonShape,
  type ButtonSize,
  type ButtonVariant,
} from '@windmorph/react';
import { useState } from 'react';
import { AddIcon, SendIcon, StarIcon, StarOutlineIcon } from './icons';
import {
  LAYOUT_OVERRIDES,
  LAYOUT_OVERRIDE_NAMES,
  type LayoutOverrideName,
} from './layout-overrides';

const VARIANTS: ButtonVariant[] = ['elevated', 'filled', 'tonal', 'outlined', 'text'];
const SIZES: ButtonSize[] = ['xs', 'sm', 'md', 'lg', 'xl'];
const SHAPES: ButtonShape[] = ['round', 'square'];

const meta = {
  title: 'Components/Button',
  component: Button,
  args: { children: 'Button', variant: 'filled', size: 'sm', shape: 'round' },
  argTypes: {
    variant: { control: 'inline-radio', options: VARIANTS },
    size: { control: 'inline-radio', options: SIZES },
    shape: { control: 'inline-radio', options: SHAPES },
    disabled: { control: 'boolean' },
    softDisabled: { control: 'boolean' },
    pending: { control: 'boolean' },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex flex-wrap items-center gap-4">
    <span className="w-24 text-label-medium text-on-surface-variant">{label}</span>
    {children}
  </div>
);

/** Every variant: enabled, with an icon, as an unselected and selected toggle, and disabled. */
export const Variants: Story = {
  render: () => (
    <div className="flex flex-col gap-4" data-testid="variants">
      {VARIANTS.map((variant) => (
        <Row key={variant} label={variant}>
          <Button variant={variant}>Label</Button>
          <Button variant={variant} leadingIcon={<AddIcon />}>
            Create
          </Button>
          {variant !== 'text' && (
            <>
              <Button toggle variant={variant}>
                Toggle
              </Button>
              <Button toggle defaultSelected variant={variant}>
                Selected
              </Button>
            </>
          )}
          <Button variant={variant} disabled>
            Disabled
          </Button>
        </Row>
      ))}
    </div>
  ),
};

/** XS–XL in both shapes, with and without icons. */
export const SizesAndShapes: Story = {
  render: () => (
    <div className="flex flex-col gap-6" data-testid="sizes">
      {SHAPES.map((shape) => (
        <div key={shape} className="flex flex-wrap items-center gap-4">
          {SIZES.map((size) => (
            <Button key={size} size={size} shape={shape} leadingIcon={<SendIcon />}>
              {size.toUpperCase()}
            </Button>
          ))}
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-4">
        {SIZES.map((size) => (
          <Button key={size} size={size} variant="outlined">
            Next
          </Button>
        ))}
      </div>
    </div>
  ),
};

/**
 * Full-width buttons in a narrow column (a phone's sign-in form): a label too long for the
 * button, as with the reader's text at 200%, wraps and the button grows taller; one that fits
 * looks as usual.
 */
export const NarrowColumn: Story = {
  render: () => (
    <div className="flex w-[296px] flex-col gap-4" data-testid="column">
      <Button size="md" variant="outlined" className="w-full" leadingIcon={<SendIcon />}>
        Continue with your work email
      </Button>
      <Button size="md" className="w-full">
        Sign in
      </Button>
      <Button size="lg" variant="tonal" className="w-full" leadingIcon={<SendIcon />}>
        Send the invitation
      </Button>
      <Button size="xl" className="w-full">
        Start the trip
      </Button>
      <Button size="md" variant="outlined" className="w-full" pending>
        Continue with your work email
      </Button>
    </div>
  ),
};
/**
 * Toggle buttons swap shape when selected: round → square, square → round. The star swaps
 * its outlined icon for the filled one (`selectedLeadingIcon`).
 */
export const Toggle: Story = {
  render: function ToggleStory() {
    const [starred, setStarred] = useState(false);
    return (
      <div className="flex flex-wrap items-center gap-4">
        <Button
          toggle
          size="md"
          selected={starred}
          onSelectedChange={setStarred}
          leadingIcon={<StarOutlineIcon />}
          selectedLeadingIcon={<StarIcon />}
        >
          {starred ? 'Starred' : 'Star'}
        </Button>
        <Button toggle size="md" shape="square" variant="tonal">
          Square toggle
        </Button>
        <Button toggle size="md" variant="outlined">
          Outlined toggle
        </Button>
      </div>
    );
  },
};

/** Disabled outlined buttons: a plain one, an unselected toggle and a selected toggle. */
export const DisabledOutlined: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-4" data-testid="disabled-outlined">
      <Button variant="outlined" disabled>
        Plain
      </Button>
      <Button toggle variant="outlined" disabled>
        Unselected
      </Button>
      <Button toggle defaultSelected variant="outlined" disabled>
        Selected
      </Button>
    </div>
  ),
};

/**
 * `pending` on every variant and size, with a short and a long label: the indicator replaces
 * the content after 200ms and the button keeps its size. Turn `pending` off to compare. The last
 * row: disabled and pending, a pending link, and a replaced indicator.
 */
export const Pending: StoryObj<{ pending: boolean }> = {
  args: { pending: true },
  render: ({ pending }) => (
    <div className="flex flex-col gap-4" data-testid="pending">
      {VARIANTS.map((variant) => (
        <div key={variant} className="flex flex-wrap items-center gap-4">
          {SIZES.map((size) => (
            <Button
              key={size}
              variant={variant}
              size={size}
              pending={pending}
              leadingIcon={size === 'md' ? <SendIcon /> : undefined}
              data-testid={`pending-${variant}-${size}`}
            >
              Save
            </Button>
          ))}
          <Button variant={variant} pending={pending} data-testid={`pending-${variant}-long`}>
            Check for updates
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-4">
        <Button pending={pending} disabled data-testid="pending-disabled">
          Disabled
        </Button>
        <Button pending={pending} href="#report" variant="text" data-testid="pending-link">
          Report
        </Button>
        <Button
          pending={pending}
          variant="tonal"
          pendingIndicator={<CircularProgressIndicator size={24} aria-label="Exporting" />}
          data-testid="pending-custom"
        >
          Export
        </Button>
      </div>
    </div>
  ),
};

/**
 * Press Save (or focus it and press Enter): it stays pending for `duration` ms, keeping focus,
 * then says it's saved. Under 200ms nothing visible changes. Every press that gets through saves.
 */
export const PendingAction: StoryObj<{ duration: number }> = {
  args: { duration: 1500 },
  argTypes: { duration: { control: 'number' } },
  render: function PendingActionStory({ duration }) {
    const [pending, setPending] = useState(false);
    const [saves, setSaves] = useState(0);
    const save = () => {
      setPending(true);
      setTimeout(() => {
        setPending(false);
        setSaves((count) => count + 1);
      }, Number(duration));
    };
    return (
      <div className="flex flex-col items-start gap-4">
        <Button size="md" pending={pending} onPress={save} data-testid="save">
          Save
        </Button>
        <p className="text-body-medium" data-testid="saves">
          Saved {saves}
        </p>
      </div>
    );
  },
};

/**
 * `softDisabled` beside `disabled`: the same look, but still reached with Tab, with its focus ring
 * and the tooltip that says why. The last row holds a toggle, a link and a form's submit button.
 */
export const SoftDisabled: Story = {
  render: () => (
    <div className="flex flex-col gap-4" data-testid="soft-disabled">
      {VARIANTS.map((variant) => (
        <div key={variant} className="flex flex-wrap items-center gap-4">
          <TooltipTrigger>
            <Button
              variant={variant}
              softDisabled
              leadingIcon={<SendIcon />}
              data-testid={`soft-${variant}`}
            >
              Send
            </Button>
            <Tooltip>Add a recipient first</Tooltip>
          </TooltipTrigger>
          <Button
            variant={variant}
            disabled
            leadingIcon={<SendIcon />}
            data-testid={`disabled-${variant}`}
          >
            Send
          </Button>
        </div>
      ))}
      <form
        className="flex flex-wrap items-center gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          event.currentTarget.dataset.submitted = 'true';
        }}
        data-testid="soft-form"
      >
        <input aria-label="Name" className="rounded-corner-small border border-outline p-2" />
        <Button type="submit" softDisabled data-testid="soft-submit">
          Save
        </Button>
        <Button toggle defaultSelected softDisabled variant="tonal" data-testid="soft-toggle">
          Starred
        </Button>
        <Button toggle defaultSelected disabled variant="tonal" data-testid="disabled-toggle">
          Starred
        </Button>
        <Button href="#report" softDisabled variant="outlined" data-testid="soft-link">
          Report
        </Button>
      </form>
    </div>
  ),
};

export const Link: Story = {
  args: { href: 'https://m3.material.io/components/buttons', variant: 'text', children: 'Spec' },
};

/**
 * Layout safety (architecture §10): the same button with a consumer layout class, inside
 * an optional transformed ancestor. It must look and behave the same in every case.
 */
export const LayoutOverride: StoryObj<{
  override: LayoutOverrideName;
  transformedAncestor: boolean;
  pending: boolean;
}> = {
  args: { override: 'none', transformedAncestor: false, pending: false },
  argTypes: { override: { control: 'select', options: LAYOUT_OVERRIDE_NAMES } },
  render: function LayoutOverrideStory({ override, transformedAncestor, pending }) {
    const [count, setCount] = useState(0);
    return (
      <div
        className={transformedAncestor ? 'translate-x-2' : undefined}
        data-testid="ancestor"
        style={{ minHeight: 200 }}
      >
        <p className="mb-4 text-body-medium" data-testid="count">
          Pressed {count}
        </p>
        <Button
          data-testid="target"
          className={LAYOUT_OVERRIDES[override]}
          leadingIcon={<AddIcon />}
          // Left out when off, so the default matrix renders the plain button.
          pending={pending || undefined}
          onPress={() => setCount((c) => c + 1)}
        >
          Layout
        </Button>
      </div>
    );
  },
};
