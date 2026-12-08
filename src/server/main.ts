import next from "next";
import { spawn } from "node:child_process";
import { Store } from "./db";
import { createRuntime } from "./runtime";
async function main() {
  const dev = process.argv.includes("--dev");
  const port = dev ? Number(process.env.PORT || 3000) : 0;
  if (
    !Number.isInteger(port) ||
    port < 0 ||
    port > 65535 ||
    (dev && port === 0)
  )
    throw new Error("PORT must be an integer from 1 to 65535.");
  const nextApp = next({ dev, hostname: "127.0.0.1", port });
  await nextApp.prepare();
  const store = new Store();
  const parent = (
    process as NodeJS.Process & {
      parentPort?: {
        postMessage: (value: unknown) => void;
        on: (
          event: string,
          handler: (message: {
            data: { type: string; id: string; path: string | null };
          }) => void,
        ) => void;
      };
    }
  ).parentPort;
  const picks = new Map<string, (path: string | null) => void>();
  parent?.on("message", (message) => {
    if (message.data?.type === "directory-selected") {
      picks.get(message.data.id)?.(message.data.path);
      picks.delete(message.data.id);
    }
  });
  const runtime = await createRuntime({
    chooseDirectory: parent
      ? () =>
          new Promise<string | null>((resolve) => {
            const id = crypto.randomUUID();
            picks.set(id, resolve);
            parent.postMessage({ type: "choose-directory", id });
            setTimeout(() => {
              if (picks.has(id)) {
                picks.delete(id);
                resolve(null);
              }
            }, 120000).unref();
          })
      : undefined,
    store,
    handler: nextApp.getRequestHandler(),
    lock: true,
    port: dev ? port : undefined,
    browserAccess: dev,
  });
  console.log(
    dev
      ? `Kynetic is ready at ${runtime.origin}. Open this address in any browser. UI edits reload automatically.`
      : `Kynetic is listening locally at ${runtime.origin}. Run pnpm open to enter this workspace.`,
  );
  const ready = {
    type: "ready",
    url: `${runtime.origin}/connect?key=${runtime.bootstrap}`,
  };
  process.send?.(ready);
  (
    process as NodeJS.Process & {
      parentPort?: { postMessage: (value: unknown) => void };
    }
  ).parentPort?.postMessage(ready);
  let closing = false;
  async function close() {
    if (closing) return;
    closing = true;
    await runtime.close();
    await nextApp.close();
    store.close();
    process.exit(0);
  }
  parent?.on("message", ({ data }) => {
    if (data.type === "shutdown") void close();
  });
  process.on("SIGTERM", () => void close());
  process.on("SIGINT", () => void close());
  process.on("disconnect", () => void close());
  if (dev && process.argv.includes("--open")) {
    const opener = spawn(
      process.execPath,
      ["--import", "tsx", "scripts/open.ts", "--dev", "--orca"],
      { stdio: "inherit", shell: false },
    );
    const failed = () =>
      console.error(
        `Orca did not open. Open ${runtime.origin} directly in any browser.`,
      );
    opener.once("error", failed);
    opener.once("exit", (code) => {
      if (code !== 0) failed();
    });
  }
}
void main().catch(() => {
  console.error(
    "Kynetic could not start. Check the runtime and whether this workspace is already open.",
  );
  process.exit(1);
});
