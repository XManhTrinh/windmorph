import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  startTransition,
  StrictMode,
  useActionState,
  useReducer,
  useState,
  type ReactNode,
} from 'react';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { pressInPage } from '../../test/press-in-page';
import { Autocomplete, type AutocompleteProps } from '../components/autocomplete/Autocomplete';
import { Checkbox } from '../components/checkbox/Checkbox';
import { List, ListItem } from '../components/list/List';
import { Radio, RadioGroup } from '../components/radio/RadioGroup';
import { AutocompleteItem, SelectItem } from '../components/select/option-list';
import { Select, type SelectProps } from '../components/select/Select';
import type { SelectionMode } from 'react-stately/useSelectState';
import { RangeSlider, Slider } from '../components/slider/Slider';
import { Switch } from '../components/switch/Switch';
import { TextField } from '../components/text-field/TextField';

interface FieldProps {
  value: string;
  onChange: (value: unknown) => void;
  /** Gives the field its value, not a default. */
  isControlled?: boolean;
}
const given = <T,>(value: T, { isControlled }: FieldProps) =>
  isControlled ? { value } : { defaultValue: value };
const givenChecked = ({ value, isControlled }: FieldProps) =>
  isControlled ? { checked: value === 'on' } : { defaultChecked: value === 'on' };

/*
 * Every field that puts a value in a form, beside React's own input in the same form, changed the
 * same way: after a reset the field shows and sends what that does. React resets a `<form action>`
 * once its action is done, in the commit that brings the `defaultValue` the action gave.
 */
interface Kind {
  /** What the field starts with, and two other values; a list's are joined with commas. */
  values: [first: string, second: string, third: string];
  Field: (props: FieldProps) => ReactNode;
  Native: (props: { value: string }) => ReactNode;
  /** Changes the field, as a person does, with a `pause` between the edits it takes. */
  edit: (value: string, pause?: () => Promise<unknown>) => Promise<void>;
  editNative: (value: string) => Promise<void>;
  /** What the field draws. */
  shown: () => string;
  /** `false` when the form isn't sent what the field draws. */
  isSent?: boolean;
}

const find = <E extends Element = HTMLInputElement>(selector: string) =>
  document.querySelector<E>(selector) as E;
const typeInto = async (selector: string, text: string) => {
  await userEvent.clear(find(selector));
  await userEvent.type(find(selector), text);
};

const text = (multiline: boolean): Kind => ({
  values: ['Old', 'New', 'Newer'],
  Field: (props) => (
    <TextField
      label="Field"
      name="field"
      multiline={multiline}
      {...given(props.value, props)}
      onChange={props.onChange}
      inputRef={() => {}}
    />
  ),
  Native: ({ value }) =>
    multiline ? (
      <textarea name="native" defaultValue={value} />
    ) : (
      <input name="native" defaultValue={value} />
    ),
  edit: (value) => typeInto('[name="field"]', value),
  editNative: (value) => typeInto('[name="native"]', value),
  shown: () => find('[name="field"]').value,
});

/** A checkbox or switch: on, or nothing. `isOnFirst` starts it on, to be turned off. */
const toggle = (Field: Kind['Field'], isOnFirst = false): Kind => {
  const isOn = (name: string) => find(`[name="${name}"]`).checked;
  const turn = async (name: string, value: string) => {
    if (isOn(name) !== (value === 'on')) await userEvent.click(find(`[name="${name}"]`));
  };
  return {
    values: isOnFirst ? ['on', '', 'on'] : ['', 'on', ''],
    Field,
    Native: ({ value }) => <input type="checkbox" name="native" defaultChecked={value === 'on'} />,
    edit: (value) => turn('field', value),
    editNative: (value) => turn('native', value),
    shown: () => (find('[name="field"]').closest('label')?.matches('[data-checked]') ? 'on' : ''),
  };
};
const checkbox: Kind['Field'] = (props) => (
  <Checkbox
    name="field"
    {...givenChecked(props)}
    onCheckedChange={props.onChange}
    inputRef={() => {}}
  >
    Field
  </Checkbox>
);
const listItem =
  (control: 'checkbox' | 'switch'): Kind['Field'] =>
  (props) => (
    <List aria-label="Settings">
      <ListItem
        key="field"
        control={control}
        name="field"
        {...givenChecked(props)}
        onCheckedChange={props.onChange}
      >
        Field
      </ListItem>
    </List>
  );

