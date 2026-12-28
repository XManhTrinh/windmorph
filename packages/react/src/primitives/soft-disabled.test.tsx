import { act, createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ComponentPropsWithRef, type ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe';
import { ButtonGroup } from '../components/button-group/ButtonGroup';
import { Button } from '../components/button/Button';
import { IconButton } from '../components/icon-button/IconButton';
import { Menu, MenuItem } from '../components/menu/Menu';
import { MenuTrigger } from '../components/menu/menu-trigger';
import { DockedToolbar } from '../components/toolbar/Toolbar';
import { RichTooltip, RichTooltipTrigger, Tooltip } from '../components/tooltip/Tooltip';
import { TooltipTrigger } from '../components/tooltip/tooltip-trigger';
import { ButtonBase } from './ButtonBase';
import { LinkProvider } from './link-element';

const Icon = () => <svg viewBox="0 0 24 24" />;
const AppLink = (props: ComponentPropsWithRef<'a'>) => <a data-app-link="" {...props} />;
const button = (name?: string) => screen.getByRole('button', name ? { name } : undefined);

describe('softDisabled', () => {
  const handlers = { onPress: vi.fn(), onPressStart: vi.fn(), onClick: vi.fn() };
  const change = vi.fn();
  it.each<[string, ReactElement]>([
    [
      'a Button',
      <Button {...handlers} softDisabled>
        Save
      </Button>,
    ],
    ['an IconButton', <IconButton {...handlers} softDisabled aria-label="Save" icon={<Icon />} />],
    [
      'a toggle',
      <Button {...handlers} softDisabled toggle onSelectedChange={change}>
        Save
      </Button>,
    ],
    [
      'a toggle in a selection',
      <ButtonGroup selectionMode="multiple" onSelectionChange={change}>
        <Button {...handlers} softDisabled toggle value="save">
          Save
        </Button>
      </ButtonGroup>,
    ],
    [
      'a div',
      <ButtonBase {...handlers} softDisabled as="div">
        Save
      </ButtonBase>,
    ],
    [
      'a link',
      <Button {...handlers} softDisabled href="#trips">
        Save
      </Button>,
    ],
  ])(
    '%s looks disabled and does nothing, but keeps its tab stop and focus ring',
    async (name, ui) => {
      vi.clearAllMocks();
      render(ui);
      const element = screen.getByRole(name === 'a link' ? 'link' : 'button', { name: 'Save' });
      await userEvent.tab();
      expect(element).toHaveFocus();
      expect(element).toHaveAttribute('data-focus-visible');
      expect(element).toHaveAttribute('aria-disabled', 'true');
      expect(element).toHaveAttribute('data-disabled');
      expect(element).not.toHaveAttribute('disabled');
      await userEvent.keyboard('{Enter}[Space]');
      await userEvent.click(element);
      for (const call of [...Object.values(handlers), change]) expect(call).not.toHaveBeenCalled();
      expect(element).not.toHaveAttribute('data-hovered');
      expect(element).not.toHaveAttribute('data-pressed');
      expect(element).toHaveFocus();
    },
  );

  it('gives way to disabled, its own or its group’s', () => {
    render(
      <>
        <Button disabled softDisabled>
          Own
        </Button>
        <ButtonGroup disabled selectionMode="single">
          <Button softDisabled>Action</Button>
          <Button softDisabled toggle value="a">
            Choice
          </Button>
        </ButtonGroup>
        <Button disabled softDisabled href="/trips">
          Link
        </Button>
      </>,
    );
    expect(button('Own')).toBeDisabled();
    expect(button('Action')).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Choice' })).toBeDisabled();
    expect(screen.getByRole('link')).not.toHaveAttribute('tabindex');
  });

  it('keeps focus as it turns on and off', () => {
    const { rerender } = render(<Button>Save</Button>);
    act(() => button().focus());
    rerender(<Button softDisabled>Save</Button>);
    expect(button()).toHaveFocus();
    rerender(<Button>Save</Button>);
    expect(button()).toHaveFocus();
    expect(button()).not.toHaveAttribute('aria-disabled');
  });

  it('submits and resets no form: not by a click, nor by Enter in a field', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const fields = (softDisabled: boolean) => (
      <form onSubmit={onSubmit}>
        <input aria-label="Name" />
        <Button type="submit" softDisabled={softDisabled}>
          Save
        </Button>
        <Button type="reset" softDisabled={softDisabled}>
          Clear
        </Button>
        <button type="submit">Save a copy</button>
      </form>
    );
    const { rerender } = render(fields(true));
    await userEvent.type(screen.getByRole('textbox'), 'Sam{Enter}');
    await userEvent.click(button('Save'));
    await userEvent.click(button('Clear'));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox')).toHaveValue('Sam');
    // As with a disabled button, the form's other ways to submit still work.
    await userEvent.click(button('Save a copy'));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    rerender(fields(false));
    await userEvent.type(screen.getByRole('textbox'), '{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it.each(['softDisabled', 'pending'])(
    'keeps a press from a pressable element around it: %s',
    async (held) => {
      const onPress = vi.fn();
      const onClick = vi.fn();
      render(
        <div onClick={onClick}>
          <ButtonBase as="div" onPress={onPress} aria-label="Card">
            <Button {...{ [held]: true }} aria-label="Save">
              Save
            </Button>
          </ButtonBase>
        </div>,
      );
      const save = screen.getByRole('button', { name: /^Save/ });
      await userEvent.click(save);
      expect(save).toHaveFocus();
      await userEvent.keyboard('{Enter}[Space]');
      expect(onClick).not.toHaveBeenCalled();
      expect(onPress).not.toHaveBeenCalled();
    },
  );

  it('shows its tooltip and keeps its description, on hover and focus', async () => {
    render(
      <>
        <TooltipTrigger>
          <Button softDisabled aria-describedby="why">
            Save
          </Button>
          <Tooltip>Name the trip first</Tooltip>
        </TooltipTrigger>
        <span id="why">No name</span>
        <IconButton softDisabled aria-label="Share" icon={<Icon />} />
      </>,
    );
    await userEvent.tab();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Name the trip first');
    expect(button('Save')).toHaveAccessibleDescription(/No name/);
    // Its keys do nothing, so the tooltip that says why stays.
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    await userEvent.tab();
    await waitFor(() => expect(screen.getByRole('tooltip')).toHaveTextContent('Share'));
  });

  describe('a press', () => {
    const tip = <Tooltip>Name the trip first</Tooltip>;
    const richTip = <RichTooltip>Name the trip first</RichTooltip>;
    const inPlain = (trigger: ReactElement) => (
      <TooltipTrigger closeDelay={100}>
        {trigger}
        {tip}
      </TooltipTrigger>
    );
    const inRich = (trigger: ReactElement) => (
      <RichTooltipTrigger closeDelay={100}>
        {trigger}
        {richTip}
      </RichTooltipTrigger>
    );
    const cases: [string, (held: object) => ReactElement][] = [
      ['a tooltip', (held) => inPlain(<Button {...held}>Save</Button>)],
      ['a rich tooltip', (held) => inRich(<Button {...held}>Save</Button>)],
      ['a toggle', (held) => inPlain(<Button {...held} toggle children="Save" />)],
      ['a link', (held) => inPlain(<Button {...held} href="#save" children="Save" />)],
      ['an icon button', (held) => <IconButton {...held} aria-label="Save" icon={<Icon />} />],
    ];
    const trigger = () => screen.queryByRole('link') ?? button('Save');
    const isShown = (tooltip: Element) =>
      tooltip.isConnected && !tooltip.hasAttribute('data-exiting');
    async function hover() {
      fireEvent.pointerMove(document.body);
      await userEvent.hover(trigger());
      return screen.findByRole('tooltip');
    }

    it.each(cases)(
      'keeps %s while it does nothing, until the pointer leaves',
      async (name, draw) => {
        const { rerender } = render(draw({ softDisabled: true }));
        const shown = await hover();
        await userEvent.click(trigger());
        await userEvent.click(trigger());
        expect(isShown(shown)).toBe(true);
        await userEvent.unhover(trigger());
        await waitFor(() => expect(screen.queryByRole('tooltip')).toBe(null), { timeout: 3000 });
        // One that acts still closes it at once.
        if (name === 'a link') return;
        rerender(draw({}));
        const acting = await hover();
        await userEvent.click(trigger());
        expect(isShown(acting)).toBe(false);
      },
    );

    it('keeps the tooltip of a pending button too', async () => {
      render(inPlain(<Button pending>Save</Button>));
      fireEvent.pointerMove(document.body);
      const pending = screen.getByRole('button');
      await userEvent.hover(pending);
      const shown = await screen.findByRole('tooltip');
      await userEvent.click(pending);
      expect(isShown(shown)).toBe(true);
    });

    it('still opens it under a held finger', () => {
      vi.useFakeTimers();
      try {
        render(inPlain(<Button softDisabled>Save</Button>));
        const touch = { pointerType: 'touch', pointerId: 1, button: 0 };
        fireEvent.pointerDown(button(), touch);
        act(() => vi.advanceTimersByTime(600));
        expect(screen.getByRole('tooltip')).toBeInTheDocument();
      } finally {
        vi.useRealTimers();
      }
    });
  });

  it.each(['softDisabled', 'pending'])('opens no menu: %s', async (held) => {
    const onKeyDown = vi.fn();
    render(
      <MenuTrigger>
        <IconButton {...{ [held]: true }} onKeyDown={onKeyDown} aria-label="More" icon={<Icon />} />
        <Menu>
          <MenuItem key="copy">Copy</MenuItem>
        </Menu>
      </MenuTrigger>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{Enter}[Space]{ArrowDown}{ArrowUp}');
    await userEvent.click(button());
    expect(screen.queryByRole('menu')).toBe(null);
    expect(onKeyDown).toHaveBeenCalled();
  });

  describe('a link', () => {
    const links: [string, (softDisabled: boolean) => ReactElement][] = [
      [
        'href',
        (softDisabled) => (
          <Button softDisabled={softDisabled} href="#trips">
            Trips
          </Button>
        ),
      ],
      [
        'render',
        (softDisabled) => (
          <Button softDisabled={softDisabled} render={<AppLink href="#trips" />}>
            Trips
          </Button>
        ),
      ],
      [
        'LinkProvider',
        (softDisabled) => (
          <LinkProvider component={AppLink}>
            <Button softDisabled={softDisabled} href="#trips">
              Trips
            </Button>
          </LinkProvider>
        ),
      ],
    ];
    it.each(links)('goes nowhere, however it is pressed (%s)', (_, ui) => {
      render(ui(true));
      const link = screen.getByRole('link', { name: 'Trips' });
      // No address: nothing for a middle click, "Open in new tab" or a router's prefetch.
      expect(link).not.toHaveAttribute('href');
      expect(link).not.toHaveAttribute('data-app-link');
      for (const init of [{}, { ctrlKey: true }, { metaKey: true }, { shiftKey: true }]) {
        const click = createEvent.click(link, init);
        fireEvent(link, click);
        expect(click.defaultPrevented).toBe(true);
      }
    });

    it.each(links)('keeps focus as it turns on and off (%s)', (_, ui) => {
      const { rerender } = render(ui(false));
      const link = () => screen.getByRole('link', { name: 'Trips' });
      act(() => link().focus());
      rerender(ui(true));
      expect(link()).toHaveFocus();
      rerender(ui(false));
      expect(link()).toHaveFocus();
      expect(link()).toHaveAttribute('href', '#trips');
    });
  });

  it('is reached by a toolbar’s arrow keys', async () => {
    render(
      <DockedToolbar aria-label="Format">
        <Button>Bold</Button>
        <Button softDisabled>Italic</Button>
        <Button disabled>Underline</Button>
        <Button>Link</Button>
      </DockedToolbar>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    expect(button('Italic')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(button('Link')).toHaveFocus();
  });

  it('in a single selection is reached by the arrow keys, not chosen', async () => {
    function Group({ first }: { first: string }) {
      const [keys, setKeys] = useState(new Set([first]));
      return (
        <ButtonGroup
          aria-label="View"
          selectionMode="single"
          selectedKeys={keys}
          onSelectionChange={(next) => setKeys(next as Set<string>)}
        >
          {['Day', 'Week', 'Month'].map((name) => (
            <Button key={name} toggle value={name} softDisabled={name === 'Week'}>
              {name}
            </Button>
          ))}
        </ButtonGroup>
      );
    }
    const radio = (name: string) => screen.getByRole('radio', { name });
    const { unmount } = render(<Group first="Day" />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    expect(radio('Week')).toHaveFocus();
    expect(radio('Day')).toBeChecked();
    await userEvent.keyboard('{ArrowRight}');
    expect(radio('Month')).toBeChecked();
    unmount();
    // The chosen one, soft-disabled, is still where Tab enters.
    render(<Group first="Week" />);
    await userEvent.tab();
    expect(radio('Week')).toHaveFocus();
    expect(radio('Week')).toBeChecked();
  });

  it('has no axe violations', async () => {
    const { container } = render(
      <>
        <Button softDisabled>Save</Button>
        <Button softDisabled href="/trips">
          Trips
        </Button>
        <Button softDisabled toggle defaultSelected>
          Starred
        </Button>
        <IconButton softDisabled aria-label="Share" icon={<Icon />} />
        <Button softDisabled pending>
          Send
        </Button>
      </>,
    );
    expect(await axeViolations(container)).toEqual([]);
  });
});
