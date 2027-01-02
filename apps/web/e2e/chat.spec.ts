import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// These run against the mock API (NEXT_PUBLIC_USE_MOCK_DATA in the build).

test('starts a conversation and shows the reply', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('link', { name: 'New conversation' }),
  ).toHaveAttribute('aria-current', 'page');

  await page
    .getByRole('textbox', { name: 'Describe what you need help with' })
    .fill('My card was charged twice this month');
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(/\/c\/conversation-/);
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'My card was charged twice this month',
    }),
  ).toBeVisible();
  await expect(page.getByText('Thanks for the details')).toBeVisible();
  await expect(
    page.getByRole('link', { name: /My card was charged twice/ }),
  ).toHaveAttribute('aria-current', 'page');
});

test('starts a conversation from a topic', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: 'Billing & refunds' }).click();

  await expect(
    page.getByRole('heading', { level: 1, name: 'Billing & refunds' }),
  ).toBeVisible();
  await expect(
    page.getByText("I've pulled up your recent invoices"),
  ).toBeVisible();
});

test('never moves a reader who scrolled up while a reply arrives', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 560 });
  await page.goto('/c/duplicate-charge');
  const messages = page.getByRole('region', { name: 'Messages' });
  await expect(
    messages.getByText('escalating this to a specialist'),
  ).toBeVisible();
  const reply = page.getByRole('textbox', { name: 'Reply' });

  // Add enough messages that the thread scrolls.
  for (const text of ['Thanks.', 'One more question about the refund.']) {
    await reply.fill(text);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();
  }

  await reply.fill('And the invoice?');
  await page.keyboard.press('Enter');
  await messages.hover();
  await page.mouse.wheel(0, -2000);

  const jump = page.getByRole('button', { name: /Scroll to latest message/ });
  await expect(jump).toHaveAccessibleName(
    'Reply in progress. Scroll to latest message',
  );
  const scrollTop = () => messages.evaluate((el) => el.scrollTop);
  // Wait for the wheel scroll to finish before noting where the reader is.
  let readingAt = -1;
  await expect
    .poll(async () => {
      const previous = readingAt;
      readingAt = await scrollTop();
      return readingAt === previous;
    })
    .toBe(true);

  // The reply arrives without moving the reader; the spinner becomes an arrow.
  await expect(jump).toHaveAccessibleName('Scroll to latest message');
  expect(await scrollTop()).toBe(readingAt);

  await jump.click();
  await expect(messages.getByText('And the invoice?')).toBeInViewport();
});

test('renames, pins and deletes a conversation from its menu', async ({
  page,
}) => {
  await page.goto('/c/export-pdf');
  const options = (name: string) =>
    page.getByRole('button', { name: `Options for ${name}` });

  await options('Exporting chats to PDF').click();
  await page.getByRole('menuitem', { name: 'Rename' }).click();
  await page.keyboard.type('Exports to CSV');
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Exports to CSV' }),
  ).toBeVisible();
  await expect(options('Exports to CSV')).toBeFocused();

  await options('Exports to CSV').click();
  await page.getByRole('menuitem', { name: 'Pin to top' }).click();
  await expect(
    page
      .getByRole('region', { name: 'Pinned' })
      .getByRole('link', { name: /Exports to CSV/ }),
  ).toBeVisible();

  await options('Exports to CSV').click();
  await page.getByRole('menuitem', { name: 'Delete conversation' }).click();
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused();
  // Check contrast once the dialog has faded in, as the reader sees it.
  await page
    .getByRole('alertdialog')
    .evaluate((dialog) =>
      Promise.all(dialog.getAnimations().map(({ finished }) => finished)),
    );
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);

  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', { name: /Exports to CSV/ })).toHaveCount(
    0,
  );
});

