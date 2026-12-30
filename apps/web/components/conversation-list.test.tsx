import {
  type Conversation,
  ConversationStatus,
  ConversationTopic,
} from '@cove/shared-types';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { findA11yViolations } from '@/test/a11y';
import { ConversationList } from './conversation-list';

const conversation: Conversation = {
  id: 'c1',
  title: 'Duplicate charge',
  topic: ConversationTopic.Billing,
  status: ConversationStatus.Open,
  pinned: false,
  preview: 'My invoice shows a duplicate charge.',
  updatedAt: '2026-12-29T10:00:00.000Z',
};

function renderList(pinned = false) {
  const actions = {
    onRename: vi.fn(),
    onTogglePin: vi.fn(),
    onDelete: vi.fn(),
  };
  const item = { ...conversation, pinned };
  const view = render(
    <ConversationList
      pinned={pinned ? [item] : []}
      recent={pinned ? [] : [item]}
      hrefFor={({ id }) => `/c/${id}`}
      {...actions}
    />,
  );
  return { ...view, ...actions };
}

async function openMenu() {
  screen.getByRole('button', { name: 'Options for Duplicate charge' }).focus();
  await userEvent.keyboard('{Enter}');
}

describe('ConversationList options', () => {
  it('offers rename, pin and delete', async () => {
    renderList();

    await openMenu();

    expect(
      screen.getAllByRole('menuitem').map((item) => item.textContent),
    ).toEqual(['Rename', 'Pin to top', 'Delete conversation']);
  });

  it('renames in place with Enter and gives focus back to the menu button', async () => {
    const { onRename } = renderList();
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Rename' }));

    const field = screen.getByRole('textbox', { name: 'Conversation name' });
    expect(field).toHaveFocus();
    await userEvent.keyboard('Charged twice{Enter}');

    expect(onRename).toHaveBeenCalledExactlyOnceWith('c1', 'Charged twice');
    expect(
      screen.getByRole('button', { name: 'Options for Duplicate charge' }),
    ).toHaveFocus();
  });

  it('keeps the name when renaming is cancelled with Escape', async () => {
    const { onRename } = renderList();
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Rename' }));

    await userEvent.keyboard('Something else{Escape}');

    expect(onRename).not.toHaveBeenCalled();
    expect(
      screen.getByRole('link', { name: /Duplicate charge/ }),
    ).toBeVisible();
  });

  it('pins, or unpins a pinned conversation', async () => {
    const { onTogglePin, unmount } = renderList();
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Pin to top' }));
    expect(onTogglePin).toHaveBeenCalledExactlyOnceWith('c1', true);
    unmount();

    const pinned = renderList(true);
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Unpin' }));
    expect(pinned.onTogglePin).toHaveBeenCalledExactlyOnceWith('c1', false);
  });

  it('deletes only after confirming, with Cancel focused first', async () => {
    const { onDelete } = renderList();
    await openMenu();
    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Delete conversation' }),
    );

    const dialog = await screen.findByRole('alertdialog', {
      name: 'Delete this conversation?',
    });
    expect(dialog).toHaveTextContent(
      '“Duplicate charge” and its messages will be deleted',
    );
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onDelete).toHaveBeenCalledExactlyOnceWith('c1');
  });

  it('keeps the conversation when deleting is cancelled', async () => {
    const { onDelete } = renderList();
    await openMenu();
    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Delete conversation' }),
    );

    await userEvent.click(
      await screen.findByRole('button', { name: 'Cancel' }),
    );

    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('has no accessibility violations with the dialog open', async () => {
    renderList();
    await openMenu();
    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Delete conversation' }),
    );
    await screen.findByRole('alertdialog');

    expect(await findA11yViolations(document.body)).toEqual([]);
  });
});
