import { readFileSync } from "node:fs";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { dataDirectory } from "../src/server/db";
try {
  const connection = JSON.parse(
    readFileSync(join(dataDirectory(), "runtime.json"), "utf8"),
  ) as { pid: number; origin: string; key: string; browserAccess?: boolean };
  process.kill(connection.pid, 0);
  const url = connection.browserAccess
    ? connection.origin
    : `${connection.origin}/connect?key=${connection.key}`;
  const orca = process.argv.includes("--orca");
  const command = orca
    ? process.env.ORCA_CLI_COMMAND ||
      (process.env.ORCA_DEV_REPO_ROOT
        ? "orca-dev"
        : process.platform === "linux"
          ? "orca-ide"
          : "orca")
    : process.platform === "darwin"
      ? "open"
      : process.platform === "win32"
        ? "explorer.exe"
        : "xdg-open";
  const child = spawn(
    command,
    orca
      ? [
          "tab",
          "create",
          "--url",
          url,
          "--worktree",
          `path:${process.cwd()}`,
          "--json",
        ]
      : [url],
    {
      stdio: "ignore",
      detached: !orca,
      shell: false,
    },
  );
  child.once("error", () => {
    console.error(
      orca
        ? "Could not launch Orca's browser. Open the local app address directly in any browser."
        : "Could not launch your default browser. Check your browser installation and try again.",
    );
    process.exitCode = 1;
  });
  if (orca)
    child.once("exit", (code) => {
      if (code !== 0) {
        console.error(
          "Could not open the Orca tab. Ensure Orca is running with this project open.",
        );
        process.exitCode = 1;
      }
    });
  else child.unref();
  console.log(
    orca
      ? "Opening Kynetic in Orca's browser…"
      : "Opening the local Kynetic workspace in your default browser…",
  );
} catch {
  console.error(
    process.argv.includes("--dev")
      ? "No running development workspace found. Start it with pnpm dev:browser."
      : "No running workspace found. Run pnpm start, then pnpm open.",
  );
  process.exitCode = 1;
}
