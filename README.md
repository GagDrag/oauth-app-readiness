# OAuth app readiness

## Dev

The site and its API run as one Cloudflare Worker. The agent run is a separate Node function (ADR 0011). Locally, copy `.dev.vars.example` to `.dev.vars`, fill it in, and start both in two terminals:

```sh
npm run dev:fn   # the agent function, a plain Node server on http://localhost:8788/api/run
npm run dev      # the site and the Worker (Vite with the Cloudflare plugin), which calls RUN_FN_URL
```
