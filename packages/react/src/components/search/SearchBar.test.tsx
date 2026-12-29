import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../../test/axe';
import { setMediaQueries } from '../../../test/setup';
import { COMPACT_WINDOW } from '../date-picker/use-media-query';
import { IconButton } from '../icon-button/IconButton';
import { SearchAppBar } from './SearchAppBar';
import { SearchBar, type SearchBarView } from './SearchBar';

const Icon = () => <svg viewBox="0 0 24 24" />;

function Controlled(props: {
  view?: SearchBarView;
  onSubmit?: (v: string) => void;
  resultsAnnouncement?: string;
}) {
  const [query, setQuery] = useState('');
  return (
    <SearchBar
      aria-label="Search mail"
      placeholder="Search mail"
      value={query}
      onChange={setQuery}
      onSubmit={props.onSubmit}
      view={props.view}
      resultsAnnouncement={props.resultsAnnouncement}
      leadingIcon={({ expanded, collapse }) =>
        expanded ? <IconButton icon={<Icon />} aria-label="Back" onPress={collapse} /> : <Icon />
      }
      data-testid="search"
    >
      <button type="button">Suggestion one</button>
      <button type="button">Suggestion two</button>
    </SearchBar>
  );
}

describe('SearchBar', () => {
  it('takes a density, or the one around it when left out, its icon buttons keeping their size', () => {
    const bar = (density?: -2) => (
      <SearchBar
        aria-label="Search"
        density={density}
        trailingIcon={<IconButton icon={<Icon />} aria-label="Voice search" />}
        data-testid="search"
      />
    );
    const { rerender } = render(bar());
    const root = screen.getByTestId('search');
    expect(root).not.toHaveAttribute('data-density');
    expect(root).toHaveClass('search-pill-height');
    rerender(bar(-2));
    expect(root).toHaveAttribute('data-density', '-2');
    expect(screen.getByRole('button', { name: 'Voice search' })).toHaveAttribute(
      'data-density',
      '0',
    );
  });

  it('stays 56px in a search app bar unless it has a density of its own', () => {
    const bar = (density?: -2) => (
      <SearchAppBar>
        <SearchBar aria-label="Search" density={density} data-testid="search" />
      </SearchAppBar>
    );
    const { rerender } = render(bar());
    const root = screen.getByTestId('search');
    expect(root).toHaveClass('h-[56px]');
    rerender(bar(-2));
    expect(root).not.toHaveClass('h-[56px]');
    expect(root).toHaveClass('search-pill-height');
  });

  it('lets a consumer height replace the dense one and the margins that go with it', () => {
    render(<SearchBar aria-label="Search" density={-2} className="h-10" data-testid="search" />);
    expect(screen.getByTestId('search')).toHaveClass('h-10');
    expect(screen.getByTestId('search').className).not.toContain('search-pill-height');
  });

  it('renders a 56px pill search field with a placeholder', async () => {
    const { container } = render(<Controlled />);
    const input = screen.getByRole('combobox', { name: 'Search mail' });
    expect(input).toHaveAttribute('aria-haspopup', 'dialog');
    expect(input).toHaveAttribute('placeholder', 'Search mail');
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).toHaveClass('text-body-large', 'placeholder:text-on-surface-variant');
    const field = input.parentElement!;
    // The bar sets the height once; the pill fills it, so a consumer `h-*` resizes both.
    expect(field).toHaveAttribute('data-tokens', 'md-comp-search-bar');
    expect(field).toHaveClass(
      'h-full',
      'rounded-[var(--_md-comp-search-bar-container-shape)]',
      'bg-[var(--_md-comp-search-bar-container-color)]',
    );
    expect(input).toHaveClass('text-[color:var(--_md-comp-search-bar-input-text-color)]');
    expect(screen.getByTestId('search')).toHaveClass(
      'search-pill-height',
      'w-[360px]',
      'max-w-[min(720px,100%)]',
    );
    expect(input.previousElementSibling).toHaveClass(
      'ms-[max(0px,var(--m3-search-lead))]',
      '[--m3-search-lead:4px]',
      'h-[48px]',
      'text-[color:var(--_md-comp-search-bar-leading-icon-color)]',
    );
    expect(await axeViolations(container)).toEqual([]);
  });

  it('keeps the text 4px from the leading and trailing tap targets', () => {
    render(
      <SearchBar
        aria-label="Search"
        leadingIcon={<Icon />}
        trailingIcon={<IconButton icon={<Icon />} aria-label="Voice search" />}
      />,
    );
    expect(screen.getByRole('combobox')).toHaveClass('ps-[4px]', 'pe-[4px]');
  });

  it('pads the input 16px when it has no icons', () => {
    render(<SearchBar aria-label="Search" />);
    expect(screen.getByRole('combobox')).toHaveClass('ps-[16px]', 'pe-[16px]');
  });

  it('expands into a docked dialog on press, with focus in the expanded input', async () => {
    render(<Controlled />);
    await userEvent.click(screen.getByRole('combobox'));
    const dialog = screen.getByRole('dialog', { name: 'Search mail' });
    const expandedInput = screen.getByRole('searchbox', { name: 'Search mail' });
    expect(dialog).toContainElement(expandedInput);
    expect(expandedInput).toHaveFocus();
    expect(screen.getByTestId('search')).toHaveAttribute('data-expanded', 'true');
    const dropdown = screen.getByText('Suggestion one').closest<HTMLElement>('[data-view]')!;
    expect(dropdown).toHaveAttribute('data-tokens', 'md-comp-search-view');
    expect(dropdown).toHaveAttribute('data-view', 'docked');
    expect(dropdown).toHaveClass(
      'rounded-[var(--_md-comp-search-view-docked-container-shape)]',
      'mt-[2px]',
      'bg-[var(--_md-comp-search-view-container-color)]',
      // M3: with the bar, at least 240px and at most 2/3 of the window tall.
      'min-h-[min(182px,calc(66.67dvh-58px))]',
      'max-h-[calc(66.67dvh-58px)]',
    );
    // Its height follows the measured content, so it animates as the results change.
    expect(dropdown).toHaveClass(
      'h-[clamp(min(182px,calc(66.67dvh_-_58px)),var(--m3-search-content-height),calc(66.67dvh_-_58px))]',
    );
    expect(dropdown.style.getPropertyValue('--m3-search-content-height')).toBe('0px');
    // The focused field widens by 12px on each side, morphing from the bar's own bounds as
    // the progress runs, and never past them on the way back (floored at 0).
    const panel = dialog;
    expect(panel).toHaveClass(
      '[--m3-search-p:max(0,var(--m3-search-progress))]',
      'motion-safe:starting:[--m3-search-progress:0]',
      'motion-safe:data-exiting:[--m3-search-progress:0]',
      'left-[calc(var(--m3-search-left)_+_var(--m3-search-p)_*_var(--m3-search-dx))]',
      'w-[calc(var(--m3-search-width)_+_var(--m3-search-p)_*_var(--m3-search-dw))]',
    );
    expect(panel.style.getPropertyValue('--m3-search-dw')).toBe('24px');
    // Typing into the expanded input updates the query; ↓ moves focus into the content.
    await userEvent.type(expandedInput, 'ab');
    expect(expandedInput).toHaveValue('ab');
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: 'Suggestion one' })).toHaveFocus();
  });

  // While it leaves, the invisible view must not take presses meant for the bar.
  it('lets presses through the leaving docked view', async () => {
    render(<Controlled view="docked" />);
    await userEvent.click(screen.getByRole('combobox'));
    const dialog = screen.getByRole('dialog', { name: 'Search mail' });
    const dropdown = screen.getByText('Suggestion one').closest<HTMLElement>('[data-view]')!;
    await userEvent.keyboard('{Escape}');
    for (const part of [dialog, dropdown, dialog.parentElement!]) {
      expect(part).toHaveAttribute('data-exiting', 'true');
      expect(part).toHaveClass('data-exiting:pointer-events-none');
    }
  });

  // The bar is live again while the view leaves: a press or typing reopens it from there.
  it('reopens from a press or typing on the bar while the view leaves', async () => {
    const onSubmit = vi.fn();
    render(<Controlled view="docked" onSubmit={onSubmit} />);
    const bar = screen.getByRole('combobox');
    await userEvent.click(bar);
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { hidden: true })).toHaveAttribute('data-exiting', 'true');
    await userEvent.click(bar);
    const dialog = screen.getByRole('dialog', { name: 'Search mail' });
    expect(dialog).not.toHaveAttribute('data-exiting');
    expect(screen.getByRole('searchbox')).toHaveFocus();

    await userEvent.keyboard('{Escape}');
    expect(dialog).toHaveAttribute('data-exiting', 'true');
    // Focus is back on the bar as the view starts leaving, so typing reaches it.
    expect(bar).toHaveFocus();
    await userEvent.keyboard('a');
    expect(dialog).not.toHaveAttribute('data-exiting');
    expect(screen.getByRole('searchbox')).toHaveFocus();
    expect(screen.getByRole('searchbox')).toHaveValue('a');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  // Opened by an app's shortcut, the view hands focus back to what had it, not to the bar.
  it('returns focus to what had it when an app opened the view', async () => {
    function Shortcut() {
      const [expanded, setExpanded] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setExpanded(true)}>
            Open search
          </button>
          <SearchBar aria-label="Search mail" expanded={expanded} onExpandedChange={setExpanded} />
        </>
      );
    }
    render(<Shortcut />);
    const opener = screen.getByRole('button', { name: 'Open search' });
    await userEvent.click(opener);
    expect(screen.getByRole('searchbox')).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { hidden: true })).toHaveAttribute('data-exiting', 'true');
    expect(opener).toHaveFocus();
  });

  it('opens a 56px docked field centred on a shorter bar', async () => {
    render(<SearchBar aria-label="Search" className="h-[48px]" data-testid="search" />);
    const bar = screen.getByTestId('search');
    vi.spyOn(bar, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 200, 360, 48));
    await userEvent.click(screen.getByRole('combobox'));
    const dialog = screen.getByRole('dialog');
    // M3: the focused search bar container is 56dp tall, whatever the collapsed height; it
    // grows there from the bar's 48px, 4px up so it stays centred on the bar.
    expect(screen.getByRole('searchbox').parentElement!.parentElement).toHaveClass(
      'h-[calc(var(--m3-search-height)_+_var(--m3-search-p)_*_var(--m3-search-dh))]',
    );
    expect(dialog.style.getPropertyValue('--m3-search-top')).toBe('200px');
    expect(dialog.style.getPropertyValue('--m3-search-height')).toBe('48px');
    expect(dialog.style.getPropertyValue('--m3-search-dh')).toBe('8px');
    expect(dialog.style.getPropertyValue('--m3-search-dy')).toBe('-4px');
  });

  it('expands as the user types or presses ↓, and submits with Enter', async () => {
    const onSubmit = vi.fn();
    render(<Controlled onSubmit={onSubmit} />);
    const input = screen.getByRole('combobox');
    act(() => input.focus());
    fireEvent.change(input, { target: { value: 'c' } });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    const expanded = screen.getByRole('searchbox');
    expect(expanded).toHaveValue('c');
    await userEvent.keyboard('{Enter}');
    expect(onSubmit).toHaveBeenCalledWith('c');
    // M3: the query stays visible but not focused; focus moves to the results.
    expect(expanded).not.toHaveFocus();
    expect(expanded).toHaveValue('c');
    expect(screen.getByText('Suggestion one').closest('[data-view]')).toHaveFocus();
  });

  it('opens on Enter in the collapsed bar instead of submitting', async () => {
    const onSubmit = vi.fn();
    render(<Controlled onSubmit={onSubmit} />);
    const input = screen.getByRole('combobox');
    act(() => input.focus());
    await userEvent.keyboard('{Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('searchbox')).toHaveFocus();
    // The key still down: its repeat lands on the view's field, and submits nothing.
    fireEvent.keyDown(screen.getByRole('searchbox'), { key: 'Enter', repeat: true });
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter}');
    expect(onSubmit).toHaveBeenCalledWith('');
  });

  // An input method's keys pick a word: `isComposing`, or in Safari, whose last key comes after the
  // composition's end, the key code 229 alone.
  describe.each([
    ['composing', { isComposing: true }],
    ['ending a composition in Safari', { keyCode: 229 }],
  ])('with an input method %s', (_, composing) => {
    it('opens nothing on Enter or ↓ in the bar', () => {
      render(<Controlled />);
      const input = screen.getByRole('combobox');
      act(() => input.focus());
      expect(fireEvent.keyDown(input, { key: 'ArrowDown', ...composing })).toBe(true);
      expect(fireEvent.keyDown(input, { key: 'Enter', ...composing })).toBe(true);
      expect(input).toHaveAttribute('aria-expanded', 'false');
    });

    it('leaves Enter and ↓ to it in the view', async () => {
      const onSubmit = vi.fn();
      render(<Controlled onSubmit={onSubmit} />);
      await userEvent.click(screen.getByRole('combobox'));
      const box = screen.getByRole('searchbox');
      expect(fireEvent.keyDown(box, { key: 'ArrowDown', ...composing })).toBe(true);
      expect(fireEvent.keyDown(box, { key: 'Enter', ...composing })).toBe(true);
      expect(box).toHaveFocus();
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  it('opens once a composition ends, not on its first letter', async () => {
    render(<Controlled />);
    const input = screen.getByRole('combobox');
    act(() => input.focus());
    const type = (value: string) =>
      fireEvent.input(input, { target: { value }, isComposing: true });
    fireEvent.compositionStart(input);
    type('に');
    type('にほ');
    expect(input).toHaveValue('にほ');
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).toHaveFocus();
    fireEvent.compositionEnd(input);
    // The next one begins at once (Korean, a syllable at a time): not yet.
    fireEvent.compositionStart(input);
    type('にほん');
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(input).toHaveAttribute('aria-expanded', 'false');
    fireEvent.compositionEnd(input);
    await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'true'));
    expect(screen.getByRole('searchbox')).toHaveValue('にほん');
  });

  it('stays closed when a composition is cancelled, or ends as focus leaves', async () => {
    render(<Controlled />);
    const input = screen.getByRole('combobox');
    act(() => input.focus());
    fireEvent.compositionStart(input);
    fireEvent.input(input, { target: { value: 'に' }, isComposing: true });
    fireEvent.input(input, { target: { value: '' }, isComposing: true });
    fireEvent.compositionEnd(input);
    fireEvent.compositionStart(input);
    fireEvent.input(input, { target: { value: 'に' }, isComposing: true });
    fireEvent.compositionEnd(input);
    act(() => input.blur());
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('goes with ↓ to the first suggestion that shows, and leaves it to the browser with a modifier', async () => {
    render(<Controlled />);
    const bar = screen.getByRole('combobox');
    act(() => bar.focus());
    expect(fireEvent.keyDown(bar, { key: 'ArrowDown', metaKey: true })).toBe(true);
    expect(bar).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(bar);
    const box = screen.getByRole('searchbox');
    // The caret goes to the end of the text on a Mac.
    expect(fireEvent.keyDown(box, { key: 'ArrowDown', metaKey: true })).toBe(true);
    expect(box).toHaveFocus();
    // jsdom has no layout: `display: none`, as from a responsive class.
    screen.getByRole('button', { name: 'Suggestion one' }).checkVisibility = () => false;
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: 'Suggestion two' })).toHaveFocus();
  });

  it('announces the results politely while the view is open', async () => {
    const { rerender } = render(<Controlled resultsAnnouncement="2 suggestions" />);
    await userEvent.click(screen.getByRole('combobox'));
    const status = screen.getByRole('status');
    expect(status).toHaveClass('sr-only');
    await vi.waitFor(() => expect(status).toHaveTextContent('2 suggestions'));
    rerender(<Controlled resultsAnnouncement="No results" />);
    await vi.waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('No results'));
  });

  it('holds two trailing icon buttons, or an avatar at 30px', () => {
    render(
      <SearchBar
        aria-label="Search"
        trailingIcon={
          <>
            <IconButton icon={<Icon />} aria-label="Voice search" />
            <IconButton icon={<Icon />} aria-label="Clear" />
          </>
        }
      />,
    );
    const trailing = screen.getByRole('button', { name: 'Clear' }).parentElement!;
    expect(trailing).toContainElement(screen.getByRole('button', { name: 'Voice search' }));
    expect(trailing).toHaveClass(
      'min-w-[calc(48px+min(0px,var(--m3-search-inset,4px)))]',
      'h-[48px]',
      '[&>img]:size-[30px]',
    );
    expect(trailing).not.toHaveClass('size-[48px]');
  });

  it('makes its icon buttons standard', () => {
    render(
      <SearchBar
        aria-label="Search"
        trailingIcon={<IconButton icon={<Icon />} aria-label="Voice search" />}
      />,
    );
    expect(screen.getByRole('button', { name: 'Voice search' })).toHaveClass('bg-transparent');
  });

  it('centres the text while collapsed on request', () => {
    render(<SearchBar aria-label="Search" textAlign="center" />);
    expect(screen.getByRole('combobox')).toHaveClass('text-center');
  });

  it('opens full screen and collapses from the leading back button', async () => {
    render(<Controlled view="full-screen" />);
    await userEvent.click(screen.getByRole('combobox'));
    const dialog = screen.getByRole('dialog');
    // M3 Expressive's contained style: a `surface-container-low` view, and the field keeps
    // its filled pill, 16px from each side.
    expect(dialog).toHaveAttribute('data-tokens', 'md-comp-search-view');
    expect(dialog).toHaveAttribute('data-view', 'full-screen');
    expect(dialog).toHaveClass(
      'fixed',
      'inset-0',
      'bg-[var(--_md-comp-search-view-container-color)]',
    );
    const field = screen.getByRole('searchbox').parentElement!;
    expect(field).toHaveAttribute('data-tokens', 'md-comp-search-bar');
    expect(field).toHaveClass(
      'bg-[var(--_md-comp-search-bar-container-color)]',
      'rounded-[var(--_md-comp-search-bar-container-shape)]',
    );
    // It moves and grows from the bar to 16px from each side, 8px down, 56px tall.
    expect(field.parentElement).toHaveClass(
      'start-[calc(var(--m3-search-start)_+_var(--m3-search-p)_*_(16px_-_var(--m3-search-start)))]',
      'w-[calc(var(--m3-search-width)_+_var(--m3-search-p)_*_(100%_-_32px_-_var(--m3-search-width)))]',
      'h-[calc(var(--m3-search-height)_+_var(--m3-search-p)_*_(56px_-_var(--m3-search-height)))]',
    );
    // Compose clamps the full-screen progress to 0..1, so nothing overshoots.
    expect(dialog).toHaveClass('[--m3-search-p:clamp(0,var(--m3-search-progress),1)]');
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByTestId('search')).not.toHaveAttribute('data-expanded');
  });

  it('by default opens full screen on compact windows and docked on larger ones', async () => {
    setMediaQueries({ [COMPACT_WINDOW]: true });
    render(<Controlled />);
    const bar = screen.getByTestId('search');
    // M3: "Full-screen layout: Default for compact breakpoints".
    expect(bar).toHaveAttribute('data-view', 'full-screen');
    await userEvent.click(screen.getByRole('combobox'));
    expect(screen.getByRole('dialog')).toHaveClass('fixed', 'inset-0');
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    // Docked from the medium window class up ("Best for medium and expanded windows").
    act(() => setMediaQueries({ [COMPACT_WINDOW]: false }));
    expect(bar).toHaveAttribute('data-view', 'docked');
  });

  it('keeps an explicit view whatever the window', () => {
    setMediaQueries({ [COMPACT_WINDOW]: true });
    render(<Controlled view="docked" />);
    expect(screen.getByTestId('search')).toHaveAttribute('data-view', 'docked');
  });

  it('follows controlled expansion', async () => {
    const onExpandedChange = vi.fn();
    const { rerender } = render(
      <SearchBar aria-label="Search" expanded={false} onExpandedChange={onExpandedChange} />,
    );
    await userEvent.click(screen.getByRole('combobox'));
    expect(onExpandedChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole('dialog')).toBe(null);
    rerender(<SearchBar aria-label="Search" expanded onExpandedChange={onExpandedChange} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(onExpandedChange).toHaveBeenLastCalledWith(false);
  });

  it('passes inputProps to both inputs, keeping its own role, name and state', async () => {
    const onKeyDown = vi.fn();
    const onSubmit = vi.fn();
    render(
      <SearchBar
        aria-label="Search mail"
        onSubmit={onSubmit}
        inputProps={{
          'aria-keyshortcuts': 'Control+K',
          'aria-describedby': 'hint',
          enterKeyHint: 'go',
          autoComplete: 'on',
          spellCheck: true,
          onKeyDown,
          // A consumer can't take over what the bar owns, even past the types.
          ...({ role: 'textbox', 'aria-label': 'Other', type: 'text' } as object),
        }}
      >
        <button type="button">Suggestion</button>
      </SearchBar>,
    );
    const collapsed = screen.getByRole('combobox', { name: 'Search mail' });
    for (const [name, value] of [
      ['aria-keyshortcuts', 'Control+K'],
      ['aria-describedby', 'hint'],
      ['enterkeyhint', 'go'],
      ['autocomplete', 'on'],
      ['spellcheck', 'true'],
      ['type', 'search'],
      ['aria-haspopup', 'dialog'],
    ] as const) {
      expect(collapsed).toHaveAttribute(name, value);
    }
    act(() => collapsed.focus());
    await userEvent.keyboard('{ArrowDown}');
    // The consumer's handler runs and the bar still expands.
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(collapsed).toHaveAttribute('aria-expanded', 'true');
    const expanded = screen.getByRole('searchbox', { name: 'Search mail' });
    expect(expanded).toHaveAttribute('aria-keyshortcuts', 'Control+K');
    expect(expanded).toHaveAttribute('enterkeyhint', 'go');
    expect(expanded).toHaveAttribute('type', 'search');
    await userEvent.keyboard('x{Enter}');
    expect(onKeyDown).toHaveBeenCalledTimes(3);
    expect(onSubmit).toHaveBeenCalledWith('x');
  });

  it('defaults the inputs to the search keyboard action, with no autocomplete', () => {
    render(<SearchBar aria-label="Search" />);
    const input = screen.getByRole('combobox');
    expect(input).toHaveAttribute('enterkeyhint', 'search');
    expect(input).toHaveAttribute('autocomplete', 'off');
    expect(input).toHaveAttribute('spellcheck', 'false');
  });

  it('requires a name in its types', () => {
    // @ts-expect-error aria-label or aria-labelledby is required
    const unnamed = <SearchBar placeholder="Search" />;
    expect(unnamed).toBeTruthy();
  });
});