const COLOURS = ['Red', 'Green', 'Blue'];
const radios = (Field: Kind['Field']): Kind => ({
  values: ['Red', 'Green', 'Blue'],
  Field,
  Native: ({ value }) =>
    COLOURS.map((colour) => (
      <input
        key={colour}
        type="radio"
        name="native"
        value={colour}
        defaultChecked={colour === value}
      />
    )),
  edit: (value) => userEvent.click(find(`[name="field"][value="${value}"]`)),
  editNative: (value) => userEvent.click(find(`[name="native"][value="${value}"]`)),
  shown: () => find('label[data-checked] [name="field"]')?.value ?? '',
});

/** A Select or Autocomplete beside a text input: React's own select never takes a new default. */
const NativeText: Kind['Native'] = ({ value }) => <input name="native" defaultValue={value} />;
const editNativeText: Kind['editNative'] = (value) => typeInto('[name="native"]', value);
const listOf = (value: string) => value.split(',').filter(Boolean);
const select = (props: Partial<SelectProps<object, SelectionMode>>): Kind => {
  const isMultiple = props.selectionMode === 'multiple';
  const shown = () =>
    COLOURS.filter((colour) => find('button[aria-haspopup]').textContent?.includes(colour));
  return {
    values: isMultiple ? ['Red', 'Red,Green', 'Green,Blue'] : ['Red', 'Green', 'Blue'],
    Field: (field) => (
      <Select<object, SelectionMode>
        label="Field"
        name="field"
        {...given(isMultiple ? listOf(field.value) : field.value, field)}
        onChange={field.onChange}
        {...props}
      >
        {COLOURS.map((option) => (
          <SelectItem key={option}>{option}</SelectItem>
        ))}
      </Select>
    ),
    Native: NativeText,
    edit: async (value) => {
      const wanted = listOf(value);
      const had = shown();
      await userEvent.click(find('button[aria-haspopup]'));
      const pressed = isMultiple
        ? [
            ...had.filter((option) => !wanted.includes(option)),
            ...wanted.filter((option) => !had.includes(option)),
          ]
        : wanted;
      for (const name of pressed) await userEvent.click(screen.getByRole('option', { name }));
      if (isMultiple) await userEvent.keyboard('{Escape}');
    },
    editNative: editNativeText,
    shown: () => shown().join(),
  };
};

const autocomplete = (
  props: Partial<AutocompleteProps<object, SelectionMode>>,
  values: Kind['values'] = ['Red', 'Green', 'Blue'],
): Kind => {
  const isMultiple = props.selectionMode === 'multiple';
  const input = '[role="combobox"]';
  const chips = () =>
    COLOURS.filter((colour) => find('form > :first-child').textContent?.includes(colour));
  return {
    values: isMultiple ? ['Red', 'Red,Green', 'Green,Blue'] : values,
    // With several choices its name sends the text in the input, never the choices.
    isSent: !isMultiple,
    Field: (field) => (
      <Autocomplete<object, SelectionMode>
        label="Field"
        name="field"
        {...(props.allowCustomValue
          ? {
              ...(field.isControlled
                ? { inputValue: field.value }
                : { defaultInputValue: field.value }),
              onInputChange: field.onChange,
            }
          : {
              ...given(isMultiple ? listOf(field.value) : field.value, field),
              onChange: field.onChange,
            })}
        {...props}
      >
        {COLOURS.map((colour) => (
          <AutocompleteItem key={colour}>{colour}</AutocompleteItem>
        ))}
      </Autocomplete>
    ),
    Native: NativeText,
    edit: async (value, pause) => {
      if (!isMultiple) {
        await typeInto(input, value);
        await pause?.();
        const option = screen.queryByRole('option', { name: value });
        await (option ? userEvent.click(option) : userEvent.tab());
        return;
      }
      const wanted = listOf(value);
      const had = chips();
      const isWanted = (colour: string) => wanted.includes(colour);
      // A capped field takes another only once one is gone.
      for (const colour of [
        ...had.filter((choice) => !isWanted(choice)),
        ...wanted.filter((choice) => !had.includes(choice)),
      ]) {
        await userEvent.type(find(input), colour);
        await userEvent.click(screen.getByRole('option', { name: colour }));
      }
      await userEvent.clear(find(input));
      await userEvent.keyboard('{Escape}');
    },
    editNative: editNativeText,
    shown: () => [...(isMultiple ? chips() : []), find(input).value].filter(Boolean).join(),
  };
};

