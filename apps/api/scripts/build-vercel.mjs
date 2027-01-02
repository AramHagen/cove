// Builds the API for Vercel, in its Build Output API layout: one Node.js
// function, bundled with esbuild (shared packages' TypeScript included), that
// answers every path. Run with `pnpm --filter api build`.
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

const OUTPUT = new URL('../.vercel/output/', import.meta.url);
const FUNCTION = new URL('functions/index.func/', OUTPUT);

await rm(OUTPUT, { recursive: true, force: true });
await mkdir(FUNCTION, { recursive: true });

await build({
  entryPoints: [new URL('../src/serverless.ts', import.meta.url).pathname],
  outfile: new URL('index.mjs', FUNCTION).pathname,
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  // Some packages are CommonJS and require Node's own modules.
  banner: {
    js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
  },
  // MongoDB's optional add-ons, loaded only if installed; Cove uses none.
  external: [
    '@aws-sdk/credential-providers',
    '@mongodb-js/zstd',
    'kerberos',
    'mongodb-client-encryption',
    'snappy',
    'socks',
  ],
  sourcemap: 'linked',
  logLevel: 'warning',
});

await writeFile(
  new URL('.vc-config.json', FUNCTION),
  JSON.stringify(
    {
      runtime: 'nodejs22.x',
      handler: 'index.mjs',
      launcherType: 'Nodejs',
      // AI replies stream in as they're written.
      supportsResponseStreaming: true,
      maxDuration: 60,
    },
    null,
    2,
  ),
);

await writeFile(
  new URL('config.json', OUTPUT),
  JSON.stringify(
    { version: 3, routes: [{ src: '/(.*)', dest: '/index' }] },
    null,
    2,
  ),
);

console.log('Built the API for Vercel in .vercel/output');
