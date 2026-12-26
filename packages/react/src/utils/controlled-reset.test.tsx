import { act, render } from '@testing-library/react';
import { Time, parseDate } from '@internationalized/date';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  Autocomplete,
  Checkbox,
  DateField,
  Radio,
  RadioGroup,
  RangeSlider,
  Select,
  SelectItem,
  Slider,
  Switch,
  TextField,
  TimeField,
} from '../index';

/*
 * What a controlled field tells the app as its form is reset, as the site's API conventions page
 * says it. The app keeps the value, so what's heard is no reason to change it.
 */
type Heard = (value: unknown) => void;
/** Each field at its first value, then at the one the app holds as the form is reset. */
const FIELDS: Record<
  string,
  { ui: (now: boolean, heard: Heard) => ReactElement; heard: readonly unknown[] }
> = {
  TextField: {
    ui: (now, heard) => (
      <TextField name="field" label="Name" value={now ? 'now' : 'first'} onChange={heard} />
    ),
    heard: ['first'],
  },
  Autocomplete: {
    ui: (now, heard) => (
      <Autocomplete
        name="field"
        label="Dish"
        inputValue={now ? 'now' : 'first'}
        onInputChange={heard}
      >
        <SelectItem key="soup">Soup</SelectItem>
      </Autocomplete>
    ),
    heard: ['first'],
  },
  Checkbox: {
    ui: (now, heard) => (
      <Checkbox name="field" checked={!now} onCheckedChange={heard}>
        News
      </Checkbox>
    ),
    heard: [true],
  },
  Switch: {
    ui: (now, heard) => (
      <Switch name="field" aria-label="News" checked={!now} onCheckedChange={heard} />
    ),
    heard: [true],
  },
  RadioGroup: {
    ui: (now, heard) => (
      <RadioGroup name="field" aria-label="Size" value={now ? 'now' : 'first'} onChange={heard}>
        <Radio value="first">First</Radio>
        <Radio value="now">Now</Radio>
      </RadioGroup>
    ),
    heard: ['first'],
  },
  Select: {
    ui: (now, heard) => (
      <Select name="field" label="Size" value={now ? 'now' : 'first'} onChange={heard}>
        <SelectItem key="first">First</SelectItem>
        <SelectItem key="now">Now</SelectItem>
      </Select>
    ),
    heard: ['first'],
  },
  Slider: {
    ui: (now, heard) => (
      <Slider name="field" aria-label="Volume" min={10} value={now ? 30 : 20} onChange={heard} />
    ),
    heard: [10],
  },
  RangeSlider: {
    ui: (now, heard) => (
      <RangeSlider
        name="field"
        aria-label="Price"
        min={10}
        value={now ? [30, 60] : [20, 40]}
        onChange={heard}
      />
    ),
    heard: [
      [10, 40],
      [10, 100],
    ],
  },
  'Select for several choices': {
    ui: (now, heard) => (
      <Select
        name="field"
        label="Sizes"
        selectionMode="multiple"
        value={now ? ['now'] : ['first']}
        onChange={heard}
      >
        <SelectItem key="first">First</SelectItem>
        <SelectItem key="now">Now</SelectItem>
      </Select>
    ),
    heard: [[]],
  },
  DateField: {
    ui: (now, heard) => (
      <DateField
        name="field"
        label="Date"
        value={parseDate(now ? '2026-01-05' : '2026-01-02')}
        onChange={heard}
      />
    ),
    heard: [],
  },
  TimeField: {
    ui: (now, heard) => (
      <TimeField name="field" label="Time" value={new Time(now ? 10 : 9, 0)} onChange={heard} />
    ),
    heard: [],
  },
};

describe('a controlled field whose form is reset', () => {
  it.each(Object.entries(FIELDS))('%s', async (_, { ui, heard }) => {
    const onChange = vi.fn();
    // Last, so what the app sets there is what stays.
    const form = (now: boolean) => (
      <form onReset={() => onChange('the form’s onReset')}>{ui(now, onChange)}</form>
    );
    const { container, rerender } = render(form(false));
    rerender(form(true));
    onChange.mockClear();
    await act(async () => {
      container.querySelector('form')!.reset();
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    expect(onChange.mock.calls.map(([value]) => value)).toEqual([...heard, 'the form’s onReset']);
  });
});
