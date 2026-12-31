# Git Archaeology

Git Archaeology turns a public GitHub repository’s commit history into a digging game. Break blocks to discover the longest stretch of silence, the busiest hour, or a “final fix” that needed another fix. Each discovery links back to the commits behind it.

Reach bedrock to unlock a shareable personality card for the repo.

## Run locally

You'll need Node.js 22.12 or later and npm.

```sh
git clone https://github.com/androdotdev/git-archaeology.git
cd git-archaeology
npm ci
npm run dev
```

Open the URL Vite prints and pick a **Popular dig** to play without a GitHub token.

To explore other public repositories, sign in with `gh auth login` or copy `.dev.vars.example` to `.dev.vars` and set `GITHUB_TOKEN` to a read-only GitHub token. Restart the dev server after changing the file.

[Development and deployment](docs/development.md) · [Artwork credits](docs/credits.md)
