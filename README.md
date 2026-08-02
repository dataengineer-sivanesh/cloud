# CloudLedger

A Wikipedia-style reference for cloud cost optimization — Azure, AWS, GCP, and Databricks.
Left-hand menu: **Provider → Category → Service**. Right pane: what the service does, where
its cost hides (bottlenecks), how to avoid them, and a concrete optimization playbook.

No build step, no backend, no database. It's plain HTML/CSS/JS, so it's free to host and works
on mobile automatically.

## Run it locally

Any static file server works. From this folder:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in a browser.

(You can also just double-click `index.html` — it works fully offline too, except for the
Google Fonts, which need internet.)

## Put it on GitHub + host it free (GitHub Pages)

1. Create a new repo on GitHub, e.g. `cloudledger` (public repo — Pages on free plans requires public,
   unless you have GitHub Pro/Team/Enterprise).
2. Upload these files to the repo root: `index.html`, `styles.css`, `app.js`, `data.js`, `README.md`.
   - Easiest way if you don't use git day-to-day: on the repo page, click **Add file → Upload files**,
     drag all five files in, and commit.
   - Or with git:
     ```bash
     git init
     git add .
     git commit -m "Initial CloudLedger site"
     git branch -M main
     git remote add origin https://github.com/YOUR-USERNAME/cloudledger.git
     git push -u origin main
     ```
3. In the repo, go to **Settings → Pages**.
4. Under "Build and deployment", set **Source** to `Deploy from a branch`, branch `main`, folder `/ (root)`.
5. Save. GitHub gives you a URL like `https://YOUR-USERNAME.github.io/cloudledger/` within a minute or two.
6. Open that URL on your phone — it's fully responsive already (hamburger menu, off-canvas sidebar).

That's it — no server to manage, and it auto-redeploys every time you push a change to `main`.

## Adding more services

Everything is driven by `data.js`. To add a new service, copy an existing service object inside
the right provider/category block:

```js
{
  id: "new-service-id",
  name: "Display Name",
  summary: "One-line summary shown under the title.",
  whatItDoes: "A paragraph describing the service.",
  bottlenecks: [
    { title: "Bottleneck name", detail: "Why it happens / what it costs you." }
  ],
  howToAvoid: [
    "A short actionable bullet."
  ],
  costOptimization: [
    { title: "Lever name", detail: "How to apply it and the expected impact." }
  ],
  tags: ["Short", "Tag", "List"]
}
```

To add a whole new category, copy a `{ id, name, services: [...] }` block inside a provider's
`categories` array. To add a whole new provider, copy a top-level provider block. No changes to
`app.js`, `styles.css`, or `index.html` are needed — the sidebar tree and pages build themselves
from whatever is in `data.js`.

## Stack

- Plain HTML / CSS / vanilla JS — no framework, no build step, no dependencies to install.
- Hash-based routing (`#/azure/compute/vm`) so every page is a shareable, bookmarkable link.
- Client-side search filters the sidebar tree live.
- Mobile: sticky top bar + off-canvas sidebar drawer under ~860px width.
