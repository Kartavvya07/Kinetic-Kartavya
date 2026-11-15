import { cp, mkdir, rm, writeFile, readFile } from "node:fs/promises";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { packager } from "@electron/packager";
if (process.platform !== "linux" || process.arch !== "x64")
  throw new Error("Packaging is currently validated for Linux x64 only.");
const stage = join(process.cwd(), "release/stage");
await rm(stage, { recursive: true, force: true });
await mkdir(stage, { recursive: true });
for (const item of [
  ".next",
  "dist",
  "public",
  "desktop",
  "migrations",
  "next.config.mjs",
])
  await cp(item, join(stage, item), {
    recursive: true,
    filter: (path) => !path.includes("/cache"),
  });
const manifest = JSON.parse(await readFile("package.json", "utf8"));
await writeFile(
  join(stage, "package.json"),
  JSON.stringify({
    ...manifest,
    productName: "Kynetic",
    main: "desktop/main.cjs",
    scripts: {},
  }),
);
await cp("pnpm-lock.yaml", join(stage, "pnpm-lock.yaml"));
const installed = spawnSync(
  "pnpm",
  [
    "install",
    "--prod",
    "--frozen-lockfile",
    "--node-linker=hoisted",
    "--ignore-scripts",
  ],
  {
    cwd: stage,
    stdio: "inherit",
    shell: false,
  },
);
if (installed.status !== 0)
  throw new Error("Could not prepare production dependencies.");
const output = await packager({
  dir: stage,
  out: join(process.cwd(), "release"),
  name: "Kynetic",
  platform: "linux",
  arch: "x64",
  electronVersion: manifest.devDependencies.electron,
  asar: false,
  overwrite: true,
  prune: false,
});
console.log(`Packaged local app: ${output.join(", ")}`);
await rm(stage, { recursive: true, force: true });
