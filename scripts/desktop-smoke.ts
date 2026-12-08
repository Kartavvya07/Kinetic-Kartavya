import { mkdtemp, rm, access } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { boundedProcess } from "../src/agents/process";
const directory = await mkdtemp(join(tmpdir(), "kynetic-desktop-smoke-"));
try {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    KYNETIC_DATA_DIR: directory,
    KYNETIC_DESKTOP_SMOKE: "1",
    XDG_CONFIG_HOME: join(directory, "desktop-config"),
  };
  delete env.ELECTRON_RUN_AS_NODE;
  const output = await boundedProcess(
    join(process.cwd(), process.platform === "win32" ? "release/Kynetic-win32-x64/Kynetic.exe" : "release/Kynetic-linux-x64/Kynetic"),
    [`--user-data-dir=${join(directory, "electron-profile")}`],
    { cwd: process.cwd(), env, timeout: 65000, limit: 256000 },
  );
  const result = JSON.parse(output.trim()) as {
    desktopSmoke?: boolean;
    node?: string;
    title?: string;
    runtime?: string;
    electron?: string;
  };
  if (
    !result.desktopSmoke ||
    result.node !== "undefined" ||
    !result.title?.includes("Kynetic")
  )
    throw new Error("Renderer isolation smoke failed.");
  await access(join(directory, "kynetic.sqlite"));
  let metadata = false;
  try {
    await access(join(directory, "runtime.json"));
    metadata = true;
  } catch {}
  if (metadata) throw new Error("Runtime metadata was not cleaned up.");
  console.log(
    "Packaged desktop launch, SQLite persistence, renderer isolation and shutdown: passed.",
  );
  console.log(
    `Runtime: Node ${result.runtime}; Electron ${result.electron}; ${process.platform} ${process.arch}.`,
  );
} finally {
  await rm(directory, { recursive: true, force: true });
}