/** Moves a thumb as a screen reader does. */
const slide = (name: string, index: number, value: string | undefined) =>
  fireEvent.change(document.querySelectorAll(`[name="${name}"]`)[index] as Element, {
    target: { value },
  });
const range = (values: Kind['values']): Kind => ({
  values,
  Field: (props) => (
    <RangeSlider
      aria-label="Field"
      name="field"
      {...given(props.value.split(',').map(Number) as [number, number], props)}
      onChange={props.onChange}
    />
  ),
  Native: ({ value }) =>
    value
      .split(',')
      .map((part, index) => <input key={index} type="range" name="native" defaultValue={part} />),
  edit: async (value) => {
    const [start, end] = value.split(',');
    // The end first and last: neither thumb passes the other.
    slide('field', 1, end);
    slide('field', 0, start);
    slide('field', 1, end);
  },
  editNative: async (value) =>
    value.split(',').forEach((part, index) => slide('native', index, part)),
  shown: () =>
    [...document.querySelectorAll('[name="field"]')]
      .map((thumb) => thumb.getAttribute('aria-valuetext'))
      .join(),
});

const KINDS: Record<string, Kind> = {
  TextField: text(false),
  'TextField, multiline': text(true),
  Checkbox: toggle(checkbox),
  'Checkbox, on at first': toggle(checkbox, true),
  Switch: toggle((props) => (
    <Switch name="field" {...givenChecked(props)} onCheckedChange={props.onChange}>
      Field
    </Switch>
  )),
  'ListItem with a checkbox': toggle(listItem('checkbox')),
  'ListItem with a switch': toggle(listItem('switch')),
  RadioGroup: radios((props) => (
    <RadioGroup
      label="Field"
      name="field"
      {...given(props.value, props)}
      onChange={props.onChange}
      ref={() => {}}
    >
      {COLOURS.map((colour) => (
        <Radio key={colour} value={colour}>
          {colour}
        </Radio>
      ))}
    </RadioGroup>
  )),
  'List of radios': radios((props) => (
    <List aria-label="Field" name="field" {...given(props.value, props)} onChange={props.onChange}>
      {COLOURS.map((colour) => (
        <ListItem key={colour} value={colour}>
          {colour}
        </ListItem>
      ))}
    </List>
  )),
  Select: select({}),
  'Select, multiple': select({ selectionMode: 'multiple' }),
  'Select, multiple with a cap': select({ selectionMode: 'multiple', maxSelections: 2 }),
  Autocomplete: autocomplete({}),
  'Autocomplete, with a text of its own': autocomplete({ allowCustomValue: true }, [
    'Teal',
    'Navy',
    'Plum',
  ]),
  'Autocomplete, from a text of its own to an option': autocomplete({ allowCustomValue: true }, [
    'Teal',
    'Red',
    'Navy',
  ]),
  'Autocomplete, multiple': autocomplete({ selectionMode: 'multiple' }),
  'Autocomplete, multiple with a cap': autocomplete({
    selectionMode: 'multiple',
    maxSelections: 2,
  }),
  Slider: {
    values: ['40', '55', '70'],
    Field: (props) => (
      <Slider
        aria-label="Field"
        name="field"
        {...given(Number(props.value), props)}
        onChange={props.onChange}
      />
    ),
    Native: ({ value }) => <input type="range" name="native" defaultValue={value} />,
    edit: async (value) => void slide('field', 0, value),
    editNative: async (value) => void slide('native', 0, value),
    shown: () => find('[name="field"]').getAttribute('aria-valuetext') ?? '',
  },
  'RangeSlider, up': range(['10,20', '80,90', '30,40']),
  'RangeSlider, down': range(['80,90', '10,20', '30,40']),
};

/** What the form would send under a name. */
const sent = (name: string) =>
  new FormData(find<HTMLFormElement>('form'))
    .getAll(name)
    .filter((value) => value !== '')
    .join();
const press = async (name: string) => {
  await userEvent.click(await screen.findByRole('button', { name }));
  // The action's answer, and the reset that comes with it.
  await act(async () => {});
};

