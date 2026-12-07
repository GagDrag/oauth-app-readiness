import { writeFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// Bundles the agent function into Vercel's Build Output API layout (ADR 0011). vercel.json makes this the build command, and Vercel
// deploys .vercel/output as it is: one Node function at /api/run and no static files, so the Vite app is never built on Vercel.
// Bundled, because the agent's imports have no file extensions, which Node's own ESM loader would refuse.
const OUT = '.vercel/output';
const FUNC = `${OUT}/functions/api/run.func`;

export default defineConfig({
  publicDir: false,
  build: {
    ssr: 'fn/vercel.ts',
    outDir: FUNC,
    emptyOutDir: true,
    target: 'node24',
    rolldownOptions: { output: { entryFileNames: 'index.mjs', format: 'es' } },
  },
  ssr: { target: 'node', noExternal: true },
  plugins: [
    {
      name: 'vercel-build-output',
      closeBundle() {
        // maxDuration: a run takes 40 to 70 s, up to about 150 s with one research retry; Hobby allows 300.
        const vc = { runtime: 'nodejs24.x', handler: 'index.mjs', launcherType: 'Nodejs', maxDuration: 240, supportsResponseStreaming: true };
        writeFileSync(`${FUNC}/.vc-config.json`, JSON.stringify(vc, null, 2));
        writeFileSync(`${OUT}/config.json`, JSON.stringify({ version: 3 }, null, 2));
      },
    },
  ],
});
