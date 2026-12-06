// Local development: the agent function as a plain Node server, for wrangler dev to call (RUN_FN_URL in .dev.vars).
// npm run dev:fn  (= tsx --env-file=.dev.vars fn/serve.ts). Port: FN_PORT, default 8788.
import { createServer } from 'node:http';
import { listener } from './node';

const port = Number(process.env.FN_PORT ?? 8788);
// A long-lived process: work after the response needs no waitUntil here.
const handle = listener(() => {});
createServer((req, res) =>
  // One bad request (a client gone mid-body) must not take the dev server down with an unhandled rejection.
  handle(req, res).catch((err) => {
    console.error(err);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }),
).listen(port, () => console.log(`agent function on http://localhost:${port}/api/run`));
