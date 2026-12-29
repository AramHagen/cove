import axe from 'axe-core';

/**
 * Returns the ids of the accessibility rules that an element breaks.
 * jsdom has no layout, so color contrast is only covered by the e2e tests.
 */
export async function findA11yViolations(element: Element): Promise<string[]> {
  const { violations } = await axe.run(element, {
    rules: { 'color-contrast': { enabled: false } },
  });
  return violations.map((violation) => violation.id);
}
