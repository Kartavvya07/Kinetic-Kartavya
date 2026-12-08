import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { packager } from "@electron/packager";

const platform = process.platform;
if ((platform !== "linux" && platform !== "win32") || process.arch !== "x64")
  throw new Error("Build on an x64 Windows or Linux machine.");
const pnpm = process.env.npm_execpath;
if (!pnpm) throw new Error("Run the packager with pnpm package.");
const stage = await mkdtemp(join(tmpdir(), "kynetic-package-"));
const release = resolve("release");
try {
  for (const item of [".next", "dist", "public", "desktop", "migrations", "next.config.mjs", "pnpm-lock.yaml"])
    await cp(item, join(stage, item), {
      recursive: true,
      filter: (path) => !["cache", "dev", "trace", "trace-build", "diagnostics", "types"].includes(basename(path)) && !path.endsWith(".nft.json"),
    });
  const manifest = JSON.parse(await readFile("package.json", "utf8"));
  await writeFile(join(stage, "package.json"), JSON.stringify({
    ...manifest, productName: "Kynetic", main: "desktop/main.cjs", scripts: {},
  }));
  execFileSync(process.execPath, [pnpm, "install", "--prod", "--frozen-lockfile", "--node-linker=hoisted", "--ignore-scripts"], { cwd: stage, stdio: "inherit" });
  await mkdir(release, {recursive: true});
  const [folder] = await packager({
    dir: stage, out: release, name: "Kynetic", platform, arch: "x64",
    electronVersion: manifest.devDependencies.electron, asar: false,
    overwrite: true, prune: false,
  });
  const archive = platform === "win32" ? "Kynetic-Windows-x64.zip" : "Kynetic-Linux-x64.tar.gz";
  execFileSync("tar", [platform === "win32" ? "-acf" : "-czf", join(release, archive), "-C", release, basename(folder)], {stdio: "inherit"});
  console.log(join(release, archive));
} finally {
  await rm(stage, {recursive: true, force: true, maxRetries: 3});
}
