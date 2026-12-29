import { createCn } from 'cn/config';

/**
 * Joins class names and drops the ones a later class overrides. Cove's text
 * styles are registered as font sizes, so `text-label-button` and a color such
 * as `text-text-muted` don't override each other.
 */
export const cn = createCn({
  extend: {
    classGroups: {
      'font-size': [
        {
          text: [
            'display-h1',
            'display-h2',
            'display-h3',
            'body-base',
            'body-small',
            'body-xsmall',
            'label-button',
            'label-medium',
            'label-small',
            'label-avatar',
            'label-tiny',
            'code-base',
          ],
        },
      ],
    },
  },
});
