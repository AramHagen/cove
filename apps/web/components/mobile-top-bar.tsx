import { PanelLeft } from 'lucide-react';
import { CoveLogo } from '@/components/cove-logo';
import { IconButton } from '@/components/ui/icon-button';

/**
 * Phones only, on the new-conversation screen: the button that shows the
 * conversation list (the desktop sidebar toggle's icon) and the brand.
 */
export function MobileTopBar({
  onShowConversations,
}: Readonly<{ onShowConversations: () => void }>) {
  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-border bg-surface px-2 py-2.5 md:hidden">
      <IconButton
        label="Show conversations"
        icon={<PanelLeft />}
        onClick={onShowConversations}
      />
      <CoveLogo className="size-6 text-accent" />
      <span className="font-serif text-display-h3 text-text">Cove</span>
    </div>
  );
}
