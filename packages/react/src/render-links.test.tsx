import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Activity,
  createRef,
  lazy,
  StrictMode,
  Suspense,
  type ComponentProps,
  type MouseEvent,
  type ReactElement,
} from 'react';
import { RouterProvider } from 'react-aria';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { exportedComponents } from '../test/exported-components';
import {
  AssistChip,
  Button,
  Card,
  Carousel,
  ExtendedFab,
  Fab,
  FabMenu,
  FabMenuItem,
  FloatingToolbar,
  IconButton,
  LinkProvider,
  List,
  ListItem,
  Menu,
  MenuItem,
  MenuTrigger,
  NavigationBar,
  NavigationBarItem,
  NavigationRail,
  NavigationRailItem,
  SplitButton,
  ToolbarFab,
  Tooltip,
  TooltipTrigger,
} from './index';
import { ButtonBase, LinkElement, useLinkElement } from './primitives';

/**
 * Every component that can be a link, in both forms: the app's own link in `render`, and `href`
 * drawn by a `LinkProvider`'s component. The app's link navigates, once per press, and the
 * library adds the look and the press.
 */

const go = vi.fn();
const reactAriaGo = vi.fn();

/** An app's router link, as routers write theirs: its address in `to`, its own `replace`. */
function RouterLink({
  to,
  replace = false,
  onClick,
  ...props
}: Omit<ComponentProps<'a'>, 'href'> & { to: string; replace?: boolean }) {
  return (
    <a
      {...props}
      href={`/base${to}`}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event);
        if (event.defaultPrevented || event.metaKey || props.target === '_blank') return;
        event.preventDefault();
        go(to, replace);
      }}
    />
  );
}

const AppLink = ({ href = '', ...props }: ComponentProps<'a'>) => (
  <RouterLink to={href} {...props} />
);

beforeEach(() => {
  // jsdom has no navigation: a click nobody took is only noise here.
  document.addEventListener('click', preventAtTheEnd);
});
afterEach(() => {
  document.removeEventListener('click', preventAtTheEnd);
  go.mockClear();
  reactAriaGo.mockClear();
});
function preventAtTheEnd(event: Event) {
  event.preventDefault();
}

const Icon = () => <svg viewBox="0 0 24 24" />;

type LinkProps = { href: string } | { render: ReactElement };

interface LinkCase {
  ui: (link: LinkProps) => ReactElement;
  /** The button that opens what holds the link. */
  opener?: string;
  role?: 'menuitem';
}