test('reads a suggested article beside the conversation', async ({ page }) => {
  await page.goto('/c/duplicate-charge');
  const panel = page.getByRole('complementary', { name: 'Knowledge base' });

  await panel.getByRole('button', { name: /Why was I charged twice/ }).click();

  await expect(
    panel.getByRole('heading', { level: 2, name: 'Why was I charged twice?' }),
  ).toBeFocused();
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Duplicate charge on March invoice',
    }),
  ).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);

  await panel
    .getByRole('button', { name: 'Back to suggested articles' })
    .click();
  await expect(
    panel.getByRole('button', { name: /Why was I charged twice/ }),
  ).toBeFocused();
});

test('opens a popular article from the new-conversation screen', async ({
  page,
}) => {
  await page.goto('/');

  await page
    .getByRole('region', { name: 'Popular articles' })
    .getByRole('button', { name: /Understanding your invoice/ })
    .click();

  await expect(
    page.getByRole('heading', { level: 2, name: 'Understanding your invoice' }),
  ).toBeFocused();
  await page.getByRole('button', { name: 'Back to popular articles' }).click();
  await expect(
    page.getByRole('complementary', { name: 'Knowledge base' }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: /Understanding your invoice/ }),
  ).toBeFocused();
});

test('shows the hand cursor on everything clickable, not on disabled buttons', async ({
  page,
}) => {
  await page.goto('/c/duplicate-charge');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const cursor = (
    name: string | RegExp,
    role: 'button' | 'menuitem' = 'button',
  ) =>
    page
      .getByRole(role, { name })
      .first()
      .evaluate((element) => getComputedStyle(element).cursor);

  for (const name of [
    /Aram Hagen/,
    /^Options for/,
    'Good reply',
    /Why was I charged twice/,
    'Sidebar',
  ]) {
    expect(await cursor(name)).toBe('pointer');
  }
  expect(await cursor('Send')).toBe('default');

  await page
    .getByRole('button', { name: /^Options for/ })
    .first()
    .click();
  expect(await cursor('Rename', 'menuitem')).toBe('pointer');
});

test('hides the sidebar and keeps New conversation and the account in the header', async ({
  page,
}) => {
  await page.goto('/c/duplicate-charge');
  const sidebar = page.getByRole('navigation', { name: 'Conversations' });
  await expect(sidebar).toBeVisible();

  await page.getByRole('button', { name: 'Sidebar' }).click();

  await expect(sidebar).toBeHidden();
  const account = page.getByRole('button', { name: 'Account: Aram Hagen' });
  await expect(account).toBeVisible();
  // Keyboard, as Next.js's dev-only indicator can sit over the top-right corner.
  await account.focus();
  await page.keyboard.press('Enter');
  const menu = page.getByRole('dialog', { name: 'Account' });
  await expect(menu).toContainText('aram@cove.app');
  await menu.evaluate((el) =>
    Promise.all(el.getAnimations().map(({ finished }) => finished)),
  );
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.keyboard.press('Escape');

  await page.getByRole('link', { name: 'New conversation' }).click();
  await expect(page).toHaveURL('/');
  await page.getByRole('button', { name: 'Sidebar' }).click();
  await expect(sidebar).toBeVisible();
  await expect(account).toBeHidden();
});

test('hides the knowledge base and brings it back with the article open', async ({
  page,
}) => {
  await page.goto('/c/upload-crash');
  const panel = page.getByRole('complementary', { name: 'Knowledge base' });
  await panel.getByRole('button', { name: /Fixing failed uploads/ }).click();
  const toggle = page.getByRole('button', { name: 'Knowledge base' });

  await toggle.click();
  await expect(panel).toBeHidden();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await toggle.click();
  await expect(
    panel.getByRole('heading', { level: 2, name: 'Fixing failed uploads' }),
  ).toBeVisible();
});