/**
 * A press on a reset button in a browser: React renders what the `reset` event changed before the
 * browser resets the controls. A script's press, as user-event's, has it the other way round.
 */
const resetAsAPersonDoes = async () => {
  const form = find<HTMLFormElement>('form');
  await act(async () => {
    form.dispatchEvent(new Event('reset', { bubbles: true, cancelable: true }));
  });
  window.addEventListener('reset', (event) => event.stopImmediatePropagation(), {
    capture: true,
    once: true,
  });
  form.reset();
};

describe.each(Object.entries(KINDS))('%s in a form', (_, kind) => {
  const { Field, Native } = kind;
  const [first, second, third] = kind.values;

  /** `answer` is what the action gives to edit next; `undefined` gives nothing back. */
  function open(
    answer: () => string | undefined,
    {
      strict = false,
      initial = first,
      onReset,
    }: { strict?: boolean; initial?: string; onReset?: React.FormEventHandler } = {},
  ) {
    const onChange = vi.fn();
    function Edit() {
      const [saved, action] = useActionState(async (before: string) => {
        const next = await Promise.resolve(answer());
        return next ?? before;
      }, initial);
      // What a refresh brings later, as a list fetched again after a save.
      const [refreshed, setRefreshed] = useState<string>();
      const value = refreshed ?? saved;
      return (
        <form action={action} onReset={onReset}>
          <Field value={value} onChange={onChange} />
          <Native value={value} />
          <button>Save</button>
          <button type="reset">Reset</button>
          {[...new Set(kind.values)].map((next) => (
            <button key={next} type="button" onClick={() => setRefreshed(next)}>
              Refresh to {next || 'nothing'}
            </button>
          ))}
        </form>
      );
    }
    render(strict ? <StrictMode children={<Edit />} /> : <Edit />);
    return onChange;
  }
  const refresh = (value: string) => press(`Refresh to ${value || 'nothing'}`);
  const edit = async (value: string) => {
    await kind.edit(value);
    await kind.editNative(value);
  };
  const expectField = (value: string) => {
    const isSent = kind.isSent ?? true;
    expect({ shown: kind.shown(), sent: isSent ? sent('field') : value }).toEqual({
      shown: value,
      sent: value,
    });
  };
  const expectBoth = (value: string) => {
    expect({ native: sent('native') }).toEqual({ native: value });
    expectField(value);
  };
  const heard = (onChange: ReturnType<typeof vi.fn>) =>
    onChange.mock.calls.map(([value]) => String(value ?? ''));
  /** The value as `onChange` gives it, in words. */
  const word = (value: string) => (kind.values.includes('on') ? String(value === 'on') : value);

  it.each([
    ['', false],
    [', in StrictMode', true],
  ])('shows and sends what was saved, save after save%s', async (_mode, strict) => {
    let saved = '';
    const onChange = open(() => saved, { strict });
    for (saved of [second, third]) {
      await edit(saved);
      onChange.mockClear();
      await press('Save');
      expectBoth(saved);
      await press('Save');
      expectBoth(saved);
      await press('Reset');
      expectBoth(saved);
      // Nothing changed, so the app hears nothing.
      expect(onChange).not.toHaveBeenCalled();
      await kind.edit(saved === second ? third : first);
      await resetAsAPersonDoes();
      expectField(saved);
    }
  });

  it('goes back to its default when an error gives nothing back', async () => {
    const onChange = open(() => undefined);
    await edit(second);
    onChange.mockClear();
    await press('Save');
    expectBoth(first);
    expect(heard(onChange)).toEqual([word(first)]);
  });

  it('goes back to its default with a reset button, unless the app stops the reset', async () => {
    let stopped = true;
    const onChange = open(() => undefined, {
      onReset: (event) => {
        if (stopped) event.preventDefault();
      },
    });
    await edit(second);
    onChange.mockClear();
    await press('Reset');
    expectBoth(second);
    expect(onChange).not.toHaveBeenCalled();
    stopped = false;
    await press('Reset');
    expectBoth(first);
    expect(heard(onChange)).toEqual([word(first)]);
  });

  // React puts the app's new default and the field's answer to the reset in one commit.
  it.each([
    ['before', false],
    ['after', false],
    ['before', true],
    ['after', true],
  ])(
    'shows and sends a default set just %s the app resets the form (StrictMode: %s)',
    async (order, strict) => {
      const onChange = vi.fn();
      function Edit() {
        const [saved, setSaved] = useState(first);
        const save = async (form: HTMLFormElement, next: string) => {
          await Promise.resolve();
          if (order === 'after') form.reset();
          setSaved(next);
          if (order === 'before') form.reset();
        };
        return (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void save(event.currentTarget, kind.shown());
            }}
          >
            <Field value={saved} onChange={onChange} />
            <Native value={saved} />
            <button>Save</button>
          </form>
        );
      }
      render(strict ? <StrictMode children={<Edit />} /> : <Edit />);
      for (const saved of [second, third]) {
        await edit(saved);
        onChange.mockClear();
        for (let time = 0; time < 2; time += 1) {
          await press('Save');
          expectBoth(saved);
        }
        expect(onChange).not.toHaveBeenCalled();
      }
    },
  );

  it.each([
    ['a script', () => press('Reset')],
    ['a person', resetAsAPersonDoes],
  ])('shows and sends a default the app sets as %s resets the form', async (_who, reset) => {
    const onChange = vi.fn();
    let next = first;
    function Edit() {
      const [initial, setInitial] = useState(first);
      return (
        <form onReset={() => setInitial(next)}>
          <Field value={initial} onChange={onChange} />
          <button type="reset">Reset</button>
        </form>
      );
    }
    render(<Edit />);
    await kind.edit(second);
    onChange.mockClear();
    next = second;
    await reset();
    expectField(second);
    expect(onChange).not.toHaveBeenCalled();
    next = third;
    await reset();
    expectField(third);
    expect(heard(onChange)).toEqual([word(third)]);
  });

  // Answered before the transition is rendered, it went back to the old default on the way.
  it.each([
    ['now', false],
    ['after a save', false],
    ['now', true],
    ['after a save', true],
  ])(
    'hears nothing of a reset in a transition that brings what was typed: %s (StrictMode: %s)',
    async (when, strict) => {
      const onChange = vi.fn();
      function Edit() {
        const [saved, setSaved] = useState(first);
        const answer = (form: HTMLFormElement | null) =>
          startTransition(() => {
            setSaved(second);
            form?.reset();
          });
        const save = (form: HTMLFormElement | null) => {
          if (when === 'now') return answer(form);
          startTransition(async () => {
            await Promise.resolve();
            answer(form);
          });
        };
        return (
          <form>
            <Field value={saved} onChange={onChange} />
            <button type="button" onClick={(event) => save(event.currentTarget.form)}>
              Save
            </button>
            <p>{saved === second && 'Saved'}</p>
          </form>
        );
      }
      render(strict ? <StrictMode children={<Edit />} /> : <Edit />);
      await kind.edit(second);
      onChange.mockClear();
      await pressInPage('Save');
      expectField(second);
      expect(onChange).not.toHaveBeenCalled();
    },
  );

  // A state change made in an action waits for its end, which the browser's own reset doesn't.
  it('is reset soon in an action, and keeps an edit made before that ends', async () => {
    let finish = () => {};
    const ended = new Promise<void>((resolve) => (finish = resolve));
    // An action left open would hold back those of the tests after it.
    onTestFinished(() => finish());
    const onChange = vi.fn();
    render(
      <form>
        <Field value={third} onChange={onChange} />
        <button
          type="button"
          onClick={({ currentTarget }) =>
            startTransition(async () => {
              currentTarget.form?.reset();
              await ended;
            })
          }
        >
          Save
        </button>
      </form>,
    );
    await kind.edit(second);
    onChange.mockClear();
    await press('Save');
    // As a native input, whose reset waits for nothing.
    await waitFor(() => expectField(third));
    expect(heard(onChange)).toEqual([word(third)]);
    await kind.edit(first);
    await act(async () => finish());
    expectField(first);
  });

  it('goes back to its default when its own change resets the form in an action', async () => {
    let finish = () => {};
    const ended = new Promise<void>((resolve) => (finish = resolve));
    onTestFinished(() => finish());
    const onChange = vi.fn();
    render(
      <form>
        <Field
          value={first}
          onChange={(value) => {
            onChange(value);
            if (String(value ?? '') !== word(second)) return;
            startTransition(async () => {
              find<HTMLFormElement>('form').reset();
              await ended;
            });
          }}
        />
      </form>,
    );
    // An option picked over its own text is another edit, and would end a reset not answered yet.
    await kind.edit(second, () => act(() => new Promise((resolve) => setTimeout(resolve, 60))));
    await waitFor(() => expectField(first));
    expect(heard(onChange).at(-1)).toBe(word(first));
    onChange.mockClear();
    await act(async () => finish());
    expectField(first);
    expect(heard(onChange)).toEqual([]);
  });

  // Such as the time it is: each `onChange` renders the app, which gives another.
  it('hears one default when each render of the app has a new one', async () => {
    const onChange = vi.fn();
    function Clock() {
      const [turn, render] = useReducer((before: number) => before + 1, 0);
      return (
        <form>
          <Field
            value={turn % 2 ? second : first}
            onChange={(value) => {
              onChange(value);
              render();
            }}
          />
          <button type="reset">Reset</button>
          <button type="button" onClick={render}>
            Render
          </button>
          <output aria-label="Turn">{turn % 2 ? 'second' : 'first'}</output>
        </form>
      );
    }
    render(<Clock />);
    // The default is the value there is in one of the two, and another in the other.
    const calls: number[] = [];
    for (const isLater of [false, true]) {
      await kind.edit(second);
      const isSecond = screen.getByRole('status', { name: 'Turn' }).textContent === 'second';
      if (isLater !== isSecond) await press('Render');
      onChange.mockClear();
      await press('Reset');
      calls.push(onChange.mock.calls.length);
      expect([first, second]).toContain(kind.shown());
    }
    expect(calls.sort()).toEqual([0, 1]);
  });

  it('goes back to its default when the app keeps the reset from coming up', async () => {
    const onChange = open(() => undefined, { onReset: (event) => event.stopPropagation() });
    await edit(second);
    onChange.mockClear();
    await press('Reset');
    expectBoth(first);
    expect(heard(onChange)).toEqual([word(first)]);
    // An edit is never taken for part of the reset.
    await kind.edit(third);
    expectField(third);
  });

  // Nothing renders between these saves, so nothing but the reset puts the native control right.
  it('sends what it shows after resets that change nothing', async () => {
    const onChange = vi.fn();
    render(
      <form action={async () => {}}>
        <Field value={second} onChange={onChange} />
        <Native value={second} />
        <button>Save</button>
        <button
          type="button"
          onClick={async (event) => {
            const { form } = event.currentTarget;
            await Promise.resolve();
            form?.reset();
          }}
        >
          Reset later
        </button>
      </form>,
    );
    for (const reset of ['Save', 'Save', 'Reset later', 'Reset later']) {
      await press(reset);
      expectBoth(second);
    }
    expect(onChange).not.toHaveBeenCalled();
    for (const reset of [() => press('Reset later'), resetAsAPersonDoes]) {
      await edit(third);
      onChange.mockClear();
      await reset();
      expectBoth(second);
      expect(heard(onChange)).toEqual([word(second)]);
    }
  });

  // A new default shows after a reset, as in an input: the save's own may come after it.
  it('shows a default that comes after the reset, and never over an edit', async () => {
    const onChange = open(() => undefined);
    await refresh(second);
    expectBoth(first);
    await refresh(first);
    await edit(second);
    await press('Save');
    expectBoth(first);
    onChange.mockClear();
    await refresh(second);
    expectBoth(second);
    expect(heard(onChange)).toEqual([word(second)]);
    // Changed and changed back, it's still the person's choice.
    await kind.edit(third);
    await kind.edit(second);
    onChange.mockClear();
    await refresh(third);
    expectField(second);
    await refresh(first);
    expectField(second);
    expect(onChange).not.toHaveBeenCalled();
  });
});