const cases: Record<string, LinkCase> = {
  Button: { ui: (link) => <Button {...link}>Trips</Button> },
  IconButton: { ui: (link) => <IconButton {...link} icon={<Icon />} aria-label="Trips" /> },
  Fab: { ui: (link) => <Fab {...link} icon={<Icon />} aria-label="Trips" /> },
  ExtendedFab: { ui: (link) => <ExtendedFab {...link}>Trips</ExtendedFab> },
  ToolbarFab: {
    ui: (link) => (
      <FloatingToolbar
        aria-label="Tools"
        fab={<ToolbarFab {...link} icon={<Icon />} aria-label="Trips" />}
      >
        <IconButton icon={<Icon />} aria-label="Pen" />
      </FloatingToolbar>
    ),
  },
  Card: { ui: (link) => <Card {...link}>Trips</Card> },
  AssistChip: { ui: (link) => <AssistChip {...link}>Trips</AssistChip> },
  NavigationBarItem: {
    ui: (link) => (
      <NavigationBar aria-label="Main">
        <NavigationBarItem {...link} icon={<Icon />}>
          Trips
        </NavigationBarItem>
      </NavigationBar>
    ),
  },
  NavigationRailItem: {
    ui: (link) => (
      <NavigationRail aria-label="Main">
        <NavigationRailItem {...link} icon={<Icon />}>
          Trips
        </NavigationRailItem>
      </NavigationRail>
    ),
  },
  SplitButton: {
    ui: (link) => (
      <SplitButton
        {...link}
        menu={
          <Menu aria-label="More">
            <MenuItem key="later">Later</MenuItem>
          </Menu>
        }
      >
        Trips
      </SplitButton>
    ),
  },
  FabMenuItem: {
    ui: (link) => (
      <FabMenu icon={<Icon />} aria-label="Open">
        <FabMenuItem icon={<Icon />} {...link}>
          Trips
        </FabMenuItem>
      </FabMenu>
    ),
    opener: 'Open',
  },
  'FabMenuItem in a menu': {
    ui: (link) => (
      <FabMenu icon={<Icon />} aria-label="Open" presentation="menu">
        <FabMenuItem icon={<Icon />} {...link}>
          Trips
        </FabMenuItem>
      </FabMenu>
    ),
    opener: 'Open',
    role: 'menuitem',
  },
  MenuItem: {
    ui: (link) => (
      <MenuTrigger>
        <Button>Open</Button>
        <Menu aria-label="Places">
          <MenuItem key="trips" {...link}>
            Trips
          </MenuItem>
        </Menu>
      </MenuTrigger>
    ),
    opener: 'Open',
    role: 'menuitem',
  },
  ListItem: {
    ui: (link) => (
      <List aria-label="Pages">
        <ListItem key="trips" {...link}>
          Trips
        </ListItem>
      </List>
    ),
  },
  Carousel: {
    ui: (link) => (
      <Carousel
        aria-label="Pages"
        {...('href' in link ? { itemHref: () => link.href } : { itemRender: () => link.render })}
      >
        <div>Trips</div>
      </Carousel>
    ),
  },
};

const forms: [string, () => LinkProps, boolean][] = [
  ['href', () => ({ href: '/trips' }), false],
  ['render', () => ({ render: <RouterLink to="/trips" replace data-own="yes" /> }), true],
];

function renderApp(ui: ReactElement) {
  return render(
    <RouterProvider navigate={reactAriaGo}>
      <LinkProvider component={AppLink}>{ui}</LinkProvider>
    </RouterProvider>,
  );
}

async function findLink({ opener, role }: Pick<LinkCase, 'opener' | 'role'>) {
  if (opener) await userEvent.click(screen.getByRole('button', { name: opener }));
  return screen.findByRole(role ?? 'link', { name: 'Trips' });
}

const runs = Object.entries(cases).flatMap(([name, link]) =>
  forms.map(([form, props, replaces]) => ({ name, form, link, props, replaces })),
);

