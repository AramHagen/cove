import express from 'express';

const app = express();
const PORT = process.env.PORT || 4000;

app.get('/', (_req, res) => {
  res.json({ status: 'ok', service: 'cove-api' });
});

app.listen(PORT, () => {
  console.log(`Cove API listening on port ${PORT}`);
});