describe('SearchAppBar', () => {
  it('lays out navigation, a full-width search bar and actions', async () => {
    const { container } = render(
      <SearchAppBar
        data-testid="bar"
        navigationIcon={<IconButton icon={<Icon />} aria-label="Menu" />}
        actions={<IconButton icon={<Icon />} aria-label="Account" />}
      >
        <SearchBar aria-label="Search" data-testid="search" />
      </SearchAppBar>,
    );
    const bar = screen.getByTestId('bar');
    expect(bar.tagName).toBe('HEADER');
    expect(bar).toHaveAttribute('data-tokens', 'md-comp-app-bar');
    expect(bar).toHaveClass(
      'min-h-[64px]',
      'bg-[var(--_md-comp-app-bar-container-color)]',
      'data-scrolled:bg-[var(--_md-comp-app-bar-on-scroll-container-color)]',
    );
    // M3: it fills the free space up to 312px, then half of it.
    expect(screen.getByTestId('search')).toHaveClass('w-[max(min(100%,312px),50%)]');
    // The search container is `surface-container` in an app bar.
    expect(screen.getByRole('combobox').parentElement).toHaveClass('bg-surface-container');
    expect(screen.getByTestId('search').parentElement).toHaveClass(
      'flex-1',
      'justify-center',
      'ps-[8px]',
      'pt-[4px]',
    );
    expect(screen.getByRole('button', { name: 'Menu' }).parentElement).toHaveClass('ps-[8px]');
    expect(screen.getByRole('button', { name: 'Account' }).parentElement).toHaveClass(
      'pe-[8px]',
      'text-[color:var(--_md-comp-app-bar-trailing-icon-color)]',
    );
    expect(await axeViolations(container)).toEqual([]);
  });

  it('opens its icon buttons’ tooltips below them (M3: in an app bar, below the element)', async () => {
    render(
      <SearchAppBar navigationIcon={<IconButton icon={<Icon />} aria-label="Menu" />}>
        <SearchBar aria-label="Search" />
      </SearchAppBar>,
    );
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveFocus();
    expect(await screen.findByRole('tooltip')).toHaveAttribute('data-placement', 'bottom');
  });

  it('raises the search bar colour once content scrolls under it', async () => {
    render(
      <SearchAppBar data-testid="bar" scrollBehavior="pinned">
        <SearchBar aria-label="Search" />
      </SearchAppBar>,
    );
    const bar = screen.getByTestId('bar');
    expect(bar).toHaveClass('sticky');
    window.scrollY = 20;
    window.dispatchEvent(new Event('scroll'));
    await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
    expect(bar).toHaveAttribute('data-scrolled', 'true');
    expect(screen.getByRole('combobox').parentElement).toHaveClass('bg-surface-container-highest');
    window.scrollY = 0;
  });
});
