# QueryLens — deploy to Vercel

A single-page app that reads any SQL query and returns a plain-English breakdown,
a live data-lineage schematic, a risk radar, and a runnable QC checklist. Powered
by Claude via a tiny serverless proxy so the API key stays server-side.

## Repo layout

```
querylens/
├─ index.html        ← the app (safe to be public — no key inside)
├─ api/analyze.js    ← serverless proxy; reads the key from an env var
├─ .gitignore        ← keeps .env and secrets out of git
└─ DEPLOY.md         ← this file
```

## Deploy steps

1. **Push to GitHub.** Create a repo (public is fine — there is no key in any file)
   and push these files at the root.

2. **Import into Vercel.** vercel.com → Add New → Project → pick the repo → Deploy.
   No framework, no build command, no root-directory change needed. Vercel serves
   `index.html` and auto-detects `api/analyze.js` as a function.

3. **Add your key as an environment variable** (this is the important part —
   the key goes here, never into a file):
   - Vercel → your project → Settings → Environment Variables
   - Name: `ANTHROPIC_API_KEY`
   - Value: your key (starts with `sk-ant-`)
   - Save.

4. **Redeploy** so the new variable takes effect: Deployments → latest → ⋯ → Redeploy.

5. **Test the live URL.** Open it, click *Load a sample* → *Read this query*, and
   confirm the report renders. Then open it in an incognito window to confirm a
   fresh visitor gets the same result.

## If the analysis fails with a model error

The default model is `claude-sonnet-4-6`. If your account uses a different model
string, add one more environment variable and redeploy — no code change:

- Name: `ANTHROPIC_MODEL`
- Value: a model available on your account (see current names at
  https://docs.claude.com/en/docs/about-claude/models)

## Security notes

- The API key lives only in Vercel's Environment Variables. It is never in the
  repo and never sent to the browser — `index.html` calls `/api/analyze`, and the
  proxy attaches the key server-side.
- Never paste the key into `index.html`, `api/analyze.js`, or any committed file.
- If a key is ever exposed, rotate it immediately in the Anthropic console.
