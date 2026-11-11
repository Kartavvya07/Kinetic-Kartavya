import { build } from "esbuild";
import { copyFile } from "node:fs/promises";
await build({
  entryPoints: { server: "src/server/main.ts", mcp: "src/mcp/main.ts" },
  bundle: true,
  platform: "node",
  format: "cjs",
  outdir: "dist",
  outExtension: { ".js": ".cjs" },
  packages: "external",
  target: "node22",
});
await copyFile("src/server/document-worker.mjs", "dist/document-worker.mjs");
