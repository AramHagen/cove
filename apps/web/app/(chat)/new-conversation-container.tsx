'use client';

import { type Attachment, ConversationTopic } from '@cove/shared-types';
import { useRouter } from 'next/navigation';
import { ArticleCard, articleCardId } from '@/components/article-card';
import { Composer } from '@/components/composer';
import { KnowledgeBasePanel } from '@/components/knowledge-base-panel';
import { NewConversation } from '@/components/new-conversation';
import { useAttachments } from '@/hooks/use-attachments';
import { MobileTopBar } from '@/components/mobile-top-bar';
import { useComposer } from '@/hooks/use-composer';
import { useMobileView } from '@/hooks/use-mobile-view';
import { MobileView } from '@/lib/store/chat-slice';
import { cn } from '@/lib/utils';
import { useSession } from '@/hooks/use-session';
import { useArticle, useKnowledgeBase } from '@/hooks/use-knowledge-base';
import { useStartConversation } from '@/hooks/use-start-conversation';
import { useVoiceInput } from '@/hooks/use-voice-input';
import { NEW_CONVERSATION } from '@/lib/store/chat-slice';

/** What a topic chip says to start the conversation. */
const TOPIC_PROMPTS: Record<ConversationTopic, string> = {
  [ConversationTopic.Billing]: 'I have a question about billing or a refund.',
  [ConversationTopic.Account]: 'I need help with my account or signing in.',
  [ConversationTopic.Problem]: "I'd like to report a problem.",
  [ConversationTopic.Plans]: 'I have a question about plans and pricing.',
};

/** Starts a conversation from the composer or a topic, then opens it. */
export function NewConversationContainer() {
  const router = useRouter();
  const composer = useComposer(NEW_CONVERSATION);
  const attachments = useAttachments(NEW_CONVERSATION);
  const { start, starting } = useStartConversation();
  const voice = useVoiceInput(composer.append);
  const { user } = useSession();
  const kb = useKnowledgeBase(NEW_CONVERSATION);
  const { article, isLoading: articleLoading } = useArticle(kb.openArticleId);

  // The panel closes on Back, so focus goes back to the card in the page.
  const closeArticle = () => {
    const read = kb.openArticleId;
    kb.close();
    if (read)
      requestAnimationFrame(() =>
        document.getElementById(articleCardId(read))?.focus(),
      );
  };

  const begin = async (
    text: string,
    topic?: ConversationTopic,
    files: readonly Attachment[] = [],
  ) => {
    if (starting) return;
    voice.stop();
    const id = await start(text, topic, files);
    composer.clear();
    if (files.length > 0) attachments.clear();
    router.push(`/c/${id}`);
  };

  const mobile = useMobileView();
  // On a phone an open article fills the screen, in place of the page.
  const reading = !!kb.openArticleId;

  return (
    <div className="flex min-h-0 flex-1">
      <div
        className={cn(
          'flex min-w-0 flex-1 flex-col',
          reading && 'max-md:hidden',
        )}
      >
        <MobileTopBar
          onShowConversations={() => mobile.show(MobileView.ConversationList)}
        />
        <NewConversation
          name={user?.name.split(' ')[0]}
          busy={starting}
          articles={
            kb.articles.length > 0 && (
              <ul className="grid grid-cols-3 gap-3 max-md:grid-cols-1">
                {kb.articles.map((popular) => (
                  <li key={popular.id}>
                    <ArticleCard article={popular} onOpen={kb.open} />
                  </li>
                ))}
              </ul>
            )
          }
          onTopic={(topic) => void begin(TOPIC_PROMPTS[topic], topic)}
          composer={
            <Composer
              value={composer.draft}
              onValueChange={composer.setDraft}
              onSend={() =>
                void begin(composer.draft.trim(), undefined, attachments.ready)
              }
              onAddFiles={attachments.add}
              attachments={attachments.items}
              onRemoveAttachment={attachments.remove}
              attachmentError={attachments.error}
              onStop={() => {}}
              onVoiceInput={voice.supported ? voice.start : undefined}
              onStopVoiceInput={voice.stop}
              voice={voice}
              placeholder="Describe what you need help with…"
            />
          }
        />
      </div>
      {kb.openArticleId && (
        <KnowledgeBasePanel
          mobileOpen
          description="Popular articles"
          articles={[]}
          isLoading={false}
          isError={false}
          openArticle={article}
          articleLoading={articleLoading}
          backLabel="Popular articles"
          onOpen={kb.open}
          onBack={closeArticle}
        />
      )}
    </div>
  );
}
