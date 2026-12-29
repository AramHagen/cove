import type { ReactNode } from 'react';
import { StoreProvider } from '@/components/store-provider';

/** Wraps a hook or component in a fresh store, as the app's layout does. */
export function StoreWrapper({ children }: Readonly<{ children: ReactNode }>) {
  return <StoreProvider>{children}</StoreProvider>;
}
