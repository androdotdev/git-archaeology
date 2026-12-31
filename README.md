# Git Archaeology

Explore a public GitHub repository one block at a time. Mine five artifact cards, follow the evidence back to real commits, and save a repository personality card as a PNG.

## Local development

Use Node.js 22.12 or later and npm.

```sh
npm ci
npm run dev
```

Saved and popular digs work without credentials. For live digs, copy `.dev.vars.example` to `.dev.vars` and set `GITHUB_TOKEN` to a read-only token limited to public repositories. Vite can also use the server environment or an existing local GitHub CLI login. Keep the development server on loopback. Never give the token a VITE_ prefix.

## Cloudflare Pages

Use [Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/) with the following settings.

| Setting | Value |
| --- | --- |
| Project name | git-archaeology |
| Production branch | main |
| Root | Repository root |
| Build command | npm run build |
| Build output | dist |

Set **GITHUB_TOKEN** as an encrypted Pages Functions secret in the production environment, then redeploy. Configure previews separately only if needed. The static site and bundled digs work without it. Keep the secret out of source control and client code.

The [Wrangler configuration](https://developers.cloudflare.com/pages/functions/wrangler-configuration/) points at the built assets. Only /api/* invokes Functions. For optional result caching, add a kv_namespaces entry in wrangler.jsonc with binding DIGS and your namespace ID. Reports are cached by repository and head SHA for seven days. A live lookup still fetches the first page to check visibility and HEAD. Rate-limit /api/dig before opening access broadly because visitors share the GitHub quota.

Use `npm run pages:dev` to build and preview with the Cloudflare runtime. For a direct upload to an existing Pages project, authenticate Wrangler and run `npm run pages:deploy` from the repository root. Uploading dist alone omits the server function.

## Checks

- `npm test` runs the rules and API tests.
- `npm run check` also builds the frontend and compiles the Pages Function.
- `npm run test:browser` checks cached digs, mining, export and a live lookup. Start Vite at http://127.0.0.1:5173 with live access and install Playwright Chromium first. Set CHROME to use an existing Chromium executable.

## Data and scope

- **src/** contains the React app, sound, motion and saved reports.
- **src/engine/** scores discoveries and assigns playful repository personalities. Scores reflect rule weights, not measured probabilities.
- **functions/api/dig.js** reads the default branch via GitHub GraphQL, 100 commits per page pinned to a SHA. Histories beyond 3,000 commits are marked partial and omit Big Bang and Lone Visitor.

## Daily popular digs

The [refresh workflow](.github/workflows/popular.yml) runs at 00:17 UTC daily or via **Actions → Refresh popular digs → Run workflow**. It uses the temporary Actions token, checks the reports, and pushes only the snapshot to main for the next Pages build. A failed run leaves the last complete snapshot available.

The home page deals six repos at a time. Shuffle cycles through 30 before repeating. Matching pasted GitHub URLs and owner/repo names use the bundled popular or saved reports without calling the server. Popular reports take priority. Other repositories use the live API.

Selection uses GitHub star order among public, non-archived JavaScript or TypeScript repos under 5,000 KB with over 10,000 stars, 50–600 reachable commits and at least five finds. The generator scans up to 20 search pages with a conservative budget of 650 estimated history pages. Unchanged commit SHAs reuse reports.

To refresh manually, set GITHUB_TOKEN in the shell or use a local GitHub login and run `npm run refresh:popular`. After changing detection rules, use `npm run refresh:popular -- --force` and commit the new snapshot.

## Artwork credit

- ["Minecraft Grass Block"](https://skfb.ly/6QSz7) by Render at Night, licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).
- ["Minecraft-stone-block"](https://skfb.ly/ooKLE) by momo, licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).

- [Minecraft Coal Ore](https://skfb.ly/ovsWs), [Minecraft Iron Ore](https://skfb.ly/ovsWr), [Minecraft Gold Ore](https://skfb.ly/ovsW7) and [Minecraft Diamond Ore](https://skfb.ly/ovsWn) by Coller, licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).
- [Minecraft Bedrock Block](https://skfb.ly/putXT) by Pumpkin, licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).

The app centers, scales, lights and animates models at runtime. If minecraft_iron_ore.glb is absent, the iron layer uses a recolored copy of Coller’s gold ore. The original files are unchanged.

The historical [block index](docs/block-index.jpg) shows the separated blocks from [Minecraft Block Assets](https://skfb.ly/oqTqH) by Mehdi Mirzaie, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Playing and testing

Daily mystery gives five repo choices and reveals another clue after each miss. The journal records finds on reaching bedrock, including secret combinations. XP and guesses are stored locally in this browser. The five original saved demos predate the extra commit checks. Popular and live digs support the new rules.

The 3D scene loads on demand and keeps a lightweight SVG fallback. Run `npm run test:3d` against the local Vite server for the six mining layers and the bedrock finish. The regular smoke test exercises the fallback.
