'use client';

import {
  Button,
  Card,
  Carousel,
  IconButton,
  List,
  ListItem,
  Menu,
  MenuItem,
  MenuTrigger,
  NavigationBar,
  NavigationBarItem,
  type MenuProps,
} from '@windmorph/react';
import { useNavigationGuard } from '@windmorph/react/next';
import Link, { useLinkStatus } from 'next/link';
import { useState, type ReactElement, type ReactNode } from 'react';

const Icon = () => <svg viewBox="0 0 24 24" />;

/**
 * The address of a slow page, a path of its own for each link, so none is served from another's
 * cache: Next 15 shares what it fetched ahead between addresses that differ only in their query.
 */
export const slow = (from: string) => `/links/slow/${from}`;

function Status() {
  const { pending } = useLinkStatus();
  return <span data-testid="status">{pending ? 'pending' : 'idle'}</span>;
}

/** Every kind of link in both forms, beside a plain `next/link` they must behave as. */
export function Links() {
  return (
    <div className="flex flex-col items-start gap-4">
      <Link href={slow('plain')}>plain</Link>
      <Button href={slow('button-href')}>button-href</Button>
      <Button render={<Link href={slow('button-render')} />}>button-render</Button>
      <Card render={<Link href={{ pathname: slow('card-object'), query: { view: 'map' } }} />}>
        card-object
      </Card>
      <Card href={slow('card-href')}>card-href</Card>
      <IconButton href={slow('icon-href')} icon={<Icon />} aria-label="icon-href" />
      <IconButton
        render={<Link href={slow('icon-render')} />}
        icon={<Icon />}
        aria-label="icon-render"
      />
      <NavigationBar aria-label="Main">
        <NavigationBarItem href={slow('bar-href')} icon={<Icon />}>
          bar-href
        </NavigationBarItem>
        <NavigationBarItem render={<Link href={slow('bar-render')} />} icon={<Icon />}>
          bar-render
        </NavigationBarItem>
      </NavigationBar>
      <List aria-label="Pages">
        <ListItem key="href" href={slow('list-href')}>
          list-href
        </ListItem>
        <ListItem key="render" render={<Link href={slow('list-render')} />}>
          list-render
        </ListItem>
      </List>
      <Carousel
        aria-label="Places"
        className="h-[120px] w-[600px]"
        itemRender={(index) => <Link href={slow(`carousel-${index}`)} />}
      >
        <div>carousel-0</div>
        <div>carousel-1</div>
      </Carousel>
      <Button render={<Link href={slow('no-prefetch')} prefetch={false} />}>no-prefetch</Button>
      <Button render={<Link href={slow('replace')} replace scroll={false} data-unknown="kept" />}>
        replace
      </Button>
      <Button render={<Link href={slow('status')} prefetch={false} />}>
        with <Status />
      </Button>
      <Button href={slow('disabled')} disabled>
        disabled
      </Button>
      <Button href={slow('pending')} pending>
        pending
      </Button>
      <Button href={slow('tab')} target="_blank">
        new-tab
      </Button>
      <Button href={slow('file')} download>
        download
      </Button>
    </div>
  );
}

/** A menu of links, with each kind of selection. */
export function LinkMenus() {
  return (
    <div className="flex gap-4">
      {(['none', 'single', 'multiple'] as const).map((selectionMode) => (
        <LinkMenu key={selectionMode} selectionMode={selectionMode} />
      ))}
    </div>
  );
}

function LinkMenu({ selectionMode = 'none' }: Pick<MenuProps, 'selectionMode'>) {
  return (
    <MenuTrigger>
      <Button>{`Menu ${selectionMode}`}</Button>
      <Menu aria-label={selectionMode} selectionMode={selectionMode}>
        <MenuItem key="href" href={slow(`menu-href-${selectionMode}`)}>
          href
        </MenuItem>
        <MenuItem
          key="render"
          render={<Link href={slow(`menu-render-${selectionMode}`)} scroll={false} />}
        >
          render
        </MenuItem>
      </Menu>
    </MenuTrigger>
  );
}

/** Asks before a link is followed, once the form beside it has changed. */
export function Guarded({ children }: { children: ReactNode }): ReactElement {
  return (
    <>
      <GuardedForm />
      {children}
    </>
  );
}

function GuardedForm() {
  const [dirty, setDirty] = useState(false);
  const [asked, setAsked] = useState(0);
  const [proceed, setProceed] = useState<(() => void) | null>(null);
  useNavigationGuard({
    when: dirty,
    onAttempt: (next) => {
      setAsked((count) => count + 1);
      setProceed(() => next);
    },
  });
  return (
    <form className="flex gap-4">
      <label>
        <input type="checkbox" checked={dirty} onChange={() => setDirty(!dirty)} /> Changed
      </label>
      <output data-testid="asked">{asked}</output>
      <button type="button" onClick={() => proceed?.()}>
        Leave anyway
      </button>
    </form>
  );
}
