import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// A 1×1 PNG, small enough to keep inline.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNgYPgPAAEDAQAIicLsAAAAAElFTkSuQmCC',
  'base64',
);

test('attaches a screenshot and a PDF, refuses a zip, and sends them', async ({
  page,
}) => {
  await page.goto('/c/export-pdf');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Attach files' }).click();
  await (
    await chooser
  ).setFiles([
    { name: 'error.png', mimeType: 'image/png', buffer: PNG },
    {
      name: 'invoice.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4'),
    },
    {
      name: 'notes.zip',
      mimeType: 'application/zip',
      buffer: Buffer.from('PK'),
    },
  ]);

  const attached = page.getByRole('list', { name: 'Attached files' });
  await expect(attached.getByRole('listitem')).toHaveCount(2);
  // Next.js's route announcer is an alert too, so find ours by its words.
  await expect(
    page.getByRole('alert').filter({ hasText: 'notes.zip' }),
  ).toContainText("“notes.zip” can't be attached");
  await expect(page.getByRole('button', { name: 'Send' })).toBeEnabled();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByRole('button', { name: 'Remove invoice.pdf' }).click();
  await page.getByRole('textbox', { name: 'Reply' }).fill('Here is the error');
  await page.getByRole('button', { name: 'Send' }).click();

  await expect(attached).toBeHidden();
  const sent = page.getByRole('list', { name: 'Attachments' }).last();
  await expect(sent.getByRole('link', { name: 'error.png' })).toBeVisible();
  // In the thread; the sidebar's preview shows the same words.
  await expect(
    page
      .getByRole('region', { name: 'Messages' })
      .getByText('Here is the error'),
  ).toBeVisible();
});

test('starts a conversation with only a pasted screenshot', async ({
  page,
}) => {
  await page.goto('/');
  const field = page.getByRole('textbox', {
    name: 'Describe what you need help with',
  });
  await field.focus();
  // A screenshot pasted from the clipboard arrives as a file.
  await field.evaluate(
    (element, bytes) => {
      const data = new DataTransfer();
      data.items.add(
        new File([new Uint8Array(bytes)], 'screenshot.png', {
          type: 'image/png',
        }),
      );
      element.dispatchEvent(
        new ClipboardEvent('paste', { clipboardData: data, bubbles: true }),
      );
    },
    [...PNG],
  );

  // An image shows as its picture alone.
  await expect(
    page
      .getByRole('list', { name: 'Attached files' })
      .getByRole('img', { name: 'screenshot.png' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send' })).toBeEnabled();
  await page.getByRole('button', { name: 'Send' }).click();

  await expect(page).toHaveURL(/\/c\/conversation-/);
  await expect(
    page.getByRole('heading', { level: 1, name: 'screenshot.png' }),
  ).toBeVisible();
  await expect(page.getByText(/I've got “screenshot.png”/)).toBeVisible();
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`shows a sent image and a long-named PDF in ${colorScheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/c/export-pdf');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Attach files' }).click();
    await (
      await chooser
    ).setFiles([
      { name: 'logo.png', mimeType: 'image/png', buffer: PNG },
      {
        name: '_82dac6190e7c49eb9b937ad20cd1f0-sentences-2.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from('%PDF-1.4'),
      },
    ]);
    await page.getByRole('button', { name: 'Send' }).click();

    const sent = page.getByRole('list', { name: 'Attachments' }).last();
    const pdf = sent.getByRole('link', { name: /sentences-2\.pdf/ });
    await expect(pdf).toContainText('PDF · 8 B');
    // Shortened in the middle: the extension still shows.
    await expect(pdf.getByText('.pdf', { exact: true })).toBeVisible();
    // The file sits on its own line, under the image.
    const image = await sent
      .getByRole('link', { name: 'logo.png' })
      .boundingBox();
    const file = await pdf.boundingBox();
    expect(file?.y).toBeGreaterThan((image?.y ?? 0) + (image?.height ?? 0));
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