test('scrolls only the conversation list, keeping New conversation and the account in place', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto('/');
  const newConversation = page.getByRole('link', { name: 'New conversation' });
  const account = page.getByRole('button', { name: /Aram Hagen/ });
  const list = page.getByRole('region', { name: 'Recent' });
  await expect(list).toBeVisible();
  const before = [
    await newConversation.boundingBox(),
    await account.boundingBox(),
  ];

  await list.hover();
  await page.mouse.wheel(0, 1000);

  await expect
    .poll(() =>
      list.evaluate(
        (element) => element.closest('[data-slot="sidebar-list"]')?.scrollTop,
      ),
    )
    .toBeGreaterThan(0);
  expect([
    await newConversation.boundingBox(),
    await account.boundingBox(),
  ]).toEqual(before);
});

test('keeps the knowledge base title in place while its articles scroll', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto('/c/duplicate-charge');
  const title = page.getByRole('heading', { level: 2, name: 'Knowledge base' });
  await expect(title).toBeVisible();
  const before = await title.boundingBox();
  const articles = page.getByRole('button', {
    name: /Why was I charged twice/,
  });

  await articles.hover();
  await page.mouse.wheel(0, 600);

  await expect
    .poll(() =>
      articles.evaluate(
        (element) =>
          element.closest('[data-slot="knowledge-base-body"]')?.scrollTop,
      ),
    )
    .toBeGreaterThan(0);
  expect(await title.boundingBox()).toEqual(before);
});

test('streams a reply word by word, and Stop keeps what was written', async ({
  page,
}) => {
  await page.goto('/c/export-pdf');
  const reply = page.getByRole('textbox', { name: 'Reply' });
  const streaming = page.locator('[data-streaming]');

  await reply.fill('And to PDF?');
  await reply.press('Enter');
  // Typing dots first, then the words arrive a few at a time.
  await expect(streaming).toBeVisible();
  await expect(streaming).toContainText('Happy to');
  const early = (await streaming.textContent())?.length ?? 0;
  await expect
    .poll(async () => (await streaming.textContent())?.length ?? 0)
    .toBeGreaterThan(early);
  await expect(streaming).toBeHidden();
  await expect(
    page.getByRole('button', { name: 'Good reply' }).last(),
  ).toBeVisible();

  await reply.fill('One more thing');
  await reply.press('Enter');
  await expect(streaming).toContainText('Happy to help');
  await page.getByRole('button', { name: 'Stop reply' }).click();

  await expect(streaming).toBeHidden();
  const stopped = page.locator('[data-slot=message-bubble]').last();
  await expect(stopped).toContainText('Happy to help');
  await expect(stopped).not.toContainText('locked out?');
  await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`says when a reply failed, and tries again, in ${colorScheme} mode`, async ({
    page,
  }) => {
    // The mock API always replies, so the first reply request fails here.
    await page.addInitScript(() => {
      const fetchForReal = window.fetch.bind(window);
      let failures = 1;
      window.fetch = (input, init) => {
        if (String(input).endsWith('/reply') && failures-- > 0) {
          return Promise.resolve(
            new Response(
              'event: error\ndata: {"error":"Cove couldn’t reply just now."}\n\n',
              { headers: { 'Content-Type': 'text/event-stream' } },
            ),
          );
        }
        return fetchForReal(input, init);
      };
    });
    await page.emulateMedia({ colorScheme });
    await page.goto('/');
    await page
      .getByRole('textbox', { name: 'Describe what you need help with' })
      .fill('My card was charged twice this month');
    await page.keyboard.press('Enter');

    const failed = page
      .getByRole('alert')
      .filter({ hasText: 'couldn’t reply' });
    await expect(failed).toHaveText('Cove couldn’t reply just now. Try again');
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);

    await failed.getByRole('button', { name: 'Try again' }).click();

    await expect(page.getByText('Thanks for the details')).toBeVisible();
    await expect(failed).toBeHidden();
  });
}

for (const colorScheme of ['light', 'dark'] as const) {
  for (const path of ['/', '/c/duplicate-charge']) {
    test(`${path} has no accessibility violations in ${colorScheme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      await expect(
        page.getByRole('link', { name: /Duplicate charge/ }),
      ).toBeVisible();
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

      const { violations } = await new AxeBuilder({ page }).analyze();

      expect(violations).toEqual([]);
    });
  }
}
