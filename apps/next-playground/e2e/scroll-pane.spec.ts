import { expect, test, type BrowserContext, type Locator, type Page } from '@playwright/test';

/**
 * `/scroll-pane/[page]`: a pane that scrolls by itself on the App Router, with
 * `useScrollRestoration` and `useScrollKeys` (see `app/scroll-pane/scroll-pane.tsx`). The
 * window never scrolls there, so the browser restores nothing by itself.
 */
test.describe('A pane that scrolls by itself', () => {
  test('its position comes back on back, forward and reload, and a new page starts at its top', async ({
    page,
  }) => {
    await page.goto('/scroll-pane/one');
    const pane = page.getByTestId('pane');
    const top = () => pane.evaluate((el) => Math.round(el.scrollTop));

    // Down page one, to a link, and follow it.
    const link = pane.getByRole('link', { name: 'To page two from paragraph 36' });
    await link.scrollIntoViewIfNeeded();
    const leftOne = await top();
    expect(leftOne).toBeGreaterThan(300);
    await link.click();
    await expect(pane.getByRole('heading', { name: 'Page two' })).toBeVisible();
    await expect.poll(top).toBe(0);

    await pane.evaluate((el) => el.scrollTo(0, 700));
    await page.goBack();
    await expect(pane.getByRole('heading', { name: 'Page one' })).toBeAttached();
    await expect.poll(top).toBe(leftOne);

    await page.goForward();
    await expect(pane.getByRole('heading', { name: 'Page two' })).toBeAttached();
    await expect.poll(top).toBe(700);

    // The restored position is held while content arrives, until the person scrolls: a wheel
    // lets go at once, where a script's scroll would be put back.
    await pane.hover();
    await page.mouse.wheel(0, 200);
    await expect.poll(top).toBe(900);
    await page.reload();
    await expect.poll(top).toBe(900);
    await pane.hover();
    await page.mouse.wheel(0, 200);
    await expect.poll(top).toBe(1100);
  });

  test('the scroll keys reach it while nothing has focus', async ({ page }) => {
    await page.goto('/scroll-pane/one');
    const pane = page.getByTestId('pane');
    const end = await pane.evaluate((el) => el.scrollHeight - el.clientHeight);
    await page.keyboard.press('End');
    await expect.poll(() => pane.evaluate((el) => el.scrollTop)).toBe(end);
    // Its pages hold links, so it isn't a tab stop of its own.
    await expect(pane).toHaveAttribute('tabindex', '-1');
  });

  test('the hooks follow the pane when a page is laid out without it', async ({ page }) => {
    await page.goto('/scroll-pane/one');
    const pane = page.getByTestId('pane');
    const top = () => pane.evaluate((el) => Math.round(el.scrollTop));

    // To the page laid out without the pane, and back by a link: the pane is a new element.
    await pane.getByRole('link', { name: 'To the plain page from paragraph 39' }).click();
    await expect(page.getByRole('heading', { name: 'Page plain' })).toBeVisible();
    await expect(pane).toHaveCount(0);
    await page.getByRole('link', { name: 'To page one from paragraph 6' }).click();
    await expect(pane.getByRole('heading', { name: 'Page one' })).toBeVisible();
    await expect.poll(top).toBe(0);

    // The scroll keys reach the new pane with nothing focused.
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
    await page.keyboard.press('PageDown');
    await expect.poll(top).toBeGreaterThan(300);
    // The key's scroll is animated: read the position once it has come to rest.
    let scrolled = -1;
    await expect
      .poll(async () => {
        const now = await top();
        const atRest = now === scrolled;
        scrolled = now;
        return atRest;
      })
      .toBe(true);

    // Back to the page without the pane, then back to page one: its position comes back.
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'Page plain' })).toBeVisible();
    await page.goBack();
    await expect(pane.getByRole('heading', { name: 'Page one' })).toBeAttached();
    await expect.poll(top).toBe(scrolled);
  });

  test('the scroll keys start once the pane arrives after a page without it', async ({ page }) => {
    await page.goto('/scroll-pane/plain');
    await page.getByRole('link', { name: 'To page one from paragraph 6' }).click();
    const pane = page.getByTestId('pane');
    await expect(pane.getByRole('heading', { name: 'Page one' })).toBeVisible();
    const end = await pane.evaluate((el) => el.scrollHeight - el.clientHeight);
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
    await page.keyboard.press('End');
    await expect.poll(() => pane.evaluate((el) => el.scrollTop)).toBe(end);
  });

  test('the scroll keys stay with another scroller the person pressed in', async ({ page }) => {
    await page.goto('/scroll-pane/one');
    const pane = page.getByTestId('pane');
    const side = page.getByTestId('side');
    // A press on text in the side panel, which can't take focus: the browser sends the keys
    // there, and the pane doesn't take them.
    await side.getByText('Side note 3', { exact: true }).click();
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
    await page.keyboard.press('PageDown');
    await expect.poll(() => side.evaluate((el) => el.scrollTop)).toBeGreaterThan(100);
    expect(await pane.evaluate((el) => el.scrollTop)).toBe(0);
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  });
});

