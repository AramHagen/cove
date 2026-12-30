import { ConversationStatus } from '@cove/shared-types';
import { Badge } from '@/components/ui/badge';

const BADGES = {
  [ConversationStatus.Open]: { tone: 'accent', label: 'Open' },
  [ConversationStatus.Escalated]: { tone: 'warn', label: 'Escalated' },
} as const;

/** A conversation's status pill. Resolved conversations show none. */
export function StatusBadge({
  status,
}: Readonly<{ status: ConversationStatus }>) {
  if (status === ConversationStatus.Resolved) return null;
  const { tone, label } = BADGES[status];
  return <Badge tone={tone}>{label}</Badge>;
}
