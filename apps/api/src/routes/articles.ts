import { POPULAR } from '@cove/seed-data';
import { Router } from 'express';
import { notFound } from '../http-error.js';
import { ArticleModel } from '../models/article.js';
import { toArticle } from '../serialize.js';

export const articles = Router();

/** Article ids are short, readable slugs, e.g. "charged-twice". */
const SLUG = /^[a-z0-9-]{1,80}$/;

// The most read articles, for the new-conversation screen.
articles.get('/', async (_req, res) => {
  const found = await ArticleModel.find({ _id: { $in: POPULAR } }).lean();
  res.json(
    POPULAR.flatMap((id) => {
      const article = found.find((a) => a._id === id);
      return article ? [toArticle(article)] : [];
    }),
  );
});

articles.get('/:id', async (req, res) => {
  const id = req.params.id;
  const article = SLUG.test(id) && (await ArticleModel.findById(id).lean());
  if (!article) throw notFound('Article');
  res.json(toArticle(article));
});
