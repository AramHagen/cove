import {
  type Article,
  ArticleCategory,
  ConversationTopic,
} from '@cove/shared-types';

/** Help-centre articles for the mock API; the first four are from Figma. */
export const ARTICLES: Article[] = [
  {
    id: 'charged-twice',
    category: ArticleCategory.Billing,
    title: 'Why was I charged twice?',
    summary:
      'Common causes of duplicate charges and how refunds are processed.',
    body: [
      'A duplicate charge usually means a payment was retried after a timeout, or a pending authorisation hasn’t dropped off yet.',
      'Pending authorisations disappear on their own within 3–5 business days. If both charges have settled, we refund the extra one to the same card.',
      'Still seeing two charges after 5 days? Reply in your conversation and we’ll look into it.',
    ],
  },
  {
    id: 'understanding-invoice',
    category: ArticleCategory.Billing,
    title: 'Understanding your invoice',
    summary: 'A line-by-line breakdown of charges, taxes, and credits.',
    body: [
      'Each invoice lists your plan, any extra seats, taxes for your region, and credits applied from refunds or promotions.',
      'You can download every invoice as a PDF under Billing → Invoices.',
    ],
  },
  {
    id: 'billing-cycle',
    category: ArticleCategory.Account,
    title: 'Changing your billing cycle',
    summary: 'Switch between monthly and annual billing at any time.',
    body: [
      'Go to Billing → Plan and choose monthly or annual. The change applies from your next invoice.',
      'Switching to annual billing saves two months compared with paying monthly.',
    ],
  },
  {
    id: 'payment-failed',
    category: ArticleCategory.Troubleshooting,
    title: 'Payment failed — next steps',
    summary: 'What to do when a card is declined or a payment fails.',
    body: [
      'Check that the card hasn’t expired and that the billing address matches the one your bank has.',
      'We retry a failed payment after 3 days. You can also update your card under Billing → Payment method and retry right away.',
    ],
  },
  {
    id: 'reset-password',
    category: ArticleCategory.Account,
    title: 'Resetting your password',
    summary: 'Get back into your account when you’ve forgotten your password.',
    body: [
      'On the sign-in page, choose “Forgot password” and enter your email. The reset link works for one hour.',
      'No email after a few minutes? Check your spam folder, then ask us to send it again.',
    ],
  },
  {
    id: 'export-data',
    category: ArticleCategory.Account,
    title: 'Exporting your data',
    summary: 'Download your conversations and account data as CSV or PDF.',
    body: [
      'Go to Settings → Data → Export and choose CSV or PDF. We email you a download link within a few minutes.',
    ],
  },
  {
    id: 'upload-errors',
    category: ArticleCategory.Troubleshooting,
    title: 'Fixing failed uploads',
    summary: 'Why large files can fail to upload, and how to get them through.',
    body: [
      'Files up to 25 MB are supported. Larger files, or slow connections, can make an upload fail.',
      'Try a smaller file or a wired connection. If it keeps failing, tell us which file and browser you use.',
    ],
  },
];

/** The articles shown on the new-conversation screen. */
export const POPULAR = [
  'charged-twice',
  'understanding-invoice',
  'billing-cycle',
];

/** Suggested articles for a conversation, by its topic. */
export const SUGGESTED: Record<ConversationTopic, string[]> = {
  [ConversationTopic.Billing]: [
    'charged-twice',
    'understanding-invoice',
    'billing-cycle',
    'payment-failed',
  ],
  [ConversationTopic.Account]: [
    'reset-password',
    'export-data',
    'billing-cycle',
  ],
  [ConversationTopic.Problem]: [
    'upload-errors',
    'payment-failed',
    'reset-password',
  ],
  [ConversationTopic.Plans]: ['billing-cycle', 'understanding-invoice'],
};
