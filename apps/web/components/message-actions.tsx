import { Copy, ThumbsDown, ThumbsUp } from 'lucide-react';
import { IconButton } from '@/components/ui/icon-button';

export type Feedback = 'up' | 'down';

interface MessageActionsProps {
  /** The reader's rating of this reply, or null if they haven't rated it. */
  feedback: Feedback | null;
  /** Called with the new rating; null when the reader clears it. */
  onFeedback: (feedback: Feedback | null) => void;
  onCopy: () => void;
}

/**
 * Rate or copy an AI reply. Clicking the chosen thumb again clears the rating;
 * clicking the other one switches it.
 */
export function MessageActions({
  feedback,
  onFeedback,
  onCopy,
}: Readonly<MessageActionsProps>) {
  const toggle = (rating: Feedback) =>
    onFeedback(feedback === rating ? null : rating);

  return (
    <>
      <IconButton
        label="Good reply"
        icon={<ThumbsUp />}
        aria-pressed={feedback === 'up'}
        onClick={() => toggle('up')}
      />
      <IconButton
        label="Bad reply"
        icon={<ThumbsDown />}
        aria-pressed={feedback === 'down'}
        onClick={() => toggle('down')}
      />
      <IconButton label="Copy reply" icon={<Copy />} onClick={onCopy} />
    </>
  );
}
