import type { Metadata } from 'next';
import { NewConversationContainer } from './new-conversation-container';

export const metadata: Metadata = { title: 'New conversation | Cove' };

export default function NewConversationPage() {
  return <NewConversationContainer />;
}
