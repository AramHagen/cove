import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeStore } from './store';

describe('makeStore', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // The store is made while the page prerenders, where Next.js abandons any
  // render that reads a random value.
  it('makes a store without random values', () => {
    const random = vi.spyOn(Math, 'random');

    makeStore();

    expect(random).not.toHaveBeenCalled();
  });

  it('gives each caller its own store', () => {
    expect(makeStore()).not.toBe(makeStore());
    expect(Object.keys(makeStore().getState())).toEqual(['coveApi', 'chat']);
  });
});
