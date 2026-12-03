import { Button, Card, List, ListItem } from '@windmorph/react';
import { NextRouterProvider } from '@windmorph/react/next';
import type { GetServerSideProps } from 'next';
import Link from 'next/link';

interface PagesLinksProps {
  /** Whether the app gives its own `next/link`, which the Pages Router needs for `href`. */
  withLink: boolean;
}

export const getServerSideProps: GetServerSideProps<PagesLinksProps> = ({ query }) =>
  Promise.resolve({ props: { withLink: query.link !== 'none' } });

export default function PagesLinks({ withLink }: PagesLinksProps) {
  return (
    <NextRouterProvider
      link={withLink ? Link : undefined}
      basePath={process.env.NEXT_PUBLIC_BASE_PATH}
      trailingSlash={Boolean(process.env.NEXT_PUBLIC_BASE_PATH)}
    >
      <main className="flex flex-col items-start gap-4 p-4">
        <Link href="/pages-router">plain</Link>
        <Button href="/pages-router">href</Button>
        <Card render={<Link href="/pages-router" />}>render</Card>
        <List aria-label="Pages" onAction={() => {}}>
          <ListItem key="row" href="/pages-router">
            row
          </ListItem>
        </List>
      </main>
    </NextRouterProvider>
  );
}
