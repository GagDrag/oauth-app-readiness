# OAuth app readiness

## Dev

The site and its API run as one Cloudflare Worker. The agent run is a separate Node function (ADR 0011). Locally, copy `.dev.vars.example` to `.dev.vars`, fill it in, and start both in two terminals:

```sh
npm run dev:fn   # the agent function, a plain Node server on http://localhost:8788/api/run
npm run dev      # the site and the Worker (Vite with the Cloudflare plugin), which calls RUN_FN_URL
```

Deploy the function prebuilt, so Vercel gets only `.vercel/output` and never the source or `.dev.vars`:

```sh
npm run build:fn
npx vercel deploy --prebuilt --prod --yes
```

- The Vercel project is oauth-app-readiness-agent, already created and linked; deployed with no env vars it is Ready and answers 404 on every path.
- `vercel link` writes a `.env.local` holding a token; `.gitignore` and `.vercelignore` cover it, and it is deleted after each link.
