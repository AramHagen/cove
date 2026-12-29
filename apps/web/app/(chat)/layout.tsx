import { ChatShell } from './chat-shell';

/** Every chat page shares the top bar and the conversation sidebar. */
export default function ChatLayout({ children }: LayoutProps<'/'>) {
  return <ChatShell>{children}</ChatShell>;
}
