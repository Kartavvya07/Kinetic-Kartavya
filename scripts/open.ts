import { readFileSync } from "node:fs";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { dataDirectory } from "../src/server/db";
const connection = JSON.parse(
  readFileSync(join(dataDirectory(), "runtime.json"), "utf8"),
) as { pid: number; origin: string; key: string };
process.kill(connection.pid, 0);
const url = `${connection.origin}/connect?key=${connection.key}`;
const command =
  process.platform === "darwin"
    ? "open"
    : process.platform === "win32"
      ? "explorer.exe"
      : "xdg-open";
const child = spawn(command, [url], {
  stdio: "ignore",
  detached: true,
  shell: false,
});
child.unref();
console.log("Opened the local Kynetic workspace.");
