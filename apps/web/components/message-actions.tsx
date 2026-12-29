import { Copy, ThumbsDown, ThumbsUp } from 'lucide-react';
import { IconButton } from '@/components/ui/icon-button';

export type Feedback = 'up' | 'down';

interface MessageActionsProps {
  /** The reader's rating of this reply, if they gave one. */
  feedback?: Feedback;
  onFeedback: (feedback: Feedback) => void;
  onCopy: () => void;
}

/** Rate or copy an AI reply. Shown under the bubble. */
export function MessageActions({
  feedback,
  onFeedback,
  onCopy,
}: Readonly<MessageActionsProps>) {
  return (
    <>
      <IconButton
        label="Good reply"
        icon={<ThumbsUp />}
        aria-pressed={feedback === 'up'}
        onClick={() => onFeedback('up')}
      />
      <IconButton
        label="Bad reply"
        icon={<ThumbsDown />}
        aria-pressed={feedback === 'down'}
        onClick={() => onFeedback('down')}
      />
      <IconButton label="Copy reply" icon={<Copy />} onClick={onCopy} />
    </>
  );
}