describe("links drawn by the app's own link", () => {
  it('covers every component that takes an address', () => {
    const covered = new Set(Object.keys(cases));
    // Each is one of the covered components in another place or look.
    const same: Record<string, string> = {
      ButtonBase: 'Button',
      FilterChip: 'AssistChip',
      SuggestionChip: 'AssistChip',
    };
    const missing = exportedComponents()
      .filter(({ props }) => ['href', 'itemHref'].some((name) => props.has(name)))
      .map(({ name }) => name)
      // What the others draw their link with.
      .filter((name) => name !== 'LinkElement')
      .filter((name) => !covered.has(name) && !covered.has(same[name] ?? ''));
    expect(missing).toEqual([]);
    const withoutRender = exportedComponents()
      .filter(
        ({ name, props }) => name !== 'LinkElement' && props.has('href') && !props.has('render'),
      )
      .map(({ name }) => name);
    expect(withoutRender).toEqual([]);
  });

  it.each(runs)(
    '$name with $form is followed once by a click and by Enter',
    async ({ link, props, replaces }) => {
      const { unmount } = renderApp(link.ui(props()));
      const element = await findLink(link);
      expect(element.tagName).toBe('A');
      expect(element).toHaveAttribute('href', '/base/trips');
      if (replaces) expect(element).toHaveAttribute('data-own', 'yes');
      await userEvent.click(element);
      expect(go).toHaveBeenCalledExactlyOnceWith('/trips', replaces);
      expect(reactAriaGo).not.toHaveBeenCalled();
      unmount();

      go.mockClear();
      renderApp(link.ui(props()));
      const again = await findLink(link);
      again.focus();
      await userEvent.keyboard('{Enter}');
      expect(go).toHaveBeenCalledExactlyOnceWith('/trips', replaces);
      expect(reactAriaGo).not.toHaveBeenCalled();
    },
  );

  it('leaves a modified click to the browser', () => {
    renderApp(<Button href="/trips">Trips</Button>);
    fireEvent.click(screen.getByRole('link'), { metaKey: true });
    expect(go).not.toHaveBeenCalled();
    expect(reactAriaGo).not.toHaveBeenCalled();
  });

  it.each(forms)('follows a menu link once by Space with %s, and closes', async (_, props) => {
    for (const selectionMode of ['none', 'single', 'multiple'] as const) {
      go.mockClear();
      const onAction = vi.fn();
      const { unmount } = renderApp(
        <MenuTrigger>
          <Button>Open</Button>
          <Menu aria-label="Places" selectionMode={selectionMode} onAction={onAction}>
            <MenuItem key="trips" {...props()}>
              Trips
            </MenuItem>
          </Menu>
        </MenuTrigger>,
      );
      await userEvent.click(screen.getByRole('button', { name: 'Open' }));
      const item = (await screen.findByText('Trips')).closest('a')!;
      item.focus();
      await userEvent.keyboard('{ >}');
      await userEvent.keyboard('{/ }');
      expect(go).toHaveBeenCalledOnce();
      expect(onAction).toHaveBeenCalledOnce();
      expect(item).not.toHaveAttribute('aria-checked', 'true');
      await vi.waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
      unmount();
    }
  });
});

