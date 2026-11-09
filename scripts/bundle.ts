import { build } from "esbuild";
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