/**
 * The person acts on the server's page before React has hydrated it, so before the hook runs:
 * the CPU is slowed down to make that happen. How far depends on the machine (this light page
 * needed 60× on a fast laptop, while a CI runner at that rate couldn't load it in 30 seconds),
 * so each try slows it down further than the last.
 */
test.describe('A pane that scrolls by itself, before hydration', () => {
  // Up to five slowed-down loads.
  test.describe.configure({ timeout: 180_000 });

  /** The name React gives the property it marks each hydrated element with (an internal one). */
  const HYDRATED = '__reactFiber';

  /** The CPU slowdown of each try. */
  const RATES = [20, 40, 60, 80, 100];

  /**
   * Runs `attempt` on a new page, each time slower, until one reports that it acted before
   * hydration: a try where hydration came first anyway proves nothing. `slowDown` applies the
   * try's slowdown and `speedUp` ends it.
   */
  async function beforeHydration(
    context: BrowserContext,
    what: string,
    attempt: (
      page: Page,
      slowDown: () => Promise<unknown>,
      speedUp: () => Promise<unknown>,
    ) => Promise<boolean>,
  ) {
    for (const rate of RATES) {
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      const slow = (to: number) => () => cdp.send('Emulation.setCPUThrottlingRate', { rate: to });
      if (await attempt(page, slow(rate), slow(1))) return;
      await page.close();
    }
    // Hydration won every try on this machine: the check proves nothing here, either way. The
    // hook's unit tests (a server page hydrated after an unheard press or scroll) still run.
    test.skip(true, `No ${what} came before hydration, even at ${RATES.at(-1)}× slower.`);
  }

  /**
   * Presses the link where it is, straight away: a locator's click first scrolls it into view
   * and waits for it to stand still over animation frames, all of it slowed down too, which
   * gives hydration the time to finish first (on a CI runner, every try).
   */
  async function pressNow(page: Page, link: Locator) {
    const box = (await link.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  }

  /** Waits until the server's page is laid out, with more than `room` px for the pane to scroll. */
  const laidOut = (pane: Locator, room: number) =>
    pane.evaluate(
      (element, room) =>
        new Promise<void>((resolve) => {
          const check = () =>
            element.scrollHeight - element.clientHeight > room
              ? resolve()
              : requestAnimationFrame(check);
          check();
        }),
      room,
    );

  const kept = (page: Page) => page.evaluate(() => sessionStorage.getItem('windmorph-scroll'));

  /**
   * Keeps page one at `top` for the documents the page loads from now on: set as each one
   * starts, after the hook wrote where the one before was left.
   */
  const keptOnReload = (page: Page, top: number) =>
    page.addInitScript(
      (top) =>
        sessionStorage.setItem('windmorph-scroll', JSON.stringify({ '/scroll-pane/one': top })),
      top,
    );

  /** Notes, in each document the page loads from now on, whether its first press beat hydration. */
  const notePress = (page: Page) =>
    page.addInitScript((mark) => {
      addEventListener(
        'pointerdown',
        () => {
          const pane = document.querySelector('[data-testid="pane"]');
          (window as { pressedEarly?: boolean }).pressedEarly =
            pane !== null && !Object.keys(pane).some((key) => key.startsWith(mark));
        },
        { capture: true, once: true },
      );
    }, HYDRATED);

  /** Marks the document shown: the mark is gone if the page changes by loading a new one. */
  const markDocument = (page: Page) =>
    page.evaluate(() => {
      (window as { sameDocument?: boolean }).sameDocument = true;
    });

  /** Whether the press came before hydration, as its first `pointerdown` noted. */
  const pressedEarly = (page: Page) =>
    page.evaluate(() => (window as { pressedEarly?: boolean }).pressedEarly === true);

  /** Whether the press came before hydration, and the page then changed in the same document. */
  const pressedInPlace = (page: Page) =>
    page.evaluate(() => {
      const marks = window as { pressedEarly?: boolean; sameDocument?: boolean };
      return marks.pressedEarly === true && marks.sameDocument === true;
    });

  test('a page left by a press made then keeps its position', async ({ context }) => {
    // React hydrates and then delivers the press, and the router changes the page in the same
    // document, but the hook wasn't listening yet.
    await beforeHydration(context, 'press', async (page, slowDown, speedUp) => {
      await notePress(page);
      await slowDown();
      await page.goto('/scroll-pane/one', { waitUntil: 'commit' });
      const pane = page.getByTestId('pane');
      const link = pane.getByRole('link', { name: 'To page two from paragraph 36' });
      await laidOut(pane, 300);
      await link.evaluate((element) => element.scrollIntoView({ block: 'center' }));
      await markDocument(page);
      const left = await pane.evaluate((element) => Math.round(element.scrollTop));
      expect(left).toBeGreaterThan(300);
      await pressNow(page, link);
      // Hydration came first: the press proves nothing (and on a reload the restore may have
      // moved the link from under it), so the try is lost.
      if (!(await pressedEarly(page))) return false;
      await expect(pane.getByRole('heading', { name: 'Page two' })).toBeVisible({
        timeout: 60_000,
      });
      await speedUp();
      if (!(await pressedInPlace(page))) return false;
      expect(JSON.parse((await kept(page)) ?? '{}')).toMatchObject({ '/scroll-pane/one': left });
      await page.goBack();
      await expect(pane.getByRole('heading', { name: 'Page one' })).toBeAttached();
      await expect.poll(() => pane.evaluate((element) => Math.round(element.scrollTop))).toBe(left);
      return true;
    });
  });

  test('a link pressed then on a reloaded page is followed', async ({ context }) => {
    // React hydrates inside the press: a restore there would move the page under the pointer
    // before the press ends, and the link would never get its click.
    await beforeHydration(context, 'press on a reload', async (page, slowDown, speedUp) => {
      await page.goto('/scroll-pane/one');
      await keptOnReload(page, 1000);
      await notePress(page);
      await slowDown();
      await page.reload({ waitUntil: 'commit' });
      const pane = page.getByTestId('pane');
      await laidOut(pane, 1000);
      await markDocument(page);
      const link = pane.getByRole('link', { name: 'To page two from paragraph 6' });
      await pressNow(page, link);
      // Hydration came first: the press proves nothing (and on a reload the restore may have
      // moved the link from under it), so the try is lost.
      if (!(await pressedEarly(page))) return false;
      await expect(pane.getByRole('heading', { name: 'Page two' })).toBeVisible({
        timeout: 60_000,
      });
      await speedUp();
      if (!(await pressedInPlace(page))) return false;
      // Page one was left from its top, where the press was.
      expect(JSON.parse((await kept(page)) ?? '{}')).toMatchObject({ '/scroll-pane/one': 0 });
      return true;
    });
  });

  test('a reloaded page scrolled then stays where the person put it', async ({ context }) => {
    // The restore would move the pane to its kept 1000 and hold it there.
    await beforeHydration(context, 'scroll', async (page, slowDown, speedUp) => {
      await page.goto('/scroll-pane/one');
      await keptOnReload(page, 1000);
      await slowDown();
      await page.reload({ waitUntil: 'commit' });
      const pane = page.getByTestId('pane');
      await laidOut(pane, 1000);
      const scrolledEarly = await pane.evaluate((element, mark) => {
        element.scrollTop = 400;
        return !Object.keys(element).some((key) => key.startsWith(mark));
      }, HYDRATED);
      if (!scrolledEarly) return false;
      // Once it runs, the hook keeps the page's position from where the person put it.
      await expect.poll(() => kept(page), { timeout: 60_000 }).toBe('{"/scroll-pane/one":400}');
      await speedUp();
      expect(await pane.evaluate((element) => Math.round(element.scrollTop))).toBe(400);
      return true;
    });
  });
});
