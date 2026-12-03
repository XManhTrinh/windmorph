import { LinkMenus, Links } from './links';

export default function LinksPage() {
  return (
    <main className="flex flex-col gap-6 p-4">
      <LinkMenus />
      <Links />
    </main>
  );
}