describe("a link's own props", () => {
  it('merges handlers, classes, styles and refs, the app’s last', async () => {
    const ours = createRef<HTMLAnchorElement>();
    const own = createRef<HTMLAnchorElement>();
    const onPress = vi.fn();
    const onClick = vi.fn();
    const onPointerEnter = vi.fn();
    renderApp(
      <Button
        ref={ours}
        onPress={onPress}
        className="p-1"
        render={
          <RouterLink
            to="/trips"
            ref={own}
            onClick={onClick}
            onPointerEnter={onPointerEnter}
            className="p-2"
            style={{ order: 2 }}
            title="Every trip"
          />
        }
      >
        Trips
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'Trips' });
    expect(ours.current).toBe(link);
    expect(own.current).toBe(link);
    expect(link).toHaveClass('p-2');
    expect(link).not.toHaveClass('p-1');
    expect(link).toHaveStyle({ order: 2 });
    expect(link).toHaveAttribute('title', 'Every trip');
    await userEvent.click(link);
    expect(onPress).toHaveBeenCalledOnce();
    expect(onClick).toHaveBeenCalledOnce();
    expect(onPointerEnter).toHaveBeenCalledOnce();
  });

  it('keeps a class and a style given as functions', () => {
    const StateLink = ({
      className,
      style,
      ...props
    }: Omit<ComponentProps<typeof RouterLink>, 'className' | 'style'> & {
      className?: (state: { isActive: boolean }) => string;
      style?: (state: { isActive: boolean }) => object;
    }) => (
      <RouterLink
        {...props}
        className={className?.({ isActive: true })}
        style={style?.({ isActive: true })}
      />
    );
    renderApp(
      <Button
        className="p-1"
        render={
          <StateLink
            to="/trips"
            className={({ isActive }) => (isActive ? 'p-2' : 'p-3')}
            style={({ isActive }) => ({ order: isActive ? 2 : 3 })}
          />
        }
      >
        Trips
      </Button>,
    );
    expect(screen.getByRole('link')).toHaveClass('p-2');
    expect(screen.getByRole('link')).toHaveStyle({ order: 2 });
  });

  it("doesn't give the link a new ref when the page draws again", () => {
    const own = vi.fn();
    const page = (label: string) => (
      <Button render={<RouterLink to="/trips" ref={own} />}>{label}</Button>
    );
    const { rerender } = render(page('Trips'));
    rerender(page('All trips'));
    expect(own).toHaveBeenCalledOnce();
  });

  it("doesn't give a link with a tooltip a new ref when it is hovered, pressed or drawn again", async () => {
    const own = vi.fn();
    const page = (label: string) => (
      <>
        <IconButton
          render={<RouterLink to="/trips" ref={own} />}
          icon={<Icon />}
          aria-label={label}
        />
        <TooltipTrigger>
          <MenuTrigger>
            <IconButton
              render={<RouterLink to="/cities" ref={own} />}
              icon={<Icon />}
              tooltip={false}
              aria-label="Cities"
            />
            <Menu aria-label="Cities">
              <MenuItem key="1">One</MenuItem>
            </Menu>
          </MenuTrigger>
          <Tooltip>Cities</Tooltip>
        </TooltipTrigger>
      </>
    );
    const { rerender } = render(page('Trips'));
    rerender(page('All trips'));
    const link = screen.getByRole('link', { name: 'All trips' });
    await userEvent.hover(link);
    await userEvent.click(link);
    expect(own).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['Button', (link: ReactElement) => <Button render={link}>Trips</Button>],
    [
      'ListItem',
      (link: ReactElement) => (
        <List aria-label="Pages">
          <ListItem key="trips" render={link}>
            Trips
          </ListItem>
        </List>
      ),
    ],
    [
      'Carousel',
      (link: ReactElement) => (
        <Carousel aria-label="Pages" itemRender={() => link}>
          <div>Trips</div>
        </Carousel>
      ),
    ],
  ])('keeps the place in the Tab order the element has, on a %s', (_, ui) => {
    renderApp(ui(<RouterLink to="/trips" tabIndex={-1} />));
    expect(screen.getByRole('link', { name: 'Trips' })).toHaveAttribute('tabindex', '-1');
  });

  it.each([
    ['none', 'menuitem'],
    ['single', 'menuitemradio'],
    ['multiple', 'menuitemcheckbox'],
  ] as const)('leaves the Tab order of a menu to the menu, selecting %s', async (mode, role) => {
    renderApp(
      <MenuTrigger defaultOpen>
        <Button>Open</Button>
        <Menu aria-label="Places" selectionMode={mode}>
          <MenuItem key="trips" render={<RouterLink to="/trips" tabIndex={5} />}>
            Trips
          </MenuItem>
        </Menu>
      </MenuTrigger>,
    );
    expect(await screen.findByRole(role)).not.toHaveAttribute('tabindex', '5');
  });

  it('keeps the rel of a carousel item’s own link to a new tab', () => {
    renderApp(
      <Carousel
        aria-label="Pages"
        itemTarget="_blank"
        itemRender={(index) => (
          <RouterLink to="/trips" rel={index === 0 ? 'sponsored' : undefined} />
        )}
      >
        <div>Trips</div>
        <div>Stays</div>
      </Carousel>,
    );
    expect(screen.getByRole('link', { name: 'Trips' })).toHaveAttribute('rel', 'sponsored');
    expect(screen.getByRole('link', { name: 'Stays' })).toHaveAttribute(
      'rel',
      'noopener noreferrer',
    );
  });

  it('leaves focus where it is when a carousel that had it is shown again', () => {
    const page = (mode: 'visible' | 'hidden') => (
      <LinkProvider component={AppLink}>
        <Activity mode={mode}>
          <Carousel aria-label="Pages" itemHref={() => '/trips'}>
            <div>Trips</div>
          </Carousel>
        </Activity>
        <input aria-label="Search" />
      </LinkProvider>
    );
    const { rerender } = render(page('visible'));
    act(() => screen.getByRole('link', { name: 'Trips' }).focus());
    rerender(page('hidden'));
    act(() => screen.getByRole('textbox').focus());
    rerender(page('visible'));
    expect(screen.getByRole('textbox')).toHaveFocus();
    // Nor does a page that was left without focus take it.
    act(() => screen.getByRole('textbox').blur());
    rerender(page('hidden'));
    rerender(page('visible'));
    expect(document.body).toHaveFocus();
  });

  it('keeps focus on a carousel item whose link becomes disabled, and back', () => {
    const page = (disabledIndexes: number[]) => (
      <LinkProvider component={AppLink}>
        <Carousel aria-label="Pages" itemHref={() => '/trips'} disabledIndexes={disabledIndexes}>
          <div>Trips</div>
        </Carousel>
      </LinkProvider>
    );
    const { rerender } = render(page([]));
    const link = () => screen.getByRole('link', { name: 'Trips' });
    act(() => link().focus());
    rerender(page([0]));
    expect(link()).toHaveAttribute('aria-disabled', 'true');
    expect(link()).toHaveFocus();
    rerender(page([]));
    expect(link()).toHaveFocus();
  });

  it("adds a new tab's rel for a target on the element", () => {
    renderApp(
      <MenuTrigger defaultOpen>
        <Button>Open</Button>
        <Menu aria-label="Places">
          <MenuItem key="trips" render={<RouterLink to="/trips" target="_blank" />}>
            Trips
          </MenuItem>
        </Menu>
      </MenuTrigger>,
    );
    expect(screen.getByRole('menuitem')).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it.each([false, true])('names an item as its element is named, disabled: %s', (disabled) => {
    const link = <RouterLink to="/trips" aria-label="All trips" />;
    renderApp(
      <>
        <List aria-label="Pages">
          <ListItem key="trips" render={link} disabled={disabled}>
            Trips
          </ListItem>
        </List>
        <MenuTrigger open>
          <Button>Open</Button>
          <Menu aria-label="Pages" disabledKeys={disabled ? ['trips'] : []}>
            <MenuItem key="trips" render={link}>
              Trips
            </MenuItem>
          </Menu>
        </MenuTrigger>
      </>,
    );
    expect(screen.getByRole('menuitem', { name: 'All trips' })).toBeInTheDocument();
    const row = screen.getByRole('link', { name: 'All trips', hidden: true });
    expect(row).not.toHaveAttribute('aria-labelledby');
  });

  it('gives a disabled link its name but no address, and none of the router’s props', () => {
    renderApp(
      <Card disabled render={<RouterLink to="/trips" replace aria-label="All trips" />}>
        Trips
      </Card>,
    );
    const link = screen.getByRole('link', { name: 'All trips' });
    expect(link).not.toHaveAttribute('href');
    expect(link).not.toHaveAttribute('to');
    expect(link).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(link);
    expect(go).not.toHaveBeenCalled();
  });

  it('follows nothing and runs nothing while pending', () => {
    const onClick = vi.fn();
    renderApp(
      <Button pending render={<RouterLink to="/trips" onClick={onClick} />}>
        Trips
      </Button>,
    );
    fireEvent.click(screen.getByRole('link'));
    expect(go).not.toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('a download', () => {
  it.each(['Button', 'ListItem', 'MenuItem'])(
    'by href is the browser’s own link on a %s, never the router’s, which may ask for the file',
    async (name) => {
      const drawn = vi.fn();
      const Watched = (props: ComponentProps<'a'>) => {
        drawn();
        return <AppLink {...props} />;
      };
      const ui: Record<string, ReactElement> = {
        Button: (
          <Button href="/report.csv" download="trips.csv">
            Trips
          </Button>
        ),
        ListItem: (
          <List aria-label="Files">
            <ListItem key="csv" href="/report.csv" download="trips.csv">
              Trips
            </ListItem>
          </List>
        ),
        MenuItem: (
          <MenuTrigger defaultOpen>
            <Button>Open</Button>
            <Menu aria-label="Files">
              <MenuItem key="csv" href="/report.csv" download="trips.csv">
                Trips
              </MenuItem>
            </Menu>
          </MenuTrigger>
        ),
      };
      render(
        <RouterProvider navigate={reactAriaGo} useHref={(href) => `/base${href}`}>
          <LinkProvider component={Watched}>{ui[name]}</LinkProvider>
        </RouterProvider>,
      );
      const link = await screen.findByRole(name === 'MenuItem' ? 'menuitem' : 'link', {
        name: 'Trips',
      });
      expect(link).toHaveAttribute('href', '/base/report.csv');
      expect(link).toHaveAttribute('download', 'trips.csv');
      await userEvent.click(link);
      expect(drawn).not.toHaveBeenCalled();
      expect(reactAriaGo).not.toHaveBeenCalled();
    },
  );
});

describe('what render takes', () => {
  it('counts a condition that failed as not given', () => {
    const none = false as unknown as undefined;
    render(
      <>
        <Button render={none}>Save</Button>
        <Card render={none}>Plain</Card>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('resolves an element a Server Component sent as a lazy one', async () => {
    const element = lazy(() =>
      Promise.resolve({ default: (<RouterLink to="/trips" />) as never }),
    ) as unknown as ReactElement;
    render(
      <StrictMode>
        <Suspense fallback="Loading">
          <Card render={element}>Trips</Card>
        </Suspense>
      </StrictMode>,
    );
    expect(await screen.findByRole('link', { name: 'Trips' })).toHaveAttribute(
      'href',
      '/base/trips',
    );
  });

  it.each([
    ['text', 'Trips'],
    ['a fragment', <></>],
    ['two elements', [<a key="1" href="/1" />, <a key="2" href="/2" />]],
  ])('throws for %s', (_, wrong) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Button render={wrong as ReactElement}>Trips</Button>)).toThrow(
      /render. takes one link element/,
    );
    error.mockRestore();
  });

  it('throws for an address given twice, and on a row that can’t be a link', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const both = { href: '/a', render: <a href="/b" /> } as unknown as { href: string };
    expect(() => render(<Button {...both}>Trips</Button>)).toThrow(/not both/);
    expect(() =>
      render(
        <List aria-label="Pages" onAction={() => {}}>
          <ListItem key="trips" render={<a href="/trips" />}>
            Trips
          </ListItem>
        </List>,
      ),
    ).toThrow(/a row can't be the app's own link/);
    error.mockRestore();
  });

  it('warns about an element the keyboard can’t reach', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<Button render={<span />}>Trips</Button>);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('must draw an <a>'));
    warn.mockRestore();
  });

  it('warns about content in the element, which isn’t drawn', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<IconButton render={<a href="/trips">Trips</a>} icon={<Icon />} aria-label="Trips" />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('has content of its own'));
    warn.mockRestore();
  });

  it('checks the two forms with types', () => {
    // Never drawn: the compiler is the test.
    const typed = () => (
      <>
        {/* @ts-expect-error One of the two. */}
        <ButtonBase href="/trips" render={<a href="/trips" />}>
          Trips
        </ButtonBase>
        <Card href="/trips">Trips</Card>
        <Card render={<a href="/trips" />}>Trips</Card>
        {/* @ts-expect-error One of the two. */}
        <Card href="/trips" render={<a href="/trips" />}>
          Trips
        </Card>
        {/* @ts-expect-error One of the two. */}
        <Button href="/trips" render={<a href="/trips" />}>
          Trips
        </Button>
      </>
    );
    expect(typed).toBeTypeOf('function');
  });
});

