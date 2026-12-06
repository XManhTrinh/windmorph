import type { Meta, StoryObj } from '@storybook/react-vite';
import { Checkbox, CheckboxIndicator } from '@windmorph/react';
import { useState } from 'react';
import { DensityColumns } from './density-columns';
import {
  LAYOUT_OVERRIDES,
  LAYOUT_OVERRIDE_NAMES,
  type LayoutOverrideName,
} from './layout-overrides';

const meta = {
  title: 'Components/Checkbox',
  component: Checkbox,
  args: { children: 'Label' },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Unchecked, checked and indeterminate, each enabled, invalid and disabled. */
export const States: Story = {
  render: () => (
    <div className="grid grid-cols-3 gap-x-8 gap-y-2" data-testid="states">
      {(['enabled', 'invalid', 'disabled'] as const).map((kind) => (
        <div key={kind} className="flex flex-col">
          <Checkbox invalid={kind === 'invalid'} disabled={kind === 'disabled'}>
            Unchecked
          </Checkbox>
          <Checkbox defaultChecked invalid={kind === 'invalid'} disabled={kind === 'disabled'}>
            Checked
          </Checkbox>
          <Checkbox indeterminate invalid={kind === 'invalid'} disabled={kind === 'disabled'}>
            Indeterminate
          </Checkbox>
        </div>
      ))}
    </div>
  ),
};

/** A parent checkbox that is indeterminate while some children are checked. */
export const SelectAll: Story = {
  render: function SelectAllStory() {
    const items = ['Apples', 'Pears', 'Plums'];
    const [checked, setChecked] = useState<string[]>(['Pears']);
    const all = checked.length === items.length;
    return (
      <div className="flex flex-col">
        <Checkbox
          checked={all}
          indeterminate={checked.length > 0 && !all}
          onCheckedChange={(value) => setChecked(value ? items : [])}
        >
          All fruit
        </Checkbox>
        <div className="flex flex-col ps-6">
          {items.map((item) => (
            <Checkbox
              key={item}
              checked={checked.includes(item)}
              onCheckedChange={(value) =>
                setChecked((list) => (value ? [...list, item] : list.filter((i) => i !== item)))
              }
            >
              {item}
            </Checkbox>
          ))}
        </div>
      </div>
    );
  },
};

/** Layout safety (architecture §10) for the root label. */
export const LayoutOverride: StoryObj<{ override: LayoutOverrideName }> = {
  args: { override: 'none' },
  argTypes: { override: { control: 'select', options: LAYOUT_OVERRIDE_NAMES } },
  render: ({ override }) => (
    <div style={{ minHeight: 200 }}>
      <Checkbox data-testid="target" className={LAYOUT_OVERRIDES[override]}>
        Layout
      </Checkbox>
    </div>
  ),
};

/**
 * Web density, 0 to -3: each step takes 4px off the round state layer (40 → 28px, Material
 * Components Web's checkbox density); the box stays 18px and the touch target 48px.
 */
export const Density: Story = {
  render: () => (
    <DensityColumns>
      {(density) => (
        <>
          <Checkbox density={density} data-testid={`${density}-unchecked`}>
            Email updates
          </Checkbox>
          <Checkbox density={density} defaultChecked data-testid={`${density}-checked`}>
            Text messages
          </Checkbox>
          <Checkbox density={density} indeterminate data-testid={`${density}-indeterminate`}>
            Some channels
          </Checkbox>
          <Checkbox density={density} invalid data-testid={`${density}-invalid`}>
            I accept the terms
          </Checkbox>
          <Checkbox density={density} disabled defaultChecked data-testid={`${density}-disabled`}>
            Push notifications
          </Checkbox>
          <Checkbox
            density={density}
            aria-label="Select row"
            data-testid={`${density}-unlabelled`}
          />
        </>
      )}
    </DensityColumns>
  ),
};

/**
 * `CheckboxIndicator`: the box drawn alone, with no input, for a control that is itself the
 * checkbox. Unchecked, checked and indeterminate, each enabled, invalid and disabled.
 */
export const Indicator: Story = {
  render: () => (
    <div className="grid grid-cols-3 gap-x-8 gap-y-4" data-testid="indicators">
      {(['enabled', 'invalid', 'disabled'] as const).map((kind) => (
        <div key={kind} className="flex flex-col items-start gap-4 p-1">
          {[{}, { checked: true }, { indeterminate: true }].map((state, index) => (
            <CheckboxIndicator
              key={index}
              {...state}
              invalid={kind === 'invalid'}
              disabled={kind === 'disabled'}
            />
          ))}
        </div>
      ))}
    </div>
  ),
};

/** A row that is itself the checkbox: it owns the role, the state, the keys and the focus ring. */
function CheckboxRow({
  label,
  checked,
  onCheckedChange,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div
      role="checkbox"
      aria-checked={checked}
      tabIndex={0}
      onClick={() => onCheckedChange(!checked)}
      onKeyDown={(event) => {
        if (event.key !== ' ') return;
        event.preventDefault();
        onCheckedChange(!checked);
      }}
      className="flex min-h-[56px] cursor-pointer items-center gap-4 rounded-corner-medium px-4 text-body-large text-on-surface outline-hidden select-none hover:bg-on-surface/8 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-secondary"
    >
      <CheckboxIndicator checked={checked} />
      {label}
    </div>
  );
}

/** Rows that are checkboxes, each drawing the box with `CheckboxIndicator`. */
export const IndicatorRows: Story = {
  render: function IndicatorRowsStory() {
    const reports = ['Weekly report', 'Monthly summary', 'Release notes'];
    const [checked, setChecked] = useState<string[]>(['Monthly summary']);
    return (
      <div
        role="group"
        aria-label="Reports"
        className="flex w-[328px] flex-col p-[4px]"
        data-testid="rows"
      >
        {reports.map((report) => (
          <CheckboxRow
            key={report}
            label={report}
            checked={checked.includes(report)}
            onCheckedChange={(value) =>
              setChecked((list) => (value ? [...list, report] : list.filter((r) => r !== report)))
            }
          />
        ))}
      </div>
    );
  },
};

/** Layout safety (architecture §10) for `CheckboxIndicator`'s root. */
export const IndicatorLayoutOverride: StoryObj<{
  override: LayoutOverrideName;
  transformedAncestor: boolean;
}> = {
  args: { override: 'none', transformedAncestor: false },
  argTypes: { override: { control: 'select', options: LAYOUT_OVERRIDE_NAMES } },
  render: ({ override, transformedAncestor }) => (
    <div
      className={transformedAncestor ? 'translate-x-2' : undefined}
      style={{ minHeight: 200, padding: 16 }}
    >
      <CheckboxIndicator checked data-testid="target" className={LAYOUT_OVERRIDES[override]} />
    </div>
  ),
};
