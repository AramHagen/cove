'use client';

import { type ReactNode, useState } from 'react';
import { Provider } from 'react-redux';
import { makeStore } from '@/lib/store/store';

/** Gives the app its Redux store, made once per browser tab. */
export function StoreProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [store] = useState(makeStore);
  return <Provider store={store}>{children}</Provider>;
}
