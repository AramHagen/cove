'use client';

import type { Conversation } from '@cove/shared-types';
import { Ellipsis, Pencil, Pin, PinOff, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { StatusBadge } from '@/components/status-badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';

interface ConversationActions {
  onRename: (id: string, title: string) => void;
  onTogglePin: (id: string, pinned: boolean) => void;
  onDelete: (id: string) => void;
}

interface ConversationListProps extends ConversationActions {
  pinned: readonly Conversation[];
  recent: readonly Conversation[];
  /** The conversation that's open, if any. */
  currentId?: string;
  /** Where a conversation opens, e.g. `/c/${id}`. */
  hrefFor: (conversation: Conversation) => string;
  /** Called when a conversation is opened, e.g. to leave the list on a phone. */
  onSelect?: () => void;
}

interface RowProps extends ConversationActions {
  conversation: Conversation;
  current: boolean;
  href: string;
  onSelect?: () => void;
}

/**
 * One conversation: a link to its thread, and a ⋯ menu to rename it in place,
 * pin or unpin it, or delete it after confirming.
 */
function ConversationRow({
  conversation,
  current,
  href,
  onSelect,
  onRename,
  onTogglePin,
  onDelete,
}: Readonly<RowProps>) {
  const [renaming, setRenaming] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const optionsRef = useRef<HTMLButtonElement>(null);
  const renameRef = useRef<HTMLInputElement>(null);
  const { id, title, pinned } = conversation;

  // Rename moves focus into the field, with the name selected to type over.
  // When it ends, focus goes back to ⋯, which is only on the page again once
  // the row has re-rendered.
  const wasRenaming = useRef(false);
  useEffect(() => {
    if (renaming) {
      renameRef.current?.focus();
      renameRef.current?.select();
    } else if (wasRenaming.current) {
      optionsRef.current?.focus();
    }
    wasRenaming.current = renaming;
  }, [renaming]);

  const finishRenaming = (value: string | null) => {
    const next = value?.trim();
    if (next && next !== title) onRename(id, next);
    setRenaming(false);
  };

  const renameKeys = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') finishRenaming(event.currentTarget.value);
    if (event.key === 'Escape') finishRenaming(null);
  };

  if (renaming) {
    return (
      <Input
        ref={renameRef}
        aria-label="Conversation name"
        defaultValue={title}
        maxLength={80}
        onKeyDown={renameKeys}
        onBlur={(event) => finishRenaming(event.currentTarget.value)}
      />
    );
  }

  return (
    <div
      data-current={current || undefined}
      className="flex items-center gap-1 rounded-md pr-1 hover:bg-surface-alt data-current:bg-surface-alt"
    >
      <Link
        href={href}
        onClick={onSelect}
        aria-current={current ? 'page' : undefined}
        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md py-2.5 pl-2.5 outline-none focus-visible:shadow-focus"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-label-medium text-text">{title}</span>
          <span className="truncate text-body-xsmall text-text-muted">
            {conversation.preview}
          </span>
        </span>
        <StatusBadge status={conversation.status} />
      </Link>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton
            ref={optionsRef}
            label={`Options for ${title}`}
            icon={<Ellipsis />}
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          // Rename puts focus in the text field, not back on ⋯.
          onCloseAutoFocus={(event) => renaming && event.preventDefault()}
        >
          <DropdownMenuItem onSelect={() => setRenaming(true)}>
            <Pencil />
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onTogglePin(id, !pinned)}>
            {pinned ? <PinOff /> : <Pin />}
            {pinned ? 'Unpin' : 'Pin to top'}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="danger"
            onSelect={() => setConfirmingDelete(true)}
          >
            <Trash2 />
            Delete conversation
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmingDelete} onOpenChange={setConfirmingDelete}>
        <AlertDialogContent>
          <AlertDialogTitle>Delete this conversation?</AlertDialogTitle>
          <AlertDialogDescription>
            “{title}” and its messages will be deleted. You can’t undo this.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => onDelete(id)}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Section({
  label,
  conversations,
  currentId,
  hrefFor,
  ...actions
}: Readonly<
  { label: string; conversations: readonly Conversation[] } & Omit<
    ConversationListProps,
    'pinned' | 'recent'
  >
>) {
  if (conversations.length === 0) return null;
  return (
    <section aria-label={label} className="flex flex-col gap-1">
      {/* Figma uses text-faint here, which fails contrast for readable text. */}
      <h3 className="text-label-tiny text-text-muted uppercase" aria-hidden>
        {label}
      </h3>
      <ul className="flex flex-col gap-1">
        {conversations.map((conversation) => (
          <li key={conversation.id}>
            <ConversationRow
              conversation={conversation}
              current={conversation.id === currentId}
              href={hrefFor(conversation)}
              {...actions}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The customer's conversations, pinned first, each linking to its thread. */
export function ConversationList({
  pinned,
  recent,
  ...rest
}: Readonly<ConversationListProps>) {
  return (
    <div className="flex flex-col gap-2.5">
      <Section label="Pinned" conversations={pinned} {...rest} />
      <Section label="Recent" conversations={recent} {...rest} />
    </div>
  );
}
