import { ChatShell } from './chat-shell';
import { RequireSession } from './require-session';

/**
 * Every chat page is for signed-in customers and shares the top bar and the
 * conversation sidebar.
 */
export default function ChatLayout({ children }: LayoutProps<'/'>) {
  return (
    <RequireSession>
      <ChatShell>{children}</ChatShell>
    </RequireSession>
  );
}