describe('a component of the app’s own', () => {
  function Tile({
    download,
    ...options
  }: Parameters<typeof useLinkElement>[0] & { download?: string }) {
    const link = useLinkElement({ ...options, download });
    return (
      <LinkElement link={link} download={download}>
        Trips
      </LinkElement>
    );
  }

  it('has its address with a router link and without, also for a file, and none when disabled', () => {
    const address = () => screen.getByText('Trips').getAttribute('href');
    const { rerender } = render(<Tile href="/trips" />);
    expect(address()).toBe('/trips');
    rerender(<Tile href="/trips" disabled />);
    expect(address()).toBeNull();
    const routed = (ui: ReactElement) => <LinkProvider component={AppLink}>{ui}</LinkProvider>;
    rerender(routed(<Tile href="/trips" />));
    expect(address()).toBe('/base/trips');
    rerender(routed(<Tile href="/trips.csv" download="trips.csv" />));
    expect(address()).toBe('/trips.csv');
  });
});

describe('without a link component', () => {
  it('goes back to the router with null', async () => {
    render(
      <RouterProvider navigate={reactAriaGo}>
        <LinkProvider component={AppLink}>
          <LinkProvider component={null}>
            <Button href="/trips">Trips</Button>
          </LinkProvider>
        </LinkProvider>
      </RouterProvider>,
    );
    await userEvent.click(screen.getByRole('link'));
    expect(reactAriaGo).toHaveBeenCalledExactlyOnceWith('/trips', undefined);
    expect(go).not.toHaveBeenCalled();
  });
});

