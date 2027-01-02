'use client';

import type { Message } from '@cove/shared-types';
import Link from 'next/link';
import { ChatThread } from '@/components/chat-thread';
import { Composer } from '@/components/composer';
import {
  ConversationHeader,
  KNOWLEDGE_BASE_TOGGLE_ID,
} from '@/components/conversation-header';
import { useAttachments } from '@/hooks/use-attachments';
import { useComposer } from '@/hooks/use-composer';
import { useConversation } from '@/hooks/use-conversation';
import { useIsMobile } from '@/hooks/use-is-mobile';
import { useKnowledgeBasePanel } from '@/hooks/use-knowledge-base';
import { useMobileView } from '@/hooks/use-mobile-view';
import { MobileView } from '@/lib/store/chat-slice';
import { cn } from '@/lib/utils';
import { useVoiceInput } from '@/hooks/use-voice-input';
import { KnowledgeBaseContainer } from '../../knowledge-base-container';

/**
 * One conversation: header, messages and composer, wired to the store. The
 * messages the server loaded show at once.
 */
export function ThreadContainer({
  conversationId,
  serverMessages,
}: Readonly<{
  conversationId: string;
  serverMessages: readonly Message[] | null;
}>) {
  const {
    conversation,
    messages,
    isError,
    replyInProgress,
    replyError,
    retryReply,
    send,
    stop,
    rate,
  } = useConversation(conversationId, serverMessages);
  const composer = useComposer(conversationId);
  const attachments = useAttachments(conversationId);
  const voice = useVoiceInput(composer.append);
  const knowledgeBase = useKnowledgeBasePanel();
  const isMobile = useIsMobile();
  const mobile = useMobileView();
  const readingOnPhone = mobile.view === MobileView.KnowledgeBase;

  // On a phone the knowledge base is a view of its own: the book opens it,
  // and closing it returns to the thread, with focus back on the book.
  const closeKnowledgeBase = () => {
    mobile.show(MobileView.Page);
    requestAnimationFrame(() =>
      document.getElementById(KNOWLEDGE_BASE_TOGGLE_ID)?.focus(),
    );
  };
  const knowledgeBaseToggle = isMobile
    ? {
        hidden: !readingOnPhone,
        onToggle: () => mobile.show(MobileView.KnowledgeBase),
      }
    : { hidden: knowledgeBase.hidden, onToggle: knowledgeBase.toggle };

  if (isError) {
    return (
      <div
        role="alert"
        className="flex flex-1 flex-col items-center justify-center gap-2 p-12 text-center"
      >
        <h1 className="font-serif text-display-h2 text-text">
          We couldn&apos;t open this conversation
        </h1>
        <p className="text-body-small text-text-muted">
          It may have been deleted.{' '}
          <Link
            href="/"
            className="rounded-md text-accent-strong underline outline-none focus-visible:shadow-focus"
          >
            Start a new conversation
          </Link>
        </p>
      </div>
    );
  }

  const copy = async (messageId: string) => {
    const message = messages.find(({ id }) => id === messageId);
    if (message) await navigator.clipboard.writeText(message.text);
  };

  const sendDraft = () => {
    const text = composer.draft.trim();
    const files = attachments.ready;
    voice.stop();
    composer.clear();
    attachments.clear();
    void send(text, files);
  };

  return (
    <div className="flex min-h-0 flex-1">
      <div
        className={cn(
          'flex min-w-0 flex-1 flex-col',
          readingOnPhone && 'max-md:hidden',
        )}
      >
        {conversation && <title>{`${conversation.title} | Cove`}</title>}
        <ConversationHeader
          conversation={conversation}
          knowledgeBase={knowledgeBaseToggle}
          onBack={() => mobile.show(MobileView.ConversationList)}
        />
        <div className="min-h-0 flex-1">
          <ChatThread
            messages={messages}
            replyInProgress={replyInProgress}
            replyError={replyError}
            onRetryReply={() => void retryReply()}
            onFeedback={(messageId, feedback) => void rate(messageId, feedback)}
            onCopy={copy}
          />
        </div>
        <div className="shrink-0 px-6 py-4 max-md:px-3 max-md:py-3">
          <Composer
            value={composer.draft}
            onValueChange={composer.setDraft}
            onSend={sendDraft}
            onAddFiles={attachments.add}
            attachments={attachments.items}
            onRemoveAttachment={attachments.remove}
            attachmentError={attachments.error}
            replying={replyInProgress}
            onStop={stop}
            onVoiceInput={voice.supported ? voice.start : undefined}
            onStopVoiceInput={voice.stop}
            voice={voice}
            placeholder="Reply…"
          />
        </div>
      </div>
      <KnowledgeBaseContainer
        conversationId={conversationId}
        hidden={knowledgeBase.hidden}
        mobileOpen={readingOnPhone}
        onClose={closeKnowledgeBase}
      />
    </div>
  );
}
