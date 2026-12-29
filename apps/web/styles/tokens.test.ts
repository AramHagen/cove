import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('styles/tokens.css', 'utf8');

/** Names of the custom properties set by the rule that ends with a selector. */
function tokensOf(selector: string): string[] {
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(start, css.indexOf('}', start));
  return start === -1
    ? []
    : [...body.matchAll(/--[\w-]+(?=:)/g)].map(([name]) => name);
}

const accentTokens = [
  '--accent',
  '--accent-strong',
  '--accent-soft',
  '--accent-contrast',
  '--bubble-user',
];

describe('color tokens', () => {
  it('sets the same neutral and status tokens in light and dark', () => {
    const light = tokensOf("[data-theme='light']");

    expect(light).toHaveLength(14);
    expect(tokensOf("[data-theme='dark']")).toEqual(light);
  });

  for (const theme of ['light', 'dark']) {
    for (const accent of ['teal', 'indigo', 'rose', 'blue']) {
      it(`sets every accent token in ${theme} ${accent}`, () => {
        expect(
          tokensOf(`[data-theme='${theme}'][data-accent='${accent}']`),
        ).toEqual(accentTokens);
      });
    }
  }
});