describe('a menu link pressed with Space', () => {
  it('is followed once where the second press comes as a key with no name, as in Safari', async () => {
    renderMenu();
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    const item = screen.getByRole('menuitem', { name: 'Trips' });
    fireEvent.keyDown(item, { key: ' ' });
    expect(go).toHaveBeenCalledOnce();
    // Safari clicks the link by itself after this one, which jsdom doesn't.
    fireEvent(item, new KeyboardEvent('keydown', { bubbles: true, cancelable: true }));
    fireEvent.click(item);
    expect(go).toHaveBeenCalledOnce();
  });

  it('answers a click that comes without a key or a pointer after it', () => {
    render(
      <LinkProvider component={AppLink}>
        <MenuTrigger open>
          <Button>Open</Button>
          <Menu aria-label="Pages">
            <MenuItem key="trips" href="/trips">
              Trips
            </MenuItem>
          </Menu>
        </MenuTrigger>
      </LinkProvider>,
    );
    const item = screen.getByRole('menuitem', { name: 'Trips' });
    fireEvent.keyDown(item, { key: ' ' });
    fireEvent.keyUp(item, { key: ' ' });
    expect(go).toHaveBeenCalledOnce();
    fireEvent.click(item);
    expect(go).toHaveBeenCalledTimes(2);
  });

  function renderMenu() {
    render(
      <LinkProvider component={AppLink}>
        <MenuTrigger>
          <Button>Open</Button>
          <Menu aria-label="Pages">
            <MenuItem key="trips" href="/trips">
              Trips
            </MenuItem>
          </Menu>
        </MenuTrigger>
      </LinkProvider>,
    );
  }
});

describe('an app with its own RouterProvider inside the links', () => {
  it('opens a row with it, at the address the links show', async () => {
    const localise = (href: string) => `/fr${href}`;
    const navigate = vi.fn();
    render(
      <LinkProvider
        component={({ href = '', ...props }) => <RouterLink to={localise(href)} {...props} />}
      >
        <RouterProvider navigate={navigate} useHref={(href) => `/base${localise(href)}`}>
          <Button href="/trips">Button</Button>
          <List aria-label="Pages" onAction={() => {}}>
            <ListItem key="row" href="/trips">
              Row
            </ListItem>
          </List>
        </RouterProvider>
      </LinkProvider>,
    );
    const button = screen.getByRole('link', { name: 'Button' });
    expect(button).toHaveAttribute('href', '/base/fr/trips');
    await userEvent.click(button);
    expect(go).toHaveBeenCalledExactlyOnceWith('/fr/trips', false);
    expect(navigate).not.toHaveBeenCalled();
    await userEvent.click(screen.getByText('Row'));
    expect(navigate).toHaveBeenCalledOnce();
    expect(navigate.mock.calls[0]![0]).toBe('/trips');
    expect(go).toHaveBeenCalledOnce();
  });
});
