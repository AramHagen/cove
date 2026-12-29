'use client';

import { ConversationTopic } from '@cove/shared-types';
import { useRouter } from 'next/navigation';
import { Composer } from '@/components/composer';
import { NewConversation } from '@/components/new-conversation';
import { useComposer } from '@/hooks/use-composer';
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
  const { start, starting } = useStartConversation();
  const voice = useVoiceInput(composer.append);

  const begin = async (text: string, topic?: ConversationTopic) => {
    if (starting) return;
    voice.stop();
    const id = await start(text, topic);
    composer.clear();
    router.push(`/c/${id}`);
  };

  return (
    <NewConversation
      busy={starting}
      onTopic={(topic) => void begin(TOPIC_PROMPTS[topic], topic)}
      composer={
        <Composer
          value={composer.draft}
          onValueChange={composer.setDraft}
          onSend={() => void begin(composer.draft.trim())}
          onStop={() => {}}
          onVoiceInput={voice.supported ? voice.start : undefined}
          onStopVoiceInput={voice.stop}
          voice={voice}
          placeholder="Describe what you need help with…"
        />
      }
    />
  );
}
