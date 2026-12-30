'use client';

import { Feedback } from '@cove/shared-types';
import { Check, Copy, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { IconButton } from '@/components/ui/icon-button';
import { Tooltip } from '@/components/ui/tooltip';

/** How long the check mark and "Copied" stay after copying. */
export const COPIED_FOR = 2000;

interface MessageActionsProps {
  /** The reader's rating of this reply, or null if they haven't rated it. */
  feedback: Feedback | null;
  /** Called with the new rating; null when the reader clears it. */
  onFeedback: (feedback: Feedback | null) => void;
  /** Copies the reply; the check mark shows once the promise resolves. */
  onCopy: () => Promise<void>;
}

/**
 * Rate or copy an AI reply, each with a tooltip. Clicking the chosen thumb
 * again clears the rating; clicking the other one switches it. After copying,
 * Copy turns into a check mark with "Copied" for a moment.
 */
export function MessageActions({
  feedback,
  onFeedback,
  onCopy,
}: Readonly<MessageActionsProps>) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_FOR);
    return () => clearTimeout(timer);
  }, [copied]);

  const toggle = (rating: Feedback) =>
    onFeedback(feedback === rating ? null : rating);

  const copy = () =>
    // If the browser refuses, nothing was copied, so no check mark.
    onCopy().then(
      () => setCopied(true),
      () => setCopied(false),
    );

  return (
    <>
      <Tooltip content="Good reply">
        <IconButton
          label="Good reply"
          icon={<ThumbsUp />}
          aria-pressed={feedback === Feedback.Up}
          onClick={() => toggle(Feedback.Up)}
        />
      </Tooltip>
      <Tooltip content="Bad reply">
        <IconButton
          label="Bad reply"
          icon={<ThumbsDown />}
          aria-pressed={feedback === Feedback.Down}
          onClick={() => toggle(Feedback.Down)}
        />
      </Tooltip>
      <Tooltip
        content={copied ? 'Copied' : 'Copy reply'}
        open={copied || undefined}
      >
        <IconButton
          label="Copy reply"
          icon={copied ? <Check /> : <Copy />}
          onClick={() => void copy()}
        />
      </Tooltip>
      <span role="status" className="sr-only">
        {copied ? 'Copied' : ''}
      </span>
    </>
  );
}
