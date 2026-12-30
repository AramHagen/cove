import { ConversationTopic } from '@cove/shared-types';
import { Bug, CreditCard, KeyRound, Receipt } from 'lucide-react';
import type { ReactNode } from 'react';
import { SuggestionChip } from '@/components/ui/suggestion-chip';

const TOPICS = [
  {
    topic: ConversationTopic.Billing,
    label: 'Billing & refunds',
    icon: <Receipt />,
  },
  {
    topic: ConversationTopic.Account,
    label: 'Account & sign-in',
    icon: <KeyRound />,
  },
  {
    topic: ConversationTopic.Problem,
    label: 'Report a problem',
    icon: <Bug />,
  },
  {
    topic: ConversationTopic.Plans,
    label: 'Plans & pricing',
    icon: <CreditCard />,
  },
] as const;

interface NewConversationProps {
  /** The reader's first name, when known. */
  name?: string;
  /** The composer, already wired up by the page. */
  composer: ReactNode;
  onTopic: (topic: ConversationTopic) => void;
  /** True while a conversation is being started. */
  busy?: boolean;
  /** Popular articles, shown under the topics. */
  articles?: ReactNode;
}

/** Figma "App — New conversation": a greeting, the composer and topics. */
export function NewConversation({
  name,
  composer,
  onTopic,
  busy = false,
  articles,
}: Readonly<NewConversationProps>) {
  return (
    <div className="flex flex-1 items-center justify-center overflow-y-auto p-12 max-md:items-start max-md:p-5 max-md:pt-10">
      <div className="flex w-full max-w-170 flex-col items-center gap-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <h1 className="font-serif text-display-h1 text-text max-md:text-display-h2">
            {name ? `How can we help, ${name}?` : 'How can we help?'}
          </h1>
          <p className="max-w-130 text-body-small text-text-muted">
            Ask about billing, your account, or anything that isn&apos;t
            working. Cove&apos;s AI answers right away, and someone from our
            team can step in at any time.
          </p>
        </div>
        <div className="w-full">{composer}</div>
        <ul aria-label="Topics" className="flex flex-wrap justify-center gap-2">
          {TOPICS.map(({ topic, label, icon }) => (
            <li key={topic}>
              <SuggestionChip
                icon={icon}
                label={label}
                disabled={busy}
                onClick={() => onTopic(topic)}
              />
            </li>
          ))}
        </ul>
        {articles && (
          <section
            aria-labelledby="popular-articles"
            className="flex w-full flex-col gap-3 pt-6"
          >
            <h2
              id="popular-articles"
              className="text-label-tiny text-text-muted uppercase"
            >
              Popular articles
            </h2>
            {articles}
          </section>
        )}
      </div>
    </div>
  );
}
