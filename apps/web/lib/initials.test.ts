import { describe, expect, it } from 'vitest';
import { initials } from './initials';

describe('initials', () => {
  it('takes the first and last name', () => {
    expect(initials('Aram Hagen')).toBe('AH');
    expect(initials('  maria de la cruz ')).toBe('MC');
  });

  it('copes with one name or none', () => {
    expect(initials('cher')).toBe('C');
    expect(initials('')).toBe('');
  });
});
