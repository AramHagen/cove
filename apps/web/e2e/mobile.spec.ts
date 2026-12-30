import AxeBuilder from '@axe-core/playwright';
import { devices, expect, test } from '@playwright/test';

// An iPhone-sized screen: one view at a time, as in Figma's mobile screens.
test.use({ viewport: devices['iPhone 13'].viewport, hasTouch: true });

test('moves between the list, a conversation and its knowledge base', async ({
  page,
}) => {
  await page.goto('/');
  const list = page.getByRole('navigation', { name: 'Conversations' });
  await expect(list).toBeHidden();

  await page.getByRole('button', { name: 'Show conversations' }).click();
  await expect(list).toBeVisible();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Conversations' }),
  ).toBeFocused();
  // The list replaces the page, and its title becomes the page's heading.
  await expect(
    page.getByRole('heading', { level: 1, name: /How can we help/ }),
  ).toBeHidden();

  await list.getByRole('link', { name: /Duplicate charge/ }).click();
  await expect(page).toHaveURL('/c/duplicate-charge');
  await expect(list).toBeHidden();
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Duplicate charge on March invoice',
    }),
  ).toBeVisible();

  const knowledgeBase = page.getByRole('complementary', {
    name: 'Knowledge base',
  });
  await expect(knowledgeBase).toBeHidden();
  await page.getByRole('button', { name: 'Knowledge base' }).click();
  await expect(knowledgeBase).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Reply' })).toBeHidden();
  await page.getByRole('button', { name: 'Close knowledge base' }).click();
  await expect(
    page.getByRole('button', { name: 'Knowledge base' }),
  ).toBeFocused();

  await page.getByRole('button', { name: 'Back to conversations' }).click();
  await expect(list).toBeVisible();
  await list.getByRole('link', { name: 'New conversation' }).click();
  await expect(page).toHaveURL('/');
  await expect(list).toBeHidden();
});

test('fits the screen without scrolling sideways', async ({ page }) => {
  for (const path of ['/', '/c/duplicate-charge']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`each phone view has no accessibility violations in ${colorScheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    const check = async (view: string) =>
      expect(
        (await new AxeBuilder({ page }).analyze()).violations.map(
          ({ id }) => `${view}: ${id}`,
        ),
      ).toEqual([]);

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await check('new conversation');
    await page.getByRole('button', { name: 'Show conversations' }).click();
    await check('list');
    await page.getByRole('link', { name: /Duplicate charge/ }).click();
    await expect(
      page.getByRole('heading', { level: 1, name: /Duplicate charge/ }),
    ).toBeVisible();
    await check('conversation');
    await page.getByRole('button', { name: 'Knowledge base' }).click();
    await expect(
      page.getByRole('complementary', { name: 'Knowledge base' }),
    ).toBeVisible();
    await check('knowledge base');
  });
}
