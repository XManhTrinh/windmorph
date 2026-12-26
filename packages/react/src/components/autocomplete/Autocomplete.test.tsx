import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../../test/axe';
import { ThemeScope } from '../../theme/ThemeScope';
import { AutocompleteItem } from '../select/option-list';
import { Autocomplete, type AutocompleteProps } from './Autocomplete';

const CITIES = [
  { id: 'zrh', name: 'Zürich' },
  { id: 'sp', name: 'São Paulo' },
  { id: 'krk', name: 'Kraków' },
  { id: 'ldn', name: 'London' },
];

type City = (typeof CITIES)[number];

function Cities(props: Partial<AutocompleteProps<City, 'single' | 'multiple'>>) {
  return (
    <Autocomplete label="City" defaultItems={CITIES} {...props}>
      {(city: City) => <AutocompleteItem key={city.id}>{city.name}</AutocompleteItem>}
    </Autocomplete>
  );
}

const input = () => screen.getByRole('combobox', { name: /City/ });

describe('Autocomplete', () => {
  // 2026-12-10: `maxLength` reached the input at run time but failed tsc on the props.
  it('puts its input attributes on the input', () => {
    render(
      <Cities
        maxLength={40}
        minLength={2}
        pattern="[A-Za-z]+"
        inputMode="search"
        autoCorrect="off"
        enterKeyHint="search"
      />,
    );
    expect(input()).toHaveAttribute('maxlength', '40');
    expect(input()).toHaveAttribute('minlength', '2');
    expect(input()).toHaveAttribute('pattern', '[A-Za-z]+');
    expect(input()).toHaveAttribute('inputmode', 'search');
    expect(input()).toHaveAttribute('autocorrect', 'off');
    expect(input()).toHaveAttribute('enterkeyhint', 'search');
  });

  it.each([{ isComposing: true }, { keyCode: 229 }])(
    'leaves an input method its keys (%o)',
    async (composing) => {
      const onChange = vi.fn();
      const onKeyDown = vi.fn();
      render(<Cities onChange={onChange} onKeyDown={onKeyDown} />);
      await userEvent.click(input());
      await userEvent.keyboard('{ArrowDown}');
      const active = input().getAttribute('aria-activedescendant');
      expect(active).toBeTruthy();
      onKeyDown.mockClear();
      expect(fireEvent.keyDown(input(), { key: 'ArrowDown', ...composing })).toBe(true);
      expect(input()).toHaveAttribute('aria-activedescendant', active);
      expect(fireEvent.keyDown(input(), { key: 'Enter', ...composing })).toBe(true);
      expect(onChange).not.toHaveBeenCalled();
      expect(input()).toHaveAttribute('aria-expanded', 'true');
      // The app still hears them.
      expect(onKeyDown).toHaveBeenCalledTimes(2);
    },
  );

  it.each(['a press elsewhere', 'Tab'])(
    'keeps a multiple selection when text is left in the input and %s leaves it',
    async (how) => {
      const onChange = vi.fn();
      render(
        <>
          <Cities selectionMode="multiple" defaultValue={['zrh']} onChange={onChange} />
          <button type="button">After</button>
        </>,
      );
      await userEvent.click(input());
      await userEvent.keyboard('Lon');
      if (how === 'Tab') await userEvent.tab();
      else await userEvent.click(screen.getByText('After'));
      await waitFor(() => expect(input()).not.toHaveFocus());
      expect(onChange).not.toHaveBeenCalled();
      expect(screen.getByText('Zürich')).toBeInTheDocument();
    },
  );

  it('keeps a multiple selection made in the list when text is left in the input on blur', async () => {
    const seen: unknown[] = [];
    function Controlled() {
      const [value, setValue] = useState<string[]>([]);
      return (
        <>
          <Autocomplete<City, 'multiple'>
            label="City"
            defaultItems={CITIES}
            selectionMode="multiple"
            value={value}
            onChange={(next) => {
              seen.push(next);
              setValue(next as string[]);
            }}
          >
            {(city: City) => <AutocompleteItem key={city.id}>{city.name}</AutocompleteItem>}
          </Autocomplete>
          <button type="button">After</button>
        </>
      );
    }
    render(<Controlled />);
    await userEvent.click(input());
    await userEvent.keyboard('Lon');
    await userEvent.click(await screen.findByRole('option', { name: 'London' }));
    await userEvent.click(input());
    await userEvent.keyboard('Kr');
    await userEvent.click(screen.getByText('After'));
    await waitFor(() => expect(input()).not.toHaveFocus());
    expect(seen.at(-1)).toEqual(['ldn']);
    expect(screen.getByText('London')).toBeInTheDocument();
  });

  it('takes its own density into the field and its menu, over its scope', async () => {
    const { container } = render(
      <ThemeScope density={-1}>
        <Cities density={-2} selectionMode="multiple" defaultValue={['zrh']} />
      </ThemeScope>,
    );
    expect(container.querySelector('[data-field-state]')).toHaveAttribute('data-density', '-2');
    await userEvent.click(input());
    expect(screen.getByRole('listbox').closest('[data-overlay-scope]')).toHaveAttribute(
      'data-density',
      '-2',
    );
  });

  it('reads the text field’s component tokens', () => {
    const { container } = render(<Cities />);
    const field = container.querySelector('[data-field-state]');
    expect(field).toHaveAttribute('data-tokens', 'md-comp-text-field');
    expect(field).toHaveAttribute('data-variant', 'filled');
    expect(input()).toHaveClass(
      'text-[color:var(--_md-comp-text-field-input-text-color)]',
      'caret-[color:var(--_md-comp-text-field-caret-color)]',
    );
  });

  // A long hint or value was cut off mid-letter; the browser test checks the result.
  it('ends a hint or value longer than the field in an ellipsis', () => {
    render(<Cities />);
    expect(input()).toHaveClass('text-ellipsis', 'placeholder:text-ellipsis');
  });

  it('filters as you type, ignoring accents, and chooses with the keyboard', async () => {
    const onChange = vi.fn();
    render(<Cities onChange={onChange} />);
    await userEvent.type(input(), 'krakow');
    const options = within(screen.getByRole('listbox')).getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual(['Kraków']);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenCalledWith('krk');
    expect(input()).toHaveValue('Kraków');
  });

  it('says when nothing matches', async () => {
    render(<Cities />);
    await userEvent.type(input(), 'zzz');
    expect(screen.getByRole('status')).toHaveTextContent('No results');
  });

  it('opens all options from the arrow button', async () => {
    render(<Cities />);
    await userEvent.click(screen.getByRole('button', { name: /Show options/ }));
    expect(within(screen.getByRole('listbox')).getAllByRole('option')).toHaveLength(4);
  });

  // M3: "A menu should open when a person … Selects an element, such as … a text field".
  it('opens all options when the field is pressed, but not on keyboard focus', async () => {
    render(<Cities defaultInputValue="Zürich" />);
    await userEvent.tab();
    expect(input()).toHaveFocus();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    await userEvent.click(input());
    expect(within(screen.getByRole('listbox')).getAllByRole('option')).toHaveLength(4);
  });

  // M3: the menu opens when a person selects the text field; the field's padding and the
  // space around chips cover most of it, not just the input's band.
  it('opens when the field is pressed outside the input, chips included', async () => {
    render(<Cities selectionMode="multiple" defaultValue={['zrh']} />);
    // The padded wrapper around the chips and the input.
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    await userEvent.click(input().parentElement!);
    expect(input()).toHaveFocus();
    // Without scrolling the page to the field it was pressed on (2026-10-15).
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    focus.mockRestore();
    expect(within(screen.getByRole('listbox')).getAllByRole('option')).toHaveLength(4);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument(), {
      timeout: 1500,
    });
    // A chip's label (not its remove button).
    await userEvent.click(screen.getByText('Zürich'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    // Presses in the menu (portalled, but inside the field in React's tree) still choose.
    await userEvent.click(screen.getByRole('option', { name: 'London' }));
    expect(screen.getByRole('option', { name: 'London' })).toHaveAttribute('aria-selected', 'true');
  });

  // 2026-10-15: a touch on the arrow focused the input with the page scrolling to it.
  it('focuses the input from a touch on the arrow without scrolling the page', async () => {
    render(<Cities />);
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    const arrow = screen.getByRole('button', { name: /Show options/ });
    await userEvent.pointer({ keys: '[TouchA]', target: arrow });
    expect(input()).toHaveFocus();
    const onInput = focus.mock.calls.filter((_, index) => focus.mock.contexts[index] === input());
    expect(onInput).toEqual([[{ preventScroll: true }]]);
    focus.mockRestore();
  });

  it('leaves opening to the arrow with menuTrigger="manual"', async () => {
    render(<Cities menuTrigger="manual" />);
    await userEvent.click(input());
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('takes a custom filter', async () => {
    render(<Cities filter={(text, query) => text.toLowerCase().startsWith(query.toLowerCase())} />);
    await userEvent.type(input(), 'on');
    expect(screen.getByRole('status')).toHaveTextContent('No results');
  });

  it('shows a loading indicator for options loaded from a server', async () => {
    function Remote() {
      const [query, setQuery] = useState('');
      return (
        <Autocomplete
          label="City"
          items={[]}
          inputValue={query}
          onInputChange={setQuery}
          loading={query.length > 0}
        >
          {(city: City) => <AutocompleteItem key={city.id}>{city.name}</AutocompleteItem>}
        </Autocomplete>
      );
    }
    render(<Remote />);
    await userEvent.type(input(), 'lo');
    // Its code loads on demand, so it can arrive a moment later.
    expect(await screen.findByRole('progressbar', { name: 'Loading options' })).toBeInTheDocument();
  });

  it('chooses several options as input chips, removable by button and Backspace', async () => {
    const onChange = vi.fn();
    render(<Cities selectionMode="multiple" onChange={onChange} />);
    // Pressing the field opens the whole list (M3).
    await userEvent.click(input());
    await userEvent.click(screen.getByRole('option', { name: 'Zürich' }));
    await userEvent.click(screen.getByRole('option', { name: 'London' }));
    expect(onChange).toHaveBeenLastCalledWith(['zrh', 'ldn']);
    // The menu stays open between picks; while it's open, React Aria hides the rest of the
    // page from screen readers, chips included, so close it first.
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument(), {
      timeout: 1500,
    });
    expect(screen.getByRole('button', { name: 'Remove London' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Remove Zürich' }));
    expect(onChange).toHaveBeenLastCalledWith(['ldn']);
    await userEvent.click(input());
    await userEvent.keyboard('{Backspace}');
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it('keeps a chosen option’s chip, with its picture, once the loaded items move on', async () => {
    const onChange = vi.fn();
    function Remote() {
      const [query, setQuery] = useState('');
      const [value, setValue] = useState<string[]>([]);
      const items = query === '' ? [] : CITIES.filter((c) => c.name.toLowerCase().includes(query));
      return (
        <Autocomplete
          label="City"
          selectionMode="multiple"
          items={items}
          inputValue={query}
          onInputChange={setQuery}
          value={value}
          onChange={(next) => {
            onChange(next);
            setValue((next ?? []) as string[]);
          }}
        >
          {(city: City) => (
            <AutocompleteItem
              key={city.id}
              leadingIcon={<span data-testid={`pic-${city.id}`} className="size-6" />}
            >
              {city.name}
            </AutocompleteItem>
          )}
        </Autocomplete>
      );
    }
    render(<Remote />);
    await userEvent.type(input(), 'lon');
    await userEvent.click(screen.getByRole('option', { name: 'London' }));
    await userEvent.clear(input());
    await userEvent.type(input(), 'zür');
    await userEvent.click(screen.getByRole('option', { name: 'Zürich' }));
    // London is no longer in the loaded items, and keeps its chip and picture. (The open
    // list hides the chips from assistive tech, so they're found with `hidden`.)
    expect(screen.getByRole('button', { name: 'Remove London', hidden: true })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove Zürich', hidden: true })).toBeInTheDocument();
    expect(screen.getByTestId('pic-ldn')).toBeInTheDocument();
    // Backspace removes the last chosen option, then London, though neither is listed.
    await userEvent.click(input());
    await userEvent.clear(input());
    await userEvent.keyboard('{Backspace}');
    expect(onChange).toHaveBeenLastCalledWith(['ldn']);
    await userEvent.keyboard('{Backspace}');
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it('closes the list on Escape when a multiple Autocomplete has its text and value controlled', async () => {
    function Remote() {
      const [query, setQuery] = useState('');
      const [value, setValue] = useState<string[]>([]);
      const items = query === '' ? [] : CITIES.filter((c) => c.name.toLowerCase().includes(query));
      return (
        <Autocomplete
          label="City"
          selectionMode="multiple"
          items={items}
          inputValue={query}
          onInputChange={setQuery}
          value={value}
          onChange={(next) => setValue((next ?? []).map(String))}
        >
          {(city: City) => <AutocompleteItem key={city.id}>{city.name}</AutocompleteItem>}
        </Autocomplete>
      );
    }
    render(<Remote />);
    await userEvent.type(input(), 'lon');
    await userEvent.keyboard('{ArrowDown}');
    // The highlighted option is the one the input points at.
    expect(input()).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'London' }).id,
    );
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('option', { name: 'London' })).toHaveAttribute('aria-selected', 'true');
    expect(input()).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(input()).toHaveAttribute('aria-expanded', 'false'), {
      timeout: 1500,
    });
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument(), {
      timeout: 1500,
    });
    // The text stays, as the app owns it, and so does the choice.
    expect(input()).toHaveValue('lon');
    expect(screen.getByRole('button', { name: 'Remove London' })).toBeInTheDocument();
  });

  it('closes the list on Enter with no option highlighted when its text and value are controlled', async () => {
    function Remote() {
      const [query, setQuery] = useState('');
      const [value, setValue] = useState<string[]>([]);
      const items = query === '' ? [] : CITIES.filter((c) => c.name.toLowerCase().includes(query));
      return (
        <Autocomplete
          label="City"
          selectionMode="multiple"
          items={items}
          inputValue={query}
          onInputChange={setQuery}
          value={value}
          onChange={(next) => setValue((next ?? []).map(String))}
        >
          {(city: City) => <AutocompleteItem key={city.id}>{city.name}</AutocompleteItem>}
        </Autocomplete>
      );
    }
    render(<Remote />);
    await userEvent.type(input(), 'lon');
    expect(input()).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(input()).toHaveAttribute('aria-expanded', 'false'), {
      timeout: 1500,
    });
    expect(input()).toHaveValue('lon');
  });

  it('closes the list on Escape with maxSelections and only its text controlled', async () => {
    function Remote() {
      const [query, setQuery] = useState('');
      const items = query === '' ? [] : CITIES.filter((c) => c.name.toLowerCase().includes(query));
      return (
        <Autocomplete
          label="City"
          selectionMode="multiple"
          maxSelections={3}
          items={items}
          inputValue={query}
          onInputChange={setQuery}
        >
          {(city: City) => <AutocompleteItem key={city.id}>{city.name}</AutocompleteItem>}
        </Autocomplete>
      );
    }
    render(<Remote />);
    await userEvent.type(input(), 'lon');
    expect(input()).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(input()).toHaveAttribute('aria-expanded', 'false'));
    expect(input()).toHaveValue('lon');
  });

  it('shows a chosen option’s chip once its items load, without opening the list', () => {
    const field = (items: City[], value: string[]) => (
      <Autocomplete label="City" selectionMode="multiple" items={items} value={value}>
        {(city: City) => <AutocompleteItem key={city.id}>{city.name}</AutocompleteItem>}
      </Autocomplete>
    );
    const { rerender } = render(field([], ['ldn']));
    expect(screen.queryByRole('button', { name: /^Remove/ })).not.toBeInTheDocument();
    rerender(field(CITIES, ['ldn']));
    expect(screen.getByRole('button', { name: 'Remove London' })).toBeInTheDocument();
    // A choice the app adds, and an option it renames, while the list is closed.
    rerender(field(CITIES, ['ldn', 'krk']));
    expect(screen.getByRole('button', { name: 'Remove Kraków' })).toBeInTheDocument();
    rerender(field([{ id: 'krk', name: 'Cracow' }], ['ldn', 'krk']));
    expect(screen.getByRole('button', { name: 'Remove Cracow' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove London' })).toBeInTheDocument();
  });

  it('shows the chips of chosen options its filter leaves out', () => {
    render(
      <Cities
        selectionMode="multiple"
        defaultValue={['ldn']}
        filter={(text, typed) => typed.length > 1 && text.includes(typed)}
      />,
    );
    expect(screen.getByRole('button', { name: 'Remove London' })).toBeInTheDocument();
  });

  it('keeps the typed text when the app passes a new value array on every render', async () => {
    const people = [CITIES[0]!];
    function Remote() {
      const [query, setQuery] = useState('');
      return (
        <Autocomplete
          label="City"
          selectionMode="multiple"
          items={CITIES.filter((c) => c.name.toLowerCase().includes(query))}
          onInputChange={setQuery}
          value={people.map((person) => person.id)}
        >
          {(city: City) => <AutocompleteItem key={city.id}>{city.name}</AutocompleteItem>}
        </Autocomplete>
      );
    }
    render(<Remote />);
    await userEvent.type(input(), 'lon');
    expect(input()).toHaveValue('lon');
    expect(screen.getByRole('option', { name: 'London' })).toBeInTheDocument();
  });

  it('calls onChange only for a change, not as focus leaves a fully controlled field', async () => {
    const onChange = vi.fn();
    render(
      <>
        <Cities
          selectionMode="multiple"
          value={['zrh']}
          onChange={onChange}
          inputValue=""
          onInputChange={() => {}}
        />
        <button type="button">After</button>
      </>,
    );
    await userEvent.click(input());
    await userEvent.click(screen.getByText('After'));
    await waitFor(() => expect(input()).not.toHaveFocus());
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.click(input());
    await userEvent.click(screen.getByRole('option', { name: 'London' }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(['zrh', 'ldn']);
  });

  // The way `onChange`'s TSDoc gives, now that leaving the field isn't a change.
  it('lets an app that controls the query empty it as focus leaves', async () => {
    const onChange = vi.fn();
    function Trip() {
      const [query, setQuery] = useState('');
      return (
        <Cities
          selectionMode="multiple"
          value={['krk']}
          onChange={onChange}
          inputValue={query}
          onInputChange={setQuery}
          onBlur={() => setQuery('')}
        />
      );
    }
    render(<Trip />);
    await userEvent.type(input(), 'lon');
    expect(input()).toHaveValue('lon');
    await userEvent.tab();
    expect(input()).toHaveValue('');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps focus in the field when a chip is removed from the keyboard', async () => {
    render(<Cities selectionMode="multiple" defaultValue={['zrh', 'krk', 'ldn']} />);
    const remove = (name: string) => screen.getByRole('button', { name: 'Remove ' + name });
    // The next chip, then the one before it, as in a chip set.
    remove('Kraków').focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(remove('London')).toHaveFocus());
    await userEvent.keyboard('{Delete}');
    await waitFor(() => expect(remove('Zürich')).toHaveFocus());
    // With no chip left, the input.
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(input()).toHaveFocus());
  });

  it('keeps it there with an inputRef written in the JSX, a new function on each render', async () => {
    function Trip() {
      const [cities, setCities] = useState<string[]>(['krk', 'ldn']);
      return (
        <Cities
          selectionMode="multiple"
          value={cities}
          onChange={(next) => setCities(next as string[])}
          inputRef={(element) => void element}
        />
      );
    }
    render(<Trip />);
    screen.getByRole('button', { name: 'Remove Kraków' }).focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Remove London' })).toHaveFocus(),
    );
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(input()).toHaveFocus());
  });

  it('removes one choice at a time above maxSelections', async () => {
    const onChange = vi.fn();
    render(
      <Cities
        selectionMode="multiple"
        maxSelections={1}
        defaultValue={['zrh', 'krk', 'ldn']}
        onChange={onChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Remove Kraków' }));
    expect(onChange).toHaveBeenLastCalledWith(['zrh', 'ldn']);
    await userEvent.click(input());
    await userEvent.keyboard('{Backspace}');
    expect(onChange).toHaveBeenLastCalledWith(['zrh']);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('caps multiple selection with maxSelections, for the keyboard too', async () => {
    const onChange = vi.fn();
    render(<Cities selectionMode="multiple" maxSelections={1} onChange={onChange} />);
    // Pressing the field opens the whole list (M3).
    await userEvent.click(input());
    await userEvent.click(screen.getByRole('option', { name: 'Zürich' }));
    expect(onChange).toHaveBeenLastCalledWith(['zrh']);
    expect(screen.getByRole('option', { name: 'London' })).toHaveAttribute('aria-disabled', 'true');
    await userEvent.type(input(), 'lon');
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('announces an error and is disabled', () => {
    const { rerender } = render(<Cities invalid errorMessage="Choose a city" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Choose a city');
    expect(screen.getByRole('img', { name: 'Error' })).toBeInTheDocument();
    rerender(<Cities invalid errorMessage="Choose a city" disabled />);
    expect(input()).toBeDisabled();
  });

  it('keeps the label resting with a placeholder until focused', async () => {
    render(<Cities placeholder="Start typing" required />);
    const field = input().closest('[data-field-state]');
    expect(field).not.toHaveAttribute('data-floated');
    expect(screen.getByRole('combobox', { name: 'City *' })).toBeInTheDocument();
    await userEvent.click(input());
    expect(field).toHaveAttribute('data-floated', 'true');
  });

  it('lets the arrow keys reach disabled options without choosing them', async () => {
    const onChange = vi.fn();
    render(<Cities disabledKeys={['sp']} onChange={onChange} />);
    // Pressing the field opens the whole list (M3).
    await userEvent.click(input());
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    const disabled = screen.getByRole('option', { name: 'São Paulo' });
    expect(disabled).toHaveAttribute('aria-disabled', 'true');
    expect(input()).toHaveAttribute('aria-activedescendant', disabled.id);
    await userEvent.keyboard('{Enter}');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('clears the typed text and the choice with clearable', async () => {
    const onChange = vi.fn();
    render(<Cities clearable defaultValue="ldn" onChange={onChange} />);
    expect(input()).toHaveValue('London');
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(input()).toHaveValue('');
    expect(input()).toHaveFocus();
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument();
  });

  it('eases filtered options into their new places', async () => {
    // jsdom has no layout: each option's top is its index × 44px in the current list.
    const spy = vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this.getAttribute('role') !== 'option') return 0;
      const options = [...(this.parentElement?.children ?? [])];
      return options.indexOf(this) * 44;
    });
    render(<Cities />);
    // Pressing the field opens the whole list (M3).
    await userEvent.click(input());
    await userEvent.type(input(), 'o');
    // "London" moved up from the 4th row; it starts where it was and springs home.
    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'London' }).style.transform).not.toBe(''),
    );
    spy.mockRestore();
  });

  it('has no axe violations', async () => {
    const { container } = render(
      <div>
        <Cities supportingText="Where you live" />
        <Cities variant="outlined" selectionMode="multiple" defaultValue={['zrh']} />
        <Cities clearable defaultValue="ldn" required invalid errorMessage="Choose a city" />
      </div>,
    );
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe('Autocomplete classNames', () => {
  it('puts the field slots and the empty slot on their parts', async () => {
    const { container } = render(
      <Cities variant="outlined" classNames={{ outline: 'outline-x', empty: 'empty-x' }} />,
    );
    expect(container.querySelector('[data-slot="outline"]')).toHaveClass('outline-x');
    await userEvent.type(input(), 'zzz');
    expect(screen.getByRole('status')).toHaveClass('empty-x');
  });

  it('puts the chip and chip avatar slots on a chosen option’s chip', () => {
    const { container } = render(
      <Autocomplete
        label="City"
        selectionMode="multiple"
        defaultItems={CITIES}
        defaultValue={['zrh']}
        classNames={{ chip: 'chip-x', chipAvatar: 'avatar-x' }}
      >
        {(city: City) => (
          <AutocompleteItem key={city.id} leadingIcon={<span />}>
            {city.name}
          </AutocompleteItem>
        )}
      </Autocomplete>,
    );
    expect(container.querySelector('.chip-x')).toBeInTheDocument();
    expect(container.querySelector('.avatar-x')).toBeInTheDocument();
  });
});
