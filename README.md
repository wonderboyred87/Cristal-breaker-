# Crystal Breaker

A 2D mining, smashing, crafting, and crystal collection adventure across ten vibrant fantasy realms, built with React, TypeScript, Tailwind CSS, and Vite.

## Play Live on GitHub Pages

1. Push this project to your GitHub repository on the `main` branch (make sure **all files**, including the hidden `.github/workflows/deploy.yml` file, are included).
2. On GitHub, open your repository and go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Open the **Actions** tab to watch the **Deploy to GitHub Pages** workflow run (about 1–2 minutes).
5. Once it finishes, your game is live at:
   ```text
   https://<your-username>.github.io/<your-repository-name>/
   ```

> **Tip:** Every future push to `main` automatically rebuilds and updates your live link. You can also trigger a deploy anytime from **Actions → Deploy to GitHub Pages → Run workflow**.

## Local Development

```bash
npm install
npm run dev
```

To build a production bundle:

```bash
npm run build
npm run preview
```

To run the unit tests:

```bash
npx tsx --test src/data/*.test.ts src/utils/*.test.ts
```

## Notes

- **Zero backend or API keys required** — everything runs client-side in the browser and saves progress automatically in `localStorage`.
- **Subpath-safe assets** — all sprites, backgrounds, video, and audio resolve via `VITE_BASE_PATH` / `./` so the app works from any GitHub Pages repository URL.
- **No `.nojekyll` issues** — the workflow writes `dist/.nojekyll` automatically during deployment.
