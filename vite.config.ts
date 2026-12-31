import { defineConfig } from "vite";
import { parseEnv } from "node:util";
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { onRequestGet } from "./functions/api/dig.ts";
export default defineConfig({
  plugins: [
    {
      name: "local-digs",
      configureServer(server) {
        server.middlewares.use("/api/dig", async (req, res) => {
          let token =
            process.env.GITHUB_TOKEN ||
            (existsSync(".dev.vars")
              ? parseEnv(readFileSync(".dev.vars", "utf8")).GITHUB_TOKEN
              : undefined);
          if (!token)
            try {
              token = execFileSync("gh", ["auth", "token"], {
                encoding: "utf8",
                stdio: ["ignore", "pipe", "ignore"],
              }).trim();
            } catch {}
          const r = await onRequestGet({
            request: new Request(new URL(req.url ?? "/", "http://localhost")),
            env: { GITHUB_TOKEN: token },
          });
          res.writeHead(r.status, { "Content-Type": "application/json" });
          res.end(await r.text());
        });
      },
    },
  ],
});
