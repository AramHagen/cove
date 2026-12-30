'use client';

import Link from 'next/link';
import { use } from 'react';
import { ChatThread } from '@/components/chat-thread';
import { Composer } from '@/components/composer';
import { ConversationHeader } from '@/components/conversation-header';
import { useAttachments } from '@/hooks/use-attachments';
import { useComposer } from '@/hooks/use-composer';
import { useConversation } from '@/hooks/use-conversation';
import { useKnowledgeBasePanel } from '@/hooks/use-knowledge-base';
import { useVoiceInput } from '@/hooks/use-voice-input';
import { KnowledgeBaseContainer } from '../../knowledge-base-container';

/** One conversation: header, messages and composer, wired to the store. */
export function ThreadContainer({
  params,
}: Readonly<{ params: Promise<{ conversationId: string }> }>) {
  const { conversationId } = use(params);
  const { conversation, messages, isError, replyInProgress, send, stop, rate } =
    useConversation(conversationId);
  const composer = useComposer(conversationId);
  const attachments = useAttachments(conversationId);
  const voice = useVoiceInput(composer.append);
  const knowledgeBase = useKnowledgeBasePanel();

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
      <div className="flex min-w-0 flex-1 flex-col">
        {conversation && <title>{`${conversation.title} | Cove`}</title>}
        {conversation && (
          <ConversationHeader
            conversation={conversation}
            knowledgeBase={{
              hidden: knowledgeBase.hidden,
              onToggle: knowledgeBase.toggle,
            }}
          />
        )}
        <div className="min-h-0 flex-1">
          <ChatThread
            messages={messages}
            replyInProgress={replyInProgress}
            onFeedback={(messageId, feedback) => void rate(messageId, feedback)}
            onCopy={copy}
          />
        </div>
        <div className="shrink-0 px-6 py-4">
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
      />
    </div>
  );
}
