import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// The mock API keeps its session in localStorage; until someone signs out,
// the demo user is signed in.
/** Next.js keeps the page it just left mounted but hidden, so look only at visible fields. */
const password = (page: Page) =>
  page.getByLabel('Password', { exact: true }).filter({ visible: true });

async function signOutFirst(page: Page) {
  await page.goto('/sign-in');
  await page.evaluate(() =>
    localStorage.setItem('cove.mock-session', 'signed-out'),
  );
}

test('sends signed-out visitors to sign in, then back to their chats', async ({
  page,
}) => {
  await signOutFirst(page);
  await page.goto('/');
  await expect(page).toHaveURL('/sign-in');

  await page
    .getByRole('textbox', { name: 'Email address' })
    .fill('aram@cove.app');
  await password(page).fill('not-it');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Incorrect email or password')).toBeVisible();

  await password(page).fill('cove-demo');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/');
  await expect(
    page.getByRole('heading', { level: 1, name: 'How can we help, Aram?' }),
  ).toBeVisible();
});

test('stays signed out after signing in and out in the same tab', async ({
  page,
}) => {
  await signOutFirst(page);
  await page.goto('/sign-in');
  await page
    .getByRole('textbox', { name: 'Email address' })
    .fill('aram@cove.app');
  await password(page).fill('cove-demo');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('link', { name: /Duplicate charge/ }).click();
  await expect(page).toHaveURL('/c/duplicate-charge');

  await page.getByRole('button', { name: /Aram Hagen/ }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();

  // Sign In was kept mounted from before; it must not send the reader back.
  await expect(page).toHaveURL('/sign-in');
  await page.waitForTimeout(1000);
  await expect(page).toHaveURL('/sign-in');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Welcome back to Cove' }),
  ).toBeVisible();
});

test('signs out from the account menu', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: /Aram Hagen/ }).click();
  await expect(page.getByRole('dialog', { name: 'Account' })).toContainText(
    'aram@cove.app',
  );
  await page.getByRole('button', { name: 'Sign out' }).click();

  await expect(page).toHaveURL('/sign-in');
  await page.reload();
  await expect(page).toHaveURL('/sign-in');
});

test('creates an account', async ({ page }) => {
  await signOutFirst(page);
  await page.goto('/sign-up');

  await page.getByRole('textbox', { name: 'Full name' }).fill('Sam Lee');
  await page
    .getByRole('textbox', { name: 'Email address' })
    .fill('sam@example.com');
  await password(page).fill('long-enough');
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(
    page.getByRole('heading', { level: 1, name: 'How can we help, Sam?' }),
  ).toBeVisible();
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`sign-in pages and the account menu have no accessibility violations in ${colorScheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await signOutFirst(page);
    for (const path of ['/sign-in', '/sign-up']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    }

    await page.evaluate(() => localStorage.removeItem('cove.mock-session'));
    await page.goto('/');
    await page.getByRole('button', { name: /Aram Hagen/ }).click();
    const menu = page.getByRole('dialog', { name: 'Account' });
    await menu.evaluate((el) =>
      Promise.all(el.getAnimations().map(({ finished }) => finished)),
    );
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
