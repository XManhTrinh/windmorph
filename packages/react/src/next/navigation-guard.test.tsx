import { act, fireEvent, render as renderPage, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NextLink from 'next/link.js';
import { RouterContext } from 'next/dist/shared/lib/router-context.shared-runtime.js';
import { StrictMode, useState, type ComponentProps, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from '../components/button/Button';
import { Card } from '../components/card/Card';
import { List, ListItem } from '../components/list/List';
import { Menu, MenuItem, MenuTrigger } from '../components/menu/Menu';
import { LinkProvider } from '../primitives/link-element';
import { NextRouterProvider } from './NextRouterProvider';
import { useGuardedNavigate, useNavigationGuard, type NavigationAttempt } from './navigation-guard';

const push = vi.fn();
const replace = vi.fn();
vi.mock('next/navigation.js', () => ({ useRouter: () => ({ push, replace }) }));
// As in the App Router, where this hook finds no router. `next/link` itself is the real one: outside
// a bundler it is the Pages Router's, which navigates with the router from the context below.
vi.mock('next/compat/router.js', () => ({ useRouter: () => null }));

/** What `next/link` navigates with, told apart from the router that code uses. */
const linkPush = vi.fn();
const linkReplace = vi.fn();
const linkRouter = {
  push: linkPush,
  replace: linkReplace,
  prefetch: () => Promise.resolve(),
} as unknown as ComponentProps<typeof RouterContext>['value'];

const render = (ui: ReactElement) =>
  renderPage(ui, {
    wrapper: ({ children }) => <RouterContext value={linkRouter}>{children}</RouterContext>,
  });

afterEach(() => {
  for (const mock of [push, replace, linkPush, linkReplace]) mock.mockClear();
});

function Form({ dirty, onAttempt }: { dirty: boolean; onAttempt: NavigationAttempt }) {
  useNavigationGuard({ when: dirty, onAttempt });
  const navigate = useGuardedNavigate();
  return (
    <>
      <Button href="/elsewhere">Leave</Button>
      <Button onPress={() => navigate('/after-save')}>Continue</Button>
    </>
  );
}

const leave = () => fireEvent.click(screen.getByRole('link', { name: 'Leave' }));

describe('navigation guard', () => {
  it('lets links navigate when no guard is active', () => {
    render(
      <NextRouterProvider>
        <Form dirty={false} onAttempt={vi.fn()} />
      </NextRouterProvider>,
    );
    leave();
    expect(linkPush).toHaveBeenCalledOnce();
    expect(linkPush.mock.calls[0]?.[0]).toBe('/elsewhere');
    expect(push).not.toHaveBeenCalled();
  });

  it('asks instead while a guard is active, and proceed() navigates', () => {
    let proceed: (() => void) | undefined;
    const onAttempt = vi.fn((next: () => void) => {
      proceed = next;
    });
    render(
      <NextRouterProvider>
        <Form dirty onAttempt={onAttempt} />
      </NextRouterProvider>,
    );
    leave();
    expect(onAttempt).toHaveBeenCalledOnce();
    expect(linkPush).not.toHaveBeenCalled();
    act(() => proceed?.());
    expect(linkPush).toHaveBeenCalledOnce();
    expect(onAttempt).toHaveBeenCalledOnce();
  });

  it('checks navigation in code too', () => {
    const onAttempt = vi.fn();
    render(
      <NextRouterProvider>
        <Form dirty onAttempt={onAttempt} />
      </NextRouterProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(onAttempt).toHaveBeenCalledOnce();
    expect(push).not.toHaveBeenCalled();
  });

  it('stops asking once the changes are saved, and after unmounting', () => {
    const onAttempt = vi.fn();
    const { rerender, unmount } = render(
      <NextRouterProvider>
        <Form dirty onAttempt={onAttempt} />
      </NextRouterProvider>,
    );
    rerender(
      <NextRouterProvider>
        <Form dirty={false} onAttempt={onAttempt} />
      </NextRouterProvider>,
    );
    leave();
    expect(onAttempt).not.toHaveBeenCalled();
    expect(linkPush).toHaveBeenCalledOnce();
    unmount();
  });

  it('lets the most recent active guard decide', () => {
    const outer = vi.fn();
    const inner = vi.fn();
    function Nested() {
      const [open] = useState(true);
      useNavigationGuard({ when: open, onAttempt: inner });
      return null;
    }
    render(
      <NextRouterProvider>
        <Form dirty onAttempt={outer} />
        <Nested />
      </NextRouterProvider>,
    );
    leave();
    expect(inner).toHaveBeenCalledOnce();
    expect(outer).not.toHaveBeenCalled();
  });

  it('asks the browser before reload or close only while active', () => {
    const { rerender } = render(
      <NextRouterProvider>
        <Form dirty onAttempt={vi.fn()} />
      </NextRouterProvider>,
    );
    const guarded = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(guarded);
    expect(guarded.defaultPrevented).toBe(true);
    rerender(
      <NextRouterProvider>
        <Form dirty={false} onAttempt={vi.fn()} />
      </NextRouterProvider>,
    );
    const free = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(free);
    expect(free.defaultPrevented).toBe(false);
  });
});

describe('links under a guard', () => {
  function Guard({ onAttempt }: { onAttempt: NavigationAttempt }) {
    useNavigationGuard({ when: true, onAttempt });
    return null;
  }

  it("navigates with the link's own options after proceed(), running its handlers once", () => {
    let proceed: (() => void) | undefined;
    const onAttempt = vi.fn((next: () => void) => {
      proceed = next;
    });
    const onPress = vi.fn();
    const onClick = vi.fn();
    const onNavigate = vi.fn();
    const around = vi.fn();
    render(
      <NextRouterProvider>
        <Guard onAttempt={onAttempt} />
        <div onClick={around}>
          <Card
            onPress={onPress}
            render={
              <NextLink
                href="/trips"
                replace
                scroll={false}
                onClick={onClick}
                onNavigate={onNavigate}
              />
            }
          >
            Trips
          </Card>
        </div>
      </NextRouterProvider>,
    );
    fireEvent.click(screen.getByRole('link', { name: 'Trips' }));
    expect(linkReplace).not.toHaveBeenCalled();
    const heardAround = around.mock.calls.length;
    act(() => proceed?.());
    expect(around).toHaveBeenCalledTimes(heardAround);
    expect(linkReplace).toHaveBeenCalledOnce();
    expect(linkReplace.mock.calls[0]).toEqual(
      expect.arrayContaining(['/trips', expect.objectContaining({ scroll: false })]),
    );
    for (const mock of [onPress, onClick, onNavigate, onAttempt]) {
      expect(mock).toHaveBeenCalledOnce();
    }
  });

  it('navigates once when proceed() is called straight away', () => {
    render(
      <NextRouterProvider>
        <Guard onAttempt={(proceed) => proceed()} />
        <Button href="/trips">Trips</Button>
      </NextRouterProvider>,
    );
    fireEvent.click(screen.getByRole('link', { name: 'Trips' }));
    expect(linkPush).toHaveBeenCalledOnce();
    expect(push).not.toHaveBeenCalled();
  });

  it("isn't asked about a navigation the app stopped", () => {
    const onAttempt = vi.fn();
    render(
      <NextRouterProvider>
        <Guard onAttempt={onAttempt} />
        <Button render={<NextLink href="/trips" onNavigate={(event) => event.preventDefault()} />}>
          Trips
        </Button>
      </NextRouterProvider>,
    );
    fireEvent.click(screen.getByRole('link', { name: 'Trips' }));
    expect(onAttempt).not.toHaveBeenCalled();
    expect(linkPush).not.toHaveBeenCalled();
  });

  it('gets past a link that became pending while the guard was asking', () => {
    let proceed: (() => void) | undefined;
    const page = (pending: boolean) => (
      <NextRouterProvider>
        <Guard
          onAttempt={(next) => {
            proceed = next;
          }}
        />
        <Button href="/trips" pending={pending}>
          Trips
        </Button>
      </NextRouterProvider>
    );
    const { rerender } = render(page(false));
    fireEvent.click(screen.getByRole('link', { name: /Trips/ }));
    rerender(page(true));
    fireEvent.click(screen.getByRole('link', { name: /Trips/ }));
    expect(linkPush).not.toHaveBeenCalled();
    act(() => proceed?.());
    expect(linkPush).toHaveBeenCalledOnce();
  });

  it.each([
    ['href', { href: '/trips' }],
    ['render', { render: <NextLink href="/trips" replace /> }],
  ])("follows a closed menu's link given by %s", async (form, link) => {
    let proceed: (() => void) | undefined;
    const onAttempt = vi.fn((next: () => void) => {
      proceed = next;
    });
    render(
      <StrictMode>
        <NextRouterProvider>
          <Guard onAttempt={onAttempt} />
          <MenuTrigger>
            <Button>More</Button>
            <Menu aria-label="More">
              <MenuItem key="trips" {...link}>
                Trips
              </MenuItem>
            </Menu>
          </MenuTrigger>
        </NextRouterProvider>
      </StrictMode>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Trips' }));
    expect(onAttempt).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument(), {
      timeout: 5000,
    });
    act(() => proceed?.());
    expect(form === 'href' ? linkPush : linkReplace).toHaveBeenCalledOnce();
    expect(push).not.toHaveBeenCalled();
    // The copy it was pressed on is gone.
    expect(document.querySelector('a')).toBeNull();
  });

  // An app's wrapper that takes only the props it knows, and no ref.
  const Wrapper = ({
    href,
    children,
    className,
    onClick,
    onNavigate,
  }: Pick<ComponentProps<typeof NextLink>, 'children' | 'className' | 'onClick' | 'onNavigate'> & {
    href: string;
  }) => (
    <NextLink href={href} className={className} onClick={onClick} onNavigate={onNavigate}>
      {children}
    </NextLink>
  );

  it('asks for links drawn by a LinkProvider inside it too', () => {
    const onAttempt = vi.fn();
    render(
      <NextRouterProvider>
        <Guard onAttempt={onAttempt} />
        <LinkProvider component={NextLink}>
          <Button href="/trips">Trips</Button>
        </LinkProvider>
      </NextRouterProvider>,
    );
    fireEvent.click(screen.getByRole('link', { name: 'Trips' }));
    expect(onAttempt).toHaveBeenCalledOnce();
    expect(linkPush).not.toHaveBeenCalled();
  });

  it("runs the app's capture handler once, and goes to the address where its link doesn't", () => {
    let proceed: (() => void) | undefined;
    let closed = false;
    const onClickCapture = vi.fn();
    const Gate = ({ onClick, ...props }: ComponentProps<typeof NextLink>) => (
      <NextLink
        {...props}
        onClick={(event) => {
          onClick?.(event);
          if (closed) event.preventDefault();
        }}
      />
    );
    render(
      <NextRouterProvider>
        <Guard
          onAttempt={(next) => {
            proceed = next;
          }}
        />
        <Button render={<Gate href="/trips" onClickCapture={onClickCapture} />}>Trips</Button>
      </NextRouterProvider>,
    );
    fireEvent.click(screen.getByRole('link', { name: 'Trips' }));
    closed = true;
    act(() => proceed?.());
    expect(onClickCapture).toHaveBeenCalledOnce();
    expect(linkPush).not.toHaveBeenCalled();
    expect(push).toHaveBeenCalledExactlyOnceWith(`${window.location.origin}/trips`);
  });

  it("gives a plain element none of the router's props", () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <NextRouterProvider>
        <Button render={<a href="/trips" />}>Trips</Button>
      </NextRouterProvider>,
    );
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it('goes where the link led when it was pressed, though it leads elsewhere by now', () => {
    let proceed: (() => void) | undefined;
    const page = (href: string) => (
      <NextRouterProvider>
        <Guard
          onAttempt={(next) => {
            proceed = next;
          }}
        />
        <Button href={href}>Next</Button>
      </NextRouterProvider>
    );
    const { rerender } = render(page('/one'));
    fireEvent.click(screen.getByRole('link', { name: 'Next' }));
    rerender(page('/two'));
    act(() => proceed?.());
    expect(push).toHaveBeenCalledExactlyOnceWith(`${window.location.origin}/one`);
    expect(linkPush).not.toHaveBeenCalled();
  });

  it('follows a new element of a wrapper that drops the ref', () => {
    let proceed: (() => void) | undefined;
    const Wrapper = ({ ref: _ref, href, ...props }: ComponentProps<typeof NextLink>) => (
      <NextLink {...props} key={String(href)} href={href} />
    );
    const page = (href: string) => (
      <NextRouterProvider link={Wrapper}>
        <Guard
          onAttempt={(next) => {
            proceed = next;
          }}
        />
        <Button href={href}>Next</Button>
      </NextRouterProvider>
    );
    const { rerender } = render(page('/one'));
    fireEvent.click(screen.getByRole('link', { name: 'Next' }));
    rerender(page('/two'));
    fireEvent.click(screen.getByRole('link', { name: 'Next' }));
    act(() => proceed?.());
    expect(linkPush.mock.calls.map(([href]) => href as string)).toEqual(['/two']);
    expect(push).not.toHaveBeenCalled();
  });

  it('follows a link whose wrapper drops the ref', () => {
    let proceed: (() => void) | undefined;
    render(
      <NextRouterProvider>
        <Guard
          onAttempt={(next) => {
            proceed = next;
          }}
        />
        <Button render={<Wrapper href="/trips" />}>Trips</Button>
      </NextRouterProvider>,
    );
    fireEvent.click(screen.getByRole('link', { name: 'Trips' }));
    act(() => proceed?.());
    expect(linkPush).toHaveBeenCalledOnce();
    expect(push).not.toHaveBeenCalled();
  });

  it("goes to the address of a closed menu's link whose wrapper drops the ref", async () => {
    let proceed: (() => void) | undefined;
    render(
      <NextRouterProvider>
        <Guard
          onAttempt={(next) => {
            proceed = next;
          }}
        />
        <MenuTrigger>
          <Button>More</Button>
          <Menu aria-label="More">
            <MenuItem key="trips" render={<Wrapper href="/trips" />}>
              Trips
            </MenuItem>
          </Menu>
        </MenuTrigger>
      </NextRouterProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    fireEvent.click(await screen.findByText('Trips'));
    await vi.waitFor(() => expect(screen.queryByText('Trips')).not.toBeInTheDocument());
    act(() => proceed?.());
    expect(push).toHaveBeenCalledExactlyOnceWith(`${window.location.origin}/trips`);
  });

  it('goes to the address of a link disabled meanwhile, running its handlers once', () => {
    let proceed: (() => void) | undefined;
    const onClick = vi.fn();
    const page = (disabled: boolean) => (
      <NextRouterProvider>
        <Guard
          onAttempt={(next) => {
            proceed = next;
          }}
        />
        <Button href="/trips" disabled={disabled} onClick={onClick}>
          Trips
        </Button>
      </NextRouterProvider>
    );
    const { rerender } = render(page(false));
    fireEvent.click(screen.getByRole('link', { name: 'Trips' }));
    rerender(page(true));
    act(() => proceed?.());
    expect(onClick).toHaveBeenCalledOnce();
    expect(push).toHaveBeenCalledExactlyOnceWith(`${window.location.origin}/trips`);
  });

  it("goes to the link's address once the link and what held it have gone", () => {
    let proceed: (() => void) | undefined;
    const page = (shown: boolean) => (
      <NextRouterProvider>
        <Guard
          onAttempt={(next) => {
            proceed = next;
          }}
        />
        {shown && <Button href="/trips">Trips</Button>}
      </NextRouterProvider>
    );
    const { rerender } = render(page(true));
    fireEvent.click(screen.getByRole('link', { name: 'Trips' }));
    rerender(page(false));
    act(() => proceed?.());
    expect(push).toHaveBeenCalledExactlyOnceWith(`${window.location.origin}/trips`);
  });

  it("asks about an interactive list's row, which the router opens", async () => {
    const onAttempt = vi.fn((proceed: () => void) => proceed());
    render(
      <NextRouterProvider>
        <Guard onAttempt={onAttempt} />
        <List aria-label="Pages" onAction={() => {}}>
          <ListItem key="trips" href="/trips">
            Trips
          </ListItem>
        </List>
      </NextRouterProvider>,
    );
    await userEvent.click(screen.getByRole('row', { name: 'Trips' }));
    expect(onAttempt).toHaveBeenCalledOnce();
    expect(push).toHaveBeenCalledExactlyOnceWith('/trips');
  });

  it("passes the router's options on from code", () => {
    function Code() {
      const navigate = useGuardedNavigate();
      return (
        <>
          <Button onPress={() => navigate('/a', { scroll: false })}>Push</Button>
          <Button onPress={() => navigate('/b', { replace: true, scroll: false })}>Replace</Button>
        </>
      );
    }
    render(
      <NextRouterProvider>
        <Code />
      </NextRouterProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Push' }));
    fireEvent.click(screen.getByRole('button', { name: 'Replace' }));
    expect(push).toHaveBeenCalledExactlyOnceWith('/a', { scroll: false });
    expect(replace).toHaveBeenCalledExactlyOnceWith('/b', { scroll: false });
  });

  it('takes a link whose addresses are checked by type, as with typed routes', () => {
    const TypedLink = ({
      href,
      ...props
    }: Omit<ComponentProps<'a'>, 'href'> & { href: `/trips/${string}` }) => (
      <NextLink {...props} href={href} />
    );
    render(
      <NextRouterProvider link={TypedLink}>
        <Button href="/trips/1">Trips</Button>
      </NextRouterProvider>,
    );
    expect(screen.getByRole('link', { name: 'Trips' })).toHaveAttribute('href', '/trips/1');
  });

  it("draws links with the app's own link given in link", () => {
    const AppLink = ({ href, ...props }: ComponentProps<'a'>) => (
      <NextLink {...props} href={`/fr${href}`} />
    );
    render(
      <NextRouterProvider link={AppLink}>
        <Button href="/trips">Trips</Button>
      </NextRouterProvider>,
    );
    expect(screen.getByRole('link', { name: 'Trips' })).toHaveAttribute('href', '/fr/trips');
  });
});

// For the links `next/link` doesn't draw; it writes both by itself.
describe('NextRouterProvider basePath', () => {
  it("shows the base path in a link's address and leaves navigation to the router", () => {
    render(
      <NextRouterProvider basePath="/docs/">
        <LinkProvider component={null}>
          <Button href="/guides/theming">Theming</Button>
          <Button href="#main">Skip</Button>
          <Button href="https://example.com/a">Elsewhere</Button>
        </LinkProvider>
      </NextRouterProvider>,
    );
    expect(screen.getByRole('link', { name: 'Theming' })).toHaveAttribute(
      'href',
      '/docs/guides/theming',
    );
    // A fragment and a full URL aren't paths on this site.
    expect(screen.getByRole('link', { name: 'Skip' })).toHaveAttribute('href', '#main');
    expect(screen.getByRole('link', { name: 'Elsewhere' })).toHaveAttribute(
      'href',
      'https://example.com/a',
    );
    // Next's router adds the base path itself.
    fireEvent.click(screen.getByRole('link', { name: 'Theming' }));
    expect(push).toHaveBeenCalledWith('/guides/theming');
  });

  it("writes a path's end as Next's Link does", () => {
    const { rerender } = render(
      <NextRouterProvider basePath="/docs">
        <LinkProvider component={null}>
          <Button href="/">Home</Button>
          <Button href="/guides/?tab=code#top">Guides</Button>
          <Button href="/report.pdf">Report</Button>
        </LinkProvider>
      </NextRouterProvider>,
    );
    const href = (name: string) => screen.getByRole('link', { name }).getAttribute('href');
    // Without `trailingSlash`, Next removes the slash at a path's end, the base path's too.
    expect([href('Home'), href('Guides'), href('Report')]).toEqual([
      '/docs',
      '/docs/guides?tab=code#top',
      '/docs/report.pdf',
    ]);
    rerender(
      <NextRouterProvider basePath="/docs" trailingSlash>
        <LinkProvider component={null}>
          <Button href="/">Home</Button>
          <Button href="/guides?tab=code#top">Guides</Button>
          <Button href="/report.pdf">Report</Button>
        </LinkProvider>
      </NextRouterProvider>,
    );
    // With it, every path on the site ends in one, before its query, but a file's name doesn't.
    expect([href('Home'), href('Guides'), href('Report')]).toEqual([
      '/docs/',
      '/docs/guides/?tab=code#top',
      '/docs/report.pdf',
    ]);
    rerender(
      <NextRouterProvider trailingSlash>
        <LinkProvider component={null}>
          <Button href="/">Home</Button>
          <Button href="/guides">Guides</Button>
          <Button href="#main">Report</Button>
        </LinkProvider>
      </NextRouterProvider>,
    );
    expect([href('Home'), href('Guides'), href('Report')]).toEqual(['/', '/guides/', '#main']);
  });
});