it('puts back its own radios only, not those of a group inside an option', async () => {
  render(
    <form>
      <RadioGroup label="Delivery" name="delivery" defaultValue="ship">
        <Radio value="pickup">Pick up</Radio>
        <Radio value="ship">Ship</Radio>
        <RadioGroup label="Speed" name="speed" defaultValue="fast">
          <Radio value="slow">Slow</Radio>
          <Radio value="fast">Fast</Radio>
        </RadioGroup>
      </RadioGroup>
      <button type="reset">Reset</button>
    </form>,
  );
  await userEvent.click(screen.getByRole('radio', { name: 'Pick up' }));
  await userEvent.click(screen.getByRole('radio', { name: 'Slow' }));
  expect([sent('delivery'), sent('speed')]).toEqual(['pickup', 'slow']);
  await press('Reset');
  expect([sent('delivery'), sent('speed')]).toEqual(['ship', 'fast']);
});

// Its own button is an edit too, though nothing is typed and no choice changes.
it.each<[string, Partial<AutocompleteProps<object, SelectionMode>>]>([
  ['with a text of its own', { allowCustomValue: true }],
  ['with several choices', { selectionMode: 'multiple' }],
])(
  'keeps an Autocomplete %s cleared while a reset waits for an action to end',
  async (_, props) => {
    let finish = () => {};
    const ended = new Promise<void>((resolve) => (finish = resolve));
    render(
      <form>
        <Autocomplete<object, SelectionMode>
          label="Field"
          clearable
          defaultInputValue="Teal"
          {...props}
        >
          <AutocompleteItem key="Red">Red</AutocompleteItem>
        </Autocomplete>
        <button
          type="button"
          onClick={({ currentTarget }) =>
            startTransition(async () => {
              currentTarget.form?.reset();
              await ended;
            })
          }
        >
          Save
        </button>
      </form>,
    );
    await press('Save');
    await press('Clear');
    await act(async () => finish());
    expect(find('[role="combobox"]')).toHaveValue('');
  },
);

