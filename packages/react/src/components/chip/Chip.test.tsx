import { createRef, StrictMode, type CSSProperties } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../../test/axe';
import { TriggerContext } from '../../primitives/TriggerContext';
import { ThemeScope } from '../../theme/ThemeScope';
import { AssistChip, FilterChip, InputChip, SuggestionChip } from './Chip';
import { ChipSet } from './ChipSet';
import { color, componentTokensCss, corner, defineComponentTokens } from '../../tokens/component';
import { assistChipTokenSet } from './chip-tokens';

const Icon = ({ id = 'icon' }: { id?: string }) => <svg data-testid={id} viewBox="0 0 24 24" />;

describe('AssistChip', () => {
  it('is a 32px button with 8px corners, an outline and a primary icon', async () => {
    const onPress = vi.fn();
    const { container } = render(
      <AssistChip leadingIcon={<Icon />} onPress={onPress}>
        Add to calendar
      </AssistChip>,
    );
    const chip = screen.getByRole('button', { name: 'Add to calendar' });
    expect(chip).toHaveAttribute('data-tokens', 'md-comp-assist-chip');
    expect(chip).not.toHaveAttribute('data-elevated');
    expect(chip).toHaveClass(
      'h-fit',
      'min-h-[var(--m3-chip-height)]',
      '[--m3-chip-height:max(24px,calc(32px+var(--md-sys-density,0)*4px))]',
      'rounded-[var(--_md-comp-assist-chip-container-shape)]',
      'border-[color:var(--_md-comp-assist-chip-flat-outline-color)]',
      'text-[color:var(--_md-comp-assist-chip-label-text-color)]',
      'text-label-large',
      'ps-[calc(8px-var(--m3-chip-border))]',
      'pe-[calc(16px-var(--m3-chip-border))]',
    );
    expect(screen.getByTestId('icon').parentElement).toHaveClass(
      'text-[color:var(--_md-comp-assist-chip-with-icon-icon-color)]',
      'me-[8px]',
    );
    expect(screen.getByTestId('icon').parentElement).toHaveAttribute('data-slot', 'leading');
    expect(screen.getByTestId('icon').parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(chip.querySelector('[data-touch-target]')).not.toBeNull();
    await userEvent.click(chip);
    expect(onPress).toHaveBeenCalledOnce();
    expect(await axeViolations(container)).toEqual([]);
  });

  it('takes the flat border out of its padding, and darkens the border on keyboard focus', () => {
    render(
      <>
        <AssistChip>Flat</AssistChip>
        <AssistChip elevated>Raised</AssistChip>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Flat' })).toHaveClass(
      'border',
      '[--m3-chip-border:1px]',
      'data-focus-visible:border-on-surface',
    );
    expect(screen.getByRole('button', { name: 'Raised' })).toHaveClass('[--m3-chip-border:0px]');
    expect(screen.getByRole('button', { name: 'Raised' }).className).not.toContain(
      'data-focus-visible:border',
    );
  });

  it('pads 16px without icons', () => {
    render(<AssistChip>Plain</AssistChip>);
    expect(screen.getByRole('button', { name: 'Plain' })).toHaveClass(
      'ps-[calc(16px-var(--m3-chip-border))]',
      'pe-[calc(16px-var(--m3-chip-border))]',
    );
  });

  it('can be elevated, a link, disabled, or strongly outlined', () => {
    render(
      <>
        <AssistChip elevated>Elevated</AssistChip>
        <AssistChip href="/map">Directions</AssistChip>
        <AssistChip disabled>Off</AssistChip>
        <AssistChip outline="strong">Strong</AssistChip>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Elevated' })).toHaveAttribute(
      'data-elevated',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Elevated' })).toHaveClass(
      'bg-[var(--_md-comp-assist-chip-elevated-container-color)]',
      'shadow-elevation-1',
      'data-hovered:not-data-pressed:not-data-focus-visible:not-data-dragged:shadow-elevation-2',
    );
    expect(screen.getByRole('button', { name: 'Elevated' })).not.toHaveClass('border');
    // The press never raises it: hover's level 2 waits until the press ends (level 1).
    expect(screen.getByRole('button', { name: 'Elevated' }).className).not.toMatch(
      /(^| )data-hovered:shadow-elevation-2|data-pressed:shadow-elevation-2/,
    );
    expect(screen.getByRole('link', { name: 'Directions' })).toHaveAttribute('href', '/map');
    expect(screen.getByRole('button', { name: 'Off' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Strong' })).toHaveClass('border-outline');
    expect(screen.getByRole('button', { name: 'Strong' })).not.toHaveClass(
      'border-[color:var(--_md-comp-assist-chip-flat-outline-color)]',
    );
  });

  it('lets consumer colour, corner and border classes replace the token classes', () => {
    render(
      <AssistChip className="bg-tertiary text-on-tertiary rounded-corner-medium border-primary">
        Mine
      </AssistChip>,
    );
    const chip = screen.getByRole('button', { name: 'Mine' });
    expect(chip).toHaveClass('bg-tertiary', 'text-on-tertiary', 'rounded-corner-medium');
    expect(chip).toHaveClass('border-primary');
    expect(chip.className).not.toMatch(
      /(^| )(rounded|text|border)-\[[^\]]*--_md-comp-assist-chip-/,
    );
  });
});

describe('SuggestionChip', () => {
  it('uses on-surface-variant labels and 8px corners', () => {
    render(<SuggestionChip>Sounds good</SuggestionChip>);
    const chip = screen.getByRole('button', { name: 'Sounds good' });
    expect(chip).toHaveAttribute('data-tokens', 'md-comp-suggestion-chip');
    expect(chip).toHaveClass(
      'text-[color:var(--_md-comp-suggestion-chip-label-text-color)]',
      'rounded-[var(--_md-comp-suggestion-chip-container-shape)]',
      'border-[color:var(--_md-comp-suggestion-chip-flat-outline-color)]',
    );
  });
});

describe('FilterChip', () => {
  it('toggles with 8px corners, growing a check', async () => {
    const onSelectedChange = vi.fn();
    const { container } = render(
      <FilterChip onSelectedChange={onSelectedChange}>Vegan</FilterChip>,
    );
    const chip = screen.getByRole('button', { name: 'Vegan' });
    expect(chip).toHaveAttribute('aria-pressed', 'false');
    expect(chip).toHaveAttribute('data-tokens', 'md-comp-filter-chip');
    expect(chip).toHaveClass(
      'rounded-[var(--_md-comp-filter-chip-container-shape)]',
      'text-[color:var(--_md-comp-filter-chip-unselected-label-text-color)]',
      'border-[color:var(--_md-comp-filter-chip-flat-unselected-outline-color)]',
      'data-selected:bg-[var(--_md-comp-filter-chip-flat-selected-container-color)]',
      'data-selected:text-[color:var(--_md-comp-filter-chip-selected-label-text-color)]',
      'data-selected:border-transparent',
      'data-selected:data-hovered:not-data-pressed:not-data-focus-visible:not-data-dragged:shadow-elevation-1',
      'data-focus-visible:not-data-selected:border-on-surface-variant',
      'ps-[calc(16px-var(--m3-chip-border))]',
      'data-selected:ps-[calc(8px-var(--m3-chip-border))]',
      'pe-[calc(16px-var(--m3-chip-border))]',
    );
    expect(chip.className).not.toMatch(/rounded-corner-medium|rounded-\[min/);
    const check = chip.querySelector('svg')!.closest('[aria-hidden]')!;
    expect(check).toHaveClass('grid-cols-[0fr]', 'in-data-selected:grid-cols-[1fr]');
    expect(chip.querySelector('svg')!.parentElement).toHaveClass('me-[8px]');

    await userEvent.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    expect(chip).toHaveAttribute('data-selected', 'true');
    expect(onSelectedChange).toHaveBeenCalledWith(true);
    expect(await axeViolations(container)).toEqual([]);
  });

  it('pads 8px beside icons and 8px between elements, with a primary leading icon', () => {
    render(
      <>
        <FilterChip leadingIcon={<Icon id="l" />}>Leading</FilterChip>
        <FilterChip trailingIcon={<Icon id="t" />}>Trailing</FilterChip>
        <FilterChip leadingIcon={<Icon id="l2" />} trailingIcon={<Icon id="t2" />} selected>
          Both
        </FilterChip>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Leading' })).toHaveClass(
      'ps-[calc(8px-var(--m3-chip-border))]',
      'pe-[calc(16px-var(--m3-chip-border))]',
    );
    expect(screen.getByTestId('l').parentElement).toHaveClass(
      'me-[8px]',
      'text-[color:var(--_md-comp-filter-chip-with-leading-icon-unselected-leading-icon-color)]',
      'group-data-selected/chip:text-on-secondary-container',
    );
    expect(screen.getByRole('button', { name: 'Trailing' })).toHaveClass(
      'ps-[calc(16px-var(--m3-chip-border))]',
      'pe-[calc(8px-var(--m3-chip-border))]',
    );
    expect(screen.getByTestId('t').parentElement).toHaveClass('ms-[8px]');
    expect(screen.getByRole('button', { name: 'Both' })).toHaveClass(
      'ps-[calc(8px-var(--m3-chip-border))]',
      'pe-[calc(8px-var(--m3-chip-border))]',
    );
    expect(screen.getByRole('button', { name: 'Both' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('t2').parentElement).toHaveClass('ms-[8px]');
  });

  it('can be elevated', () => {
    render(<FilterChip elevated>Elevated</FilterChip>);
    expect(screen.getByRole('button', { name: 'Elevated' })).toHaveAttribute(
      'data-elevated',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Elevated' })).toHaveClass(
      'bg-[var(--_md-comp-filter-chip-elevated-unselected-container-color)]',
      'data-selected:bg-secondary-container',
    );
    // The flat chip's selected container token doesn't apply to an elevated chip.
    expect(screen.getByRole('button', { name: 'Elevated' }).className).not.toContain(
      'flat-selected-container-color',
    );
    // Selected or not, an elevated chip's hover is level 2: the flat chip's level 1 isn't here.
    expect(screen.getByRole('button', { name: 'Elevated' }).className).not.toMatch(
      /data-selected:data-hovered[^ ]*:shadow-elevation-1/,
    );
  });

  it('can have a remove button as a second focus stop', async () => {
    const onRemove = vi.fn();
    const onSelectedChange = vi.fn();
    const { container } = render(
      <FilterChip onRemove={onRemove} onSelectedChange={onSelectedChange}>
        Nearby
      </FilterChip>,
    );
    const toggle = screen.getByRole('button', { name: 'Nearby' });
    const remove = screen.getByRole('button', { name: 'Remove Nearby' });
    const root = toggle.parentElement!;
    expect(root).toHaveAttribute('data-tokens', 'md-comp-filter-chip');
    expect(root).toHaveClass(
      'min-w-[88px]',
      'rounded-[var(--_md-comp-filter-chip-container-shape)]',
      'pe-[calc(8px-var(--m3-chip-border))]',
      'has-data-focus-visible:not-data-selected:border-on-surface-variant',
    );
    expect(toggle).toHaveClass('ps-[calc(16px-var(--m3-chip-border))]');
    expect(remove.querySelector('[data-touch-target]')).not.toBeNull();

    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(root).toHaveAttribute('data-selected', 'true');
    expect(onSelectedChange).toHaveBeenCalledWith(true);

    await userEvent.tab();
    expect(remove).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onRemove).toHaveBeenCalledOnce();
    toggle.focus();
    await userEvent.keyboard('{Delete}');
    expect(onRemove).toHaveBeenCalledTimes(2);
    expect(await axeViolations(container)).toEqual([]);
  });

  it('names its remove button from labels', () => {
    render(
      <FilterChip onRemove={() => {}} labels={{ remove: 'Clear' }}>
        Nearby
      </FilterChip>,
    );
    expect(screen.getByRole('button', { name: 'Clear Nearby' })).toBeInTheDocument();
  });
});

describe('InputChip', () => {
  it('has an action and a remove button named after the label', async () => {
    const onPress = vi.fn();
    const onRemove = vi.fn();
    const { container } = render(
      <InputChip avatar={<img src="data:," alt="" />} onPress={onPress} onRemove={onRemove}>
        Alex
      </InputChip>,
    );
    const chip = screen.getByRole('button', { name: 'Alex' });
    const remove = screen.getByRole('button', { name: 'Remove Alex' });
    const root = chip.parentElement!;
    expect(root).toHaveAttribute('data-tokens', 'md-comp-input-chip');
    expect(root).toHaveClass(
      'rounded-[var(--_md-comp-input-chip-container-shape)]',
      'border-[color:var(--_md-comp-input-chip-unselected-outline-color)]',
      'text-[color:var(--_md-comp-input-chip-unselected-label-text-color)]',
      'min-w-[88px]',
      'pe-[calc(8px-var(--m3-chip-border))]',
    );
    expect(chip).toHaveClass('ps-[calc(4px-var(--m3-chip-border))]');
    expect(root.querySelector('img')!.parentElement).toHaveClass('rounded-corner-medium');
    expect(root.querySelector('img')!.parentElement!.parentElement).toHaveClass('me-[8px]');
    expect(remove).toHaveClass('size-[var(--m3-chip-slot)]', 'rounded-full', 'focus-ring-inset');
    expect(remove).not.toHaveClass('focus-ring');
    // The action's focus indicator is the chip's own outline, which nothing on the chip clips.
    expect(chip).toHaveClass('outline-none');
    expect(chip).not.toHaveClass('focus-ring');
    expect(root).toHaveClass(
      'has-[[data-chip-primary][data-focus-visible]]:[outline:var(--md-sys-focus-indicator-thickness)_solid_var(--_wm-forced-focus-ring-color,_var(--_wm-focus-ring-color,var(--md-sys-focus-indicator-color,var(--md-sys-color-secondary))))]',
      'has-[[data-chip-primary][data-focus-visible]]:[outline-offset:var(--md-sys-focus-indicator-offset)]',
      // A menu opened from the action keeps a pressed layer on the chip.
      'has-data-menu-open:[--m3-open-opacity:var(--md-sys-state-pressed-state-layer-opacity)]',
    );
    // The close icon is decorative: the button's name says what it does.
    expect(remove.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(remove.querySelector('[data-touch-target]')).not.toBeNull();

    await userEvent.click(chip);
    expect(onPress).toHaveBeenCalledOnce();
    await userEvent.click(remove);
    expect(onRemove).toHaveBeenCalledOnce();
    chip.focus();
    await userEvent.keyboard('{Backspace}');
    expect(onRemove).toHaveBeenCalledTimes(2);
    expect(await axeViolations(container)).toEqual([]);
  });

  it('is one focus stop when removing is its only action', async () => {
    const onRemove = vi.fn();
    const { container } = render(
      <>
        <button type="button">Before</button>
        <InputChip onRemove={onRemove} data-testid="chip">
          Sam
        </InputChip>
        <button type="button">After</button>
      </>,
    );
    expect(screen.queryByRole('button', { name: 'Sam' })).toBeNull();
    const remove = screen.getByRole('button', { name: 'Remove Sam' });
    expect(screen.getByTestId('chip')).toHaveClass(
      'min-w-[88px]',
      'has-data-focus-visible:[outline:var(--md-sys-focus-indicator-thickness)_solid_var(--_wm-forced-focus-ring-color,_var(--_wm-focus-ring-color,var(--md-sys-focus-indicator-color,var(--md-sys-color-secondary))))]',
    );
    screen.getByRole('button', { name: 'Before' }).focus();
    await userEvent.tab();
    expect(remove).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    remove.focus();
    await userEvent.keyboard('{Backspace}');
    expect(onRemove).toHaveBeenCalledOnce();
    expect(await axeViolations(container)).toEqual([]);
  });

  it('shows selection and disables both buttons', () => {
    render(
      <InputChip
        selected
        disabled
        onPress={() => {}}
        onRemove={() => {}}
        labels={{ remove: 'Delete' }}
        data-testid="chip"
      >
        Priya
      </InputChip>,
    );
    const root = screen.getByTestId('chip');
    expect(root).toHaveAttribute('data-selected', 'true');
    expect(root).toHaveAttribute('data-disabled', 'true');
    expect(root).toHaveClass(
      'data-selected:bg-[var(--_md-comp-input-chip-selected-container-color)]',
      'data-selected:text-[color:var(--_md-comp-input-chip-selected-label-text-color)]',
    );
    expect(screen.getByRole('button', { name: 'Priya' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Priya' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Delete Priya' })).toBeDisabled();
  });

  it('pads 12px with no icons or remove button, and is static without actions', () => {
    render(<InputChip data-testid="chip">Plain</InputChip>);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Plain').closest('[data-chip-primary]')).toHaveClass(
      'ps-[calc(12px-var(--m3-chip-border))]',
      'pe-[calc(12px-var(--m3-chip-border))]',
    );
  });
});

describe('A filter chip that gains or loses its remove button', () => {
  it('keeps its own selection and keyboard focus as its form changes', async () => {
    const onSelectedChange = vi.fn();
    const chip = (removable: boolean) => (
      <FilterChip onSelectedChange={onSelectedChange} onRemove={removable ? () => {} : undefined}>
        Nearby
      </FilterChip>
    );
    const { rerender } = render(chip(false));
    await userEvent.click(screen.getByRole('button', { name: 'Nearby' }));
    expect(screen.getByRole('button', { name: 'Nearby' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Nearby' })).toHaveFocus();
    // A remove button shown from a breakpoint up: React builds the toggle anew inside a
    // container. The selection was the old toggle's, and focus fell to the page.
    rerender(chip(true));
    const toggle = screen.getByRole('button', { name: 'Nearby' });
    expect(toggle.parentElement).toHaveAttribute('data-selected', 'true');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(toggle).toHaveFocus();
    // And back, from the remove button: focus goes to the toggle, never to the page.
    screen.getByRole('button', { name: 'Remove Nearby' }).focus();
    rerender(chip(false));
    expect(screen.getByRole('button', { name: 'Nearby' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Nearby' })).toHaveFocus();
    expect(onSelectedChange).toHaveBeenCalledOnce();
  });

  it('takes no focus it did not have, and stays controlled', () => {
    const chip = (removable: boolean, selected: boolean) => (
      <>
        <button type="button">Elsewhere</button>
        <FilterChip selected={selected} onRemove={removable ? () => {} : undefined}>
          Nearby
        </FilterChip>
      </>
    );
    const { rerender } = render(chip(false, true));
    screen.getByRole('button', { name: 'Elsewhere' }).focus();
    rerender(chip(true, true));
    expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Nearby' })).toHaveAttribute('aria-pressed', 'true');
    rerender(chip(true, false));
    expect(screen.getByRole('button', { name: 'Nearby' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('never moves focus later, from a note left when no form took another’s place', () => {
    // An inline callback ref runs the chip's effect on every render, and Strict Mode tears
    // the new form's effects down once after a swap, with focus on its toggle: that note
    // moved focus back to the toggle at the next render, from wherever it had gone.
    const chip = (removable: boolean, label = 'Elsewhere') => (
      <StrictMode>
        <button type="button">{label}</button>
        <FilterChip ref={() => {}} onRemove={removable ? () => {} : undefined}>
          Nearby
        </FilterChip>
      </StrictMode>
    );
    const { rerender } = render(chip(false));
    screen.getByRole('button', { name: 'Nearby' }).focus();
    rerender(chip(true));
    expect(screen.getByRole('button', { name: 'Nearby' })).toHaveFocus();
    screen.getByRole('button', { name: 'Elsewhere' }).focus();
    rerender(chip(true, 'Somewhere'));
    expect(screen.getByRole('button', { name: 'Somewhere' })).toHaveFocus();
  });

  it('warns about its own selection in a set, with a remove button or without', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (const onRemove of [undefined, () => {}]) {
      warn.mockClear();
      const { unmount } = render(
        <ChipSet aria-label="Diet" selectionMode="multiple">
          <FilterChip value="vegan" selected onRemove={onRemove}>
            Vegan
          </FilterChip>
        </ChipSet>,
      );
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('selectedKeys'));
      unmount();
    }
    warn.mockRestore();
  });
});

describe('An input chip whose only part is its action', () => {
  it('shows the action’s states on the chip, which never gets them itself', async () => {
    const onPress = vi.fn();
    render(<InputChip onPress={onPress}>Alex</InputChip>);
    const action = screen.getByRole('button', { name: 'Alex' });
    const chip = action.parentElement!;
    // The chip is a container, as with a remove button: hover, focus and press set their
    // `data-*` on the button inside, and the chip reads them from there. Without these it
    // showed no state at all, and no pressed layer while a menu opened from it was open.
    expect(chip).toHaveClass(
      'has-data-hovered:[--m3-state-opacity:var(--md-sys-state-hover-state-layer-opacity)]',
      'has-data-focus-visible:[--m3-state-opacity:var(--md-sys-state-focus-state-layer-opacity)]',
      'has-data-pressed:[--m3-state-opacity:var(--md-sys-state-pressed-state-layer-opacity)]',
      'has-data-menu-open:[--m3-open-opacity:var(--md-sys-state-pressed-state-layer-opacity)]',
      'has-data-focus-visible:not-data-selected:border-on-surface-variant',
    );
    // No remove button: none of its 88px minimum, and no border rule for a state it never has.
    expect(chip).not.toHaveClass('min-w-[88px]');
    expect(chip).not.toHaveClass('data-focus-visible:not-data-selected:border-on-surface-variant');
    await userEvent.hover(action);
    expect(action).toHaveAttribute('data-hovered', 'true');
    expect(chip.matches(':has([data-hovered])')).toBe(true);
    await userEvent.click(action);
    expect(onPress).toHaveBeenCalledOnce();
  });
});

describe("A two-part chip's props", () => {
  it("keeps a removable filter chip's ref, id, ARIA and handlers on its toggle", async () => {
    const ref = createRef<HTMLButtonElement>();
    const onKeyDown = vi.fn();
    const onClick = vi.fn((event: { currentTarget: Element }) => event.currentTarget);
    render(
      <FilterChip
        ref={ref}
        id="nearby"
        title="Places near you"
        aria-describedby="hint"
        aria-expanded={false}
        aria-controls="places"
        aria-current="true"
        onKeyDown={onKeyDown}
        onClick={onClick}
        onRemove={() => {}}
      >
        Nearby
      </FilterChip>,
    );
    // The toggle is the chip's button, with or without a remove button beside it.
    const toggle = screen.getByRole('button', { name: 'Nearby' });
    expect(ref.current).toBe(toggle);
    expect(toggle).toHaveAttribute('id', 'nearby');
    const own = {
      title: 'Places near you',
      'aria-describedby': 'hint',
      'aria-expanded': 'false',
      'aria-controls': 'places',
      'aria-current': 'true',
    };
    for (const [key, value] of Object.entries(own)) {
      expect(toggle).toHaveAttribute(key, value);
      expect(toggle.parentElement).not.toHaveAttribute(key);
    }
    expect(toggle.parentElement).not.toHaveAttribute('id');
    // So an app's ref still focuses the chip.
    ref.current!.focus();
    expect(toggle).toHaveFocus();
    await userEvent.keyboard('a');
    expect(onKeyDown).toHaveBeenCalledOnce();
    await userEvent.click(toggle);
    expect(onClick).toHaveBeenCalledOnce();
    expect(onClick).toHaveReturnedWith(toggle);
    await userEvent.click(screen.getByRole('button', { name: 'Remove Nearby' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('puts what is about the whole of a removable filter chip on its container, with its classes', () => {
    render(
      <>
        <FilterChip
          data-testid="chip"
          data-state="new"
          className="app-class"
          style={{ order: 2 }}
          lang="fr"
          dir="rtl"
          translate="no"
          onRemove={() => {}}
        >
          Nearby
        </FilterChip>
        <FilterChip data-testid="hidden" aria-hidden="true" hidden onRemove={() => {}}>
          Hidden
        </FilterChip>
        <FilterChip data-testid="still" data-dragged={false} onRemove={() => {}}>
          Still
        </FilterChip>
        <FilterChip data-testid="lifted" data-dragged onRemove={() => {}}>
          Lifted
        </FilterChip>
        <FilterChip data-testid="carried" dragged onRemove={() => {}}>
          Carried
        </FilterChip>
      </>,
    );
    const root = screen.getByTestId('chip');
    const toggle = screen.getByRole('button', { name: 'Nearby' });
    expect(root).toBe(toggle.parentElement);
    // A `data-*` attribute sits with the class written for it.
    expect(root).toHaveClass('app-class');
    expect(root).toHaveStyle({ order: '2' });
    const whole = { 'data-state': 'new', lang: 'fr', dir: 'rtl', translate: 'no' };
    for (const [key, value] of Object.entries(whole)) {
      expect(root).toHaveAttribute(key, value);
      expect(toggle).not.toHaveAttribute(key);
    }
    expect(toggle).not.toHaveAttribute('data-testid');
    // Hiding the chip hides both of its buttons, not the toggle alone.
    const hidden = screen.getByTestId('hidden');
    expect(hidden).toHaveAttribute('hidden');
    expect(hidden).toHaveAttribute('aria-hidden', 'true');
    for (const button of hidden.querySelectorAll('button')) {
      expect(button).not.toHaveAttribute('hidden');
      expect(button).not.toHaveAttribute('aria-hidden');
    }
    // `draggable` and the drag handlers go with them: the chip is picked up whole, and a
    // drag that starts on the container reaches its handler.
    const onDragStart = vi.fn();
    render(
      <FilterChip data-testid="dragged" draggable onDragStart={onDragStart} onRemove={() => {}}>
        Movable
      </FilterChip>,
    );
    const movable = screen.getByTestId('dragged');
    expect(movable).toHaveAttribute('draggable', 'true');
    expect(screen.getByRole('button', { name: 'Movable' })).not.toHaveAttribute('draggable');
    fireEvent.dragStart(movable);
    expect(onDragStart).toHaveBeenCalledOnce();
    // `data-dragged={false}` isn't dragged, as on a chip that is one button.
    expect(screen.getByTestId('still')).not.toHaveAttribute('data-dragged');
    for (const id of ['lifted', 'carried']) {
      expect(screen.getByTestId(id)).toHaveAttribute('data-dragged', 'true');
      expect(screen.getByTestId(id).querySelector('[data-chip-primary]')).toHaveAttribute(
        'data-dragged',
        'true',
      );
    }
  });

  it("puts an input chip's naming and widget attributes on its action, the rest on its container", async () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <InputChip
        ref={ref}
        id="status"
        data-testid="chip"
        aria-label="Edit filter: Status is Active"
        aria-expanded={false}
        aria-haspopup="dialog"
        aria-description="Opens the filter"
        aria-busy
        onPress={() => {}}
        onRemove={() => {}}
      >
        Status is Active
      </InputChip>,
    );
    const root = screen.getByTestId('chip');
    const action = screen.getByRole('button', { name: 'Edit filter: Status is Active' });
    expect(action.parentElement).toBe(root);
    expect(ref.current).toBe(root);
    expect(root).toHaveAttribute('id', 'status');
    expect(root).toHaveAttribute('aria-busy', 'true');
    const control = {
      'aria-label': 'Edit filter: Status is Active',
      'aria-expanded': 'false',
      'aria-haspopup': 'dialog',
      'aria-description': 'Opens the filter',
    };
    for (const [key, value] of Object.entries(control)) {
      expect(action).toHaveAttribute(key, value);
      expect(root).not.toHaveAttribute(key);
    }
    // The remove button is still named after the label the chip shows.
    expect(screen.getByRole('button', { name: 'Remove Status is Active' })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it('leaves them on a container the app gives a role, which they name', () => {
    render(
      <InputChip role="group" aria-label="Status filter" onPress={() => {}} onRemove={() => {}}>
        Status is Active
      </InputChip>,
    );
    const group = screen.getByRole('group', { name: 'Status filter' });
    expect(group).toBe(screen.getByRole('button', { name: 'Status is Active' }).parentElement);
  });

  it('leaves them on the container of an input chip without an action', () => {
    render(
      <InputChip data-testid="chip" aria-describedby="hint" onRemove={() => {}}>
        Alex
      </InputChip>,
    );
    expect(screen.getByTestId('chip')).toHaveAttribute('aria-describedby', 'hint');
    expect(screen.getByRole('button', { name: 'Remove Alex' })).not.toHaveAttribute(
      'aria-describedby',
    );
  });
});

describe('A chip with a remove button inside an overlay trigger', () => {
  it('makes its main button the trigger, never its remove button', async () => {
    const open = vi.fn();
    const onRemove = vi.fn();
    render(
      <TriggerContext
        value={{ id: 'trigger', onPress: open, 'aria-haspopup': 'menu', 'aria-expanded': false }}
      >
        <FilterChip onRemove={onRemove}>Sort</FilterChip>
      </TriggerContext>,
    );
    const toggle = screen.getByRole('button', { name: 'Sort' });
    const remove = screen.getByRole('button', { name: 'Remove Sort' });
    expect(toggle).toHaveAttribute('id', 'trigger');
    expect(toggle).toHaveAttribute('aria-haspopup', 'menu');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    // Both buttons carried the trigger's id and state, and Remove opened the overlay too.
    for (const key of ['aria-haspopup', 'aria-expanded']) expect(remove).not.toHaveAttribute(key);
    expect(remove).not.toHaveAttribute('id', 'trigger');
    await userEvent.click(remove);
    expect(onRemove).toHaveBeenCalledOnce();
    expect(open).not.toHaveBeenCalled();
    await userEvent.click(toggle);
    expect(open).toHaveBeenCalledOnce();
  });

  it("does the same for an input chip's action, and leaves a remove-only chip's button alone", async () => {
    const open = vi.fn();
    const onRemove = vi.fn();
    render(
      <TriggerContext value={{ onPress: open, 'aria-haspopup': 'dialog' }}>
        <InputChip onPress={() => {}} onRemove={onRemove}>
          Alex
        </InputChip>
        <InputChip onRemove={onRemove}>Sam</InputChip>
      </TriggerContext>,
    );
    expect(screen.getByRole('button', { name: 'Alex' })).toHaveAttribute('aria-haspopup', 'dialog');
    for (const name of ['Remove Alex', 'Remove Sam']) {
      const remove = screen.getByRole('button', { name });
      expect(remove).not.toHaveAttribute('aria-haspopup');
      await userEvent.click(remove);
    }
    expect(onRemove).toHaveBeenCalledTimes(2);
    expect(open).not.toHaveBeenCalled();
  });
});

describe("The remove button's touch target", () => {
  it("stops at the label's end where the chip's main part takes presses too", () => {
    render(
      <>
        <FilterChip onRemove={() => {}}>Nearby</FilterChip>
        <InputChip onPress={() => {}} onRemove={() => {}}>
          Alex
        </InputChip>
        <InputChip onRemove={() => {}}>Sam</InputChip>
      </>,
    );
    const target = (name: string) =>
      screen.getByRole('button', { name }).querySelector('[data-touch-target]')!;
    for (const name of ['Remove Nearby', 'Remove Alex']) {
      // From the label's end to 7px past the chip's: the primitive's centred 48px box is gone.
      expect(target(name)).toHaveClass(
        'absolute',
        'h-[48px]',
        'w-auto',
        'start-[calc((var(--m3-chip-slot)-18px)/2-8px)]',
        'end-[calc((var(--m3-chip-slot)-48px)/2)]',
        'translate-x-0',
      );
      for (const centred of ['left-1/2', 'w-[max(100%,48px)]', '-translate-x-1/2']) {
        expect(target(name)).not.toHaveClass(centred);
      }
    }
    // A remove-only chip's label takes no presses, so its one target keeps the whole 48px.
    expect(target('Remove Sam')).toHaveClass('left-1/2', 'w-[max(100%,48px)]', '-translate-x-1/2');
  });
});

describe('Chip density', () => {
  it("takes the set's or the scope's density unless it sets its own", async () => {
    const { container } = render(
      <ThemeScope density={-1}>
        <ChipSet aria-label="Filters" density={-3}>
          <FilterChip>Inherits</FilterChip>
          <AssistChip density={0}>Own</AssistChip>
          <SuggestionChip density={-2}>Suggestion</SuggestionChip>
          <InputChip density={-2} onRemove={() => {}}>
            Input
          </InputChip>
          <FilterChip density={-2} onRemove={() => {}}>
            Removable
          </FilterChip>
        </ChipSet>
      </ThemeScope>,
    );
    expect(screen.getByRole('group', { name: 'Filters' })).toHaveAttribute('data-density', '-3');
    expect(screen.getByRole('button', { name: 'Inherits' })).not.toHaveAttribute('data-density');
    expect(screen.getByRole('button', { name: 'Own' })).toHaveAttribute('data-density', '0');
    expect(screen.getByRole('button', { name: 'Suggestion' })).toHaveAttribute(
      'data-density',
      '-2',
    );
    const remove = screen.getByRole('button', { name: 'Remove Input' });
    expect(remove.closest('[data-tokens~="md-comp-input-chip"]')).toHaveAttribute(
      'data-density',
      '-2',
    );
    expect(
      screen
        .getByRole('button', { name: 'Removable' })
        .closest('[data-tokens~="md-comp-filter-chip"][data-density]'),
    ).toHaveAttribute('data-density', '-2');
    // The remove button keeps a 48px touch target at every level.
    expect(remove.querySelector('[data-touch-target]')).toHaveClass('h-[48px]');
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe('InputChip selection without an action', () => {
  it('describes the remove button of a selected chip with "Selected"', () => {
    render(
      <InputChip selected onRemove={() => {}}>
        Alex
      </InputChip>,
    );
    expect(screen.getByRole('button', { name: 'Remove Alex' })).toHaveAccessibleDescription(
      'Selected',
    );
  });

  it('says a static chip is selected, in its own words', () => {
    render(
      <InputChip selected labels={{ selected: 'Chosen' }}>
        Alex
      </InputChip>,
    );
    expect(screen.getByText(', Chosen')).toBeInTheDocument();
  });

  it('leaves the state to aria-pressed when the chip has an action', () => {
    render(
      <InputChip selected onPress={() => {}} onRemove={() => {}}>
        Alex
      </InputChip>,
    );
    expect(screen.getByRole('button', { name: 'Alex' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Remove Alex' })).not.toHaveAccessibleDescription();
  });
});

describe('Chip classNames', () => {
  /** Each key's class, named after the key. */
  const every = <Key extends string>(...keys: Key[]) =>
    Object.fromEntries(keys.map((key) => [key, `part-${key}`])) as Record<Key, string>;
  /** The one element carrying a key's class. */
  const part = (key: string) => {
    const found = document.querySelectorAll(`.part-${key}`);
    expect(found, key).toHaveLength(1);
    return found[0]!;
  };
  /** The root, content row, label and leading slot every chip has. */
  function expectCommonParts(root: Element, label: string, leading: string) {
    expect(part('root')).toBe(root);
    expect(part('label')).toHaveTextContent(label);
    expect(part('content')).toBe(part('label').parentElement);
    expect(part('leading')).toContainElement(screen.getByTestId(leading));
  }

  it.each([
    ['AssistChip', AssistChip],
    ['SuggestionChip', SuggestionChip],
  ] as const)('puts each key of a %s on its part', (_, Chip) => {
    render(
      <Chip leadingIcon={<Icon />} classNames={every('root', 'content', 'leading', 'label')}>
        Directions
      </Chip>,
    );
    expectCommonParts(screen.getByRole('button'), 'Directions', 'icon');
  });

  it('puts each key of a filter chip on its part, with a trailing icon or a remove button', () => {
    const { unmount } = render(
      <FilterChip
        leadingIcon={<Icon />}
        trailingIcon={<Icon id="arrow" />}
        classNames={every('root', 'content', 'leading', 'label', 'trailing')}
      >
        Sort
      </FilterChip>,
    );
    expectCommonParts(screen.getByRole('button'), 'Sort', 'icon');
    expect(part('trailing')).toContainElement(screen.getByTestId('arrow'));
    unmount();

    render(
      <FilterChip
        leadingIcon={<Icon />}
        onRemove={() => undefined}
        classNames={every('root', 'content', 'leading', 'label', 'primary', 'remove')}
      >
        Vegan
      </FilterChip>,
    );
    expectCommonParts(
      screen.getByRole('button', { name: 'Vegan' }).parentElement!,
      'Vegan',
      'icon',
    );
    expect(part('primary')).toBe(screen.getByRole('button', { name: 'Vegan' }));
    expect(part('remove')).toBe(screen.getByRole('button', { name: 'Remove Vegan' }));
  });

  it('puts each key of an input chip on its part', () => {
    render(
      <InputChip
        avatar={<img alt="" src="data:," data-testid="photo" />}
        onPress={() => undefined}
        onRemove={() => undefined}
        classNames={every('root', 'content', 'leading', 'label', 'primary', 'avatar', 'remove')}
      >
        Alex
      </InputChip>,
    );
    expectCommonParts(screen.getByRole('button', { name: 'Alex' }).parentElement!, 'Alex', 'photo');
    expect(part('avatar')).toContainElement(screen.getByTestId('photo'));
    expect(part('primary')).toBe(screen.getByRole('button', { name: 'Alex' }));
    expect(part('remove')).toBe(screen.getByRole('button', { name: 'Remove Alex' }));
  });
});

describe('Chip token sets', () => {
  it("puts an app's token set after each chip's own", () => {
    render(
      <>
        <AssistChip data-tokens="app-reaction">Assist</AssistChip>
        <SuggestionChip data-tokens="app-reaction">Suggestion</SuggestionChip>
        <FilterChip data-tokens="app-reaction">Filter</FilterChip>
        <FilterChip data-tokens="app-reaction" onRemove={() => {}}>
          Removable
        </FilterChip>
        <InputChip data-tokens="app-reaction md-comp-input-chip" onPress={() => {}}>
          Input
        </InputChip>
      </>,
    );
    const root = (name: string) =>
      screen.getByRole('button', { name }).closest('[data-tokens]') as HTMLElement;
    expect(root('Assist')).toHaveAttribute('data-tokens', 'md-comp-assist-chip app-reaction');
    expect(root('Suggestion')).toHaveAttribute(
      'data-tokens',
      'md-comp-suggestion-chip app-reaction',
    );
    expect(root('Filter')).toHaveAttribute('data-tokens', 'md-comp-filter-chip app-reaction');
    // On the container, which reads the filter chip's tokens, not on the toggle inside it.
    expect(root('Removable')).toHaveAttribute('data-tokens', 'md-comp-filter-chip app-reaction');
    expect(root('Removable')).not.toBe(screen.getByRole('button', { name: 'Removable' }));
    expect(root('Input')).toHaveAttribute('data-tokens', 'md-comp-input-chip app-reaction');
  });

  it("keeps the chip's token values and the app's own variables on one root", () => {
    const appSet = defineComponentTokens({
      name: 'wm-reaction-summary',
      tokens: {
        'chip-container': { value: color('secondary-container'), description: 'Container.' },
        'chip-corner': { value: corner('small'), description: 'Corners.' },
      },
    });
    const style = document.createElement('style');
    // A computed custom property has its `var()`s replaced, so the system tokens need values.
    const system =
      ':root { --md-sys-shape-corner-small: 8px; --md-sys-color-secondary-container: teal; }';
    style.textContent = [
      system,
      componentTokensCss(assistChipTokenSet),
      componentTokensCss(appSet),
    ].join('\n');
    document.head.append(style);
    try {
      render(
        <AssistChip
          data-tokens="wm-reaction-summary"
          style={{ '--wm-reaction-summary-chip-corner': '4px' } as CSSProperties}
        >
          Like
        </AssistChip>,
      );
      const computed = getComputedStyle(screen.getByRole('button', { name: 'Like' }));
      const value = (name: string) => computed.getPropertyValue(name).trim();
      // The core's set still resolves on the root, so the chip keeps its own styles.
      expect(value('--_md-comp-assist-chip-container-shape')).toBe('8px');
      // And the app's set resolves beside it, with the app's override.
      expect(value('--_wm-reaction-summary-chip-container')).toBe('teal');
      expect(value('--_wm-reaction-summary-chip-corner')).toBe('4px');
      expect(value('--wm-reaction-summary-chip-corner')).toBe('4px');
    } finally {
      style.remove();
    }
  });
});
