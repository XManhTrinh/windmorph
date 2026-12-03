import { Guarded, LinkMenus, Links } from '../links';

export default function GuardedLinksPage() {
  return (
    <main className="flex flex-col gap-6 p-4">
      <Guarded>
        <LinkMenus />
        <Links />
      </Guarded>
    </main>
  );
}