// Its choice comes back first, and its text once React Stately has written the option's over it.
it('takes a default choice with a text of its own back, and one that comes later', async () => {
  function Edit() {
    const [saved, setSaved] = useState(['Blue', 'Navy']);
    return (
      <form>
        <Autocomplete
          label="Field"
          name="field"
          defaultValue={saved[0]!}
          defaultInputValue={saved[1]!}
        >
          {COLOURS.map((colour) => (
            <AutocompleteItem key={colour}>{colour}</AutocompleteItem>
          ))}
        </Autocomplete>
        <button type="reset">Reset</button>
        <button type="button" onClick={() => setSaved(['Green', 'Olive'])}>
          Refresh
        </button>
      </form>
    );
  }
  render(<Edit />);
  await typeInto('[role="combobox"]', 'Red');
  await userEvent.click(screen.getByRole('option', { name: 'Red' }));
  await press('Reset');
  expect(sent('field')).toBe('Navy');
  await press('Refresh');
  expect(sent('field')).toBe('Olive');
});

/*
 * A controlled field's value is the app's: React Aria tells it the first one on a reset, and
 * whatever the app does with that, the form is sent what the field draws.
 */
describe.each(Object.entries(KINDS).filter(([, kind]) => kind.isSent ?? true))(
  '%s in a form, controlled',
  (_, kind) => {
    const { Field } = kind;
    const [first, second, third] = kind.values;
    const asValue = (next: unknown) =>
      typeof next === 'boolean' ? (next ? 'on' : '') : String(next ?? '');

    it.each([
      ['takes the value it hears', undefined],
      ['keeps its own', second],
      ['gives another', third],
    ])('sends what the app holds after a reset when it %s', async (_app, answer) => {
      let isReset = false;
      function Edit() {
        const [value, setValue] = useState(first);
        return (
          <form action={async () => {}}>
            <Field
              isControlled
              value={value}
              onChange={(next) => setValue((isReset ? answer : undefined) ?? asValue(next))}
            />
            <button>Save</button>
            <button type="reset">Reset</button>
            <output>{value}</output>
          </form>
        );
      }
      render(<Edit />);
      const expectHeld = () => {
        const value = find('output').textContent;
        expect({ shown: kind.shown(), sent: sent('field') }).toEqual({ shown: value, sent: value });
      };
      for (const reset of [() => press('Save'), () => press('Reset'), resetAsAPersonDoes]) {
        if (kind.shown() !== second) await kind.edit(second);
        isReset = true;
        await reset();
        expectHeld();
        // Again, with nothing changed in between.
        await reset();
        expectHeld();
        isReset = false;
      }
    });
  },
);

// What the app holds is the app's: it hears of the reset, as before, and decides.
it('leaves a controlled TextField in a form with an action to the app', async () => {
  const onChange = vi.fn();
  let accept = false;
  function Edit() {
    const [value, setValue] = useState('Old');
    const [saved, action] = useActionState(async () => value, 'Old');
    return (
      <form action={action}>
        <TextField
          label="Field"
          name="field"
          value={value}
          onChange={(next) => {
            onChange(next);
            if (next !== 'Old' || accept) setValue(next);
          }}
        />
        <input name="native" value={value} onChange={() => {}} />
        <output>{saved}</output>
        <button>Save</button>
      </form>
    );
  }
  render(<Edit />);
  await typeInto('[name="field"]', 'New');
  onChange.mockClear();
  await press('Save');
  expect(screen.getByRole('status')).toHaveTextContent('New');
  // It hears the first text, not the saved one. React's own controlled input keeps its value.
  expect(onChange.mock.calls).toEqual([['Old']]);
  expect(sent('field')).toBe('New');
  expect(sent('native')).toBe('New');
  accept = true;
  await press('Save');
  expect(sent('field')).toBe('Old');
});

interface EmptyValueProps {
  value?: string | null;
  defaultValue?: string | undefined;
  onChange?: (value: string) => void;
}
// Nothing chosen is no value, which isn't the empty one that such an option has.
describe.each([
  [
    'RadioGroup',
    (props: EmptyValueProps) => (
      <RadioGroup label="Field" name="field" {...props}>
        <Radio value="">None</Radio>
        <Radio value="a">A</Radio>
      </RadioGroup>
    ),
  ],
  [
    'List of radios',
    (props: EmptyValueProps) => (
      <List aria-label="Field" name="field" {...props}>
        <ListItem value="">None</ListItem>
        <ListItem value="a">A</ListItem>
      </List>
    ),
  ],
] as const)('%s with an option of an empty value', (_, Field) => {
  const entries = () => new FormData(find<HTMLFormElement>('form')).getAll('field');
  const pick = (name: string) => userEvent.click(screen.getByRole('radio', { name }));
  const drawn = () => find('label[data-checked]')?.textContent;

  it.each([
    ['None', 'a reset button', resetAsAPersonDoes],
    ['None', 'a script', () => press('Reset')],
    ['A', 'a reset button', resetAsAPersonDoes],
    ['A', 'a script', () => press('Reset')],
  ])('goes back from %s to nothing chosen with %s', async (name, _by, reset) => {
    render(
      <form>
        <Field onChange={() => {}} />
        <button type="reset">Reset</button>
      </form>,
    );
    expect(entries()).toEqual([]);
    await pick(name);
    expect(entries()).toEqual([name === 'A' ? 'a' : '']);
    await reset();
    expect(entries()).toEqual([]);
    expect(drawn()).toBe(undefined);
    for (const radio of screen.getAllByRole('radio')) expect(radio).not.toBeChecked();
  });

  it('goes from nothing chosen to a default of an empty value that comes after a reset', async () => {
    function Edit() {
      const [saved, setSaved] = useState<string>();
      return (
        <form>
          <Field defaultValue={saved} onChange={() => {}} />
          <button type="reset">Reset</button>
          <button type="button" onClick={() => setSaved('')}>
            Refresh
          </button>
        </form>
      );
    }
    render(<Edit />);
    await pick('A');
    await press('Reset');
    expect(entries()).toEqual([]);
    await press('Refresh');
    expect(drawn()).toBe('None');
    expect(entries()).toEqual(['']);
  });

  it.each([
    ['a reset button', resetAsAPersonDoes],
    ['a script', () => press('Reset')],
  ])('sends the empty value the app takes back with %s', async (_by, reset) => {
    function Edit() {
      const [value, setValue] = useState<string | null>('');
      return (
        <form>
          <Field value={value} onChange={setValue} />
          <button type="button" onClick={() => setValue(null)}>
            Clear
          </button>
          <button type="reset">Reset</button>
        </form>
      );
    }
    render(<Edit />);
    await press('Clear');
    expect(entries()).toEqual([]);
    await reset();
    expect(drawn()).toBe('None');
    expect(entries()).toEqual(['']);
  });

  it('sends nothing once the app has cleared it', async () => {
    function Edit() {
      const [value, setValue] = useState<string | null>('a');
      return (
        <form>
          <Field value={value} onChange={setValue} />
          <button type="button" onClick={() => setValue(null)}>
            Clear
          </button>
        </form>
      );
    }
    render(<Edit />);
    await press('Clear');
    expect(entries()).toEqual([]);
    await pick('None');
    expect(entries()).toEqual(['']);
    await press('Clear');
    expect(entries()).toEqual([]);
  });
});
