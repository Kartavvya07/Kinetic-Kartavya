import { spawn } from "node:child_process";
import { z } from "zod";
import { boundedProcess, ProcessFailure } from "./process";
import type { ConversationProvider } from "./configured";

export type ModelCatalog = {
  models: { id: string; label: string }[];
  source: "installed" | "aliases" | "unavailable";
  reason?: string;
};
const entry = z.object({
  model: z.string().min(1).max(200),
  displayName: z.string().min(1).max(200),
  hidden: z.boolean().optional(),
});

// Only initialize and list models. No threads, inference, config writes or credentials.
export function codexModels(
  profile: string,
  cwd: string,
  signal: AbortSignal,
): Promise<ModelCatalog> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      "codex",
      [
        ...(profile ? ["--profile", profile] : []),
        "app-server",
        "--listen",
        "stdio://",
      ],
      {
        cwd,
        stdio: ["pipe", "pipe", "pipe"],
        shell: false,
        detached: process.platform !== "win32",
      },
    );
    let buffer = "",
      bytes = 0,
      catalog: ModelCatalog | undefined,
      failure: Error | undefined;
    let killTimer: ReturnType<typeof setTimeout> | undefined;
    const kill = (force = false) => {
      try {
        if (process.platform !== "win32" && child.pid)
          process.kill(-child.pid, force ? "SIGKILL" : "SIGTERM");
        else child.kill(force ? "SIGKILL" : "SIGTERM");
      } catch {
        /* process already exited */
      }
    };
    const stop = (error?: Error) => {
      if (killTimer) return;
      failure = error;
      kill();
      killTimer = setTimeout(() => kill(true), 1000);
    };
    const abort = () => stop(new ProcessFailure("cancelled"));
    const timer = setTimeout(() => stop(new ProcessFailure("timeout")), 10000);
    signal.addEventListener("abort", abort, { once: true });
    const send = (message: unknown) =>
      child.stdin.write(JSON.stringify(message) + "\n");
    child.stdin.on("error", () => {});
    child.on("spawn", () => {
      if (signal.aborted) {
        abort();
        return;
      }
      send({
        id: 1,
        method: "initialize",
        params: { clientInfo: { name: "kynetic-models", version: "0.1.0" } },
      });
    });
    child.stdout.on("data", (data: Buffer) => {
      bytes += data.length;
      if (bytes > 256000) {
        stop(new ProcessFailure("output_limit"));
        return;
      }
      if (killTimer) return;
      buffer += data.toString("utf8");
      let newline: number;
      while ((newline = buffer.indexOf("\n")) !== -1) {
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 1);
        try {
          const message = JSON.parse(line) as {
            id?: number;
            error?: unknown;
            result?: unknown;
          };
          if (message.id === 1) {
            if (message.error || !message.result)
              throw new Error("Model discovery initialization failed.");
            send({ method: "initialized" });
            send({
              id: 2,
              method: "model/list",
              params: { limit: 100, includeHidden: false },
            });
          } else if (message.id === 2) {
            if (message.error) throw new Error("Model discovery unavailable.");
            const result = z
              .object({ data: z.array(entry).max(100) })
              .parse(message.result);
            catalog = {
              source: "installed",
              models: result.data
                .filter((m) => !m.hidden)
                .map((m) => ({ id: m.model, label: m.displayName })),
            };
            stop();
            return;
          }
        } catch {
          stop(new Error("Invalid model discovery response."));
          return;
        }
      }
    });
    child.stderr.on("data", (data: Buffer) => {
      bytes += data.length;
      if (bytes > 256000) stop(new ProcessFailure("output_limit"));
    });
    const cleanup = () => {
      clearTimeout(timer);
      if (killTimer) clearTimeout(killTimer);
      signal.removeEventListener("abort", abort);
    };
    child.on("error", () => {
      cleanup();
      reject(new ProcessFailure("not_installed"));
    });
    child.on("close", () => {
      cleanup();
      if (failure) reject(failure);
      else if (catalog) resolve(catalog);
      else reject(new ProcessFailure("process_failed"));
    });
  });
}

export async function installedModels(
  provider: ConversationProvider,
  profile: string,
  cwd: string,
  signal: AbortSignal,
): Promise<ModelCatalog> {
  if (provider === "codex") return codexModels(profile, cwd, signal);
  // Documented native aliases, resolved by Claude's configured provider/account.
  if (provider === "claude") {
    await boundedProcess("claude", ["--version"], {
      cwd,
      signal,
      timeout: 5000,
      limit: 4000,
    });
    return {
      source: "aliases",
      models: [
        { id: "sonnet", label: "Sonnet" },
        { id: "opus", label: "Opus" },
        { id: "haiku", label: "Haiku" },
      ],
    };
  }
  const output = await boundedProcess("agy", ["models"], {
    cwd,
    signal,
    timeout: 10000,
    limit: 64000,
  });
  const models = output
    .replace(/\x1b\[[0-9;]*m/g, "")
    .split("\n")
    .flatMap((line) => {
      const match =
        /^\s*([a-zA-Z0-9][a-zA-Z0-9._:/@-]{1,199})(?:\t+| {2,})(.{1,200}?)\s*$/.exec(
          line,
        );
      return match ? [{ id: match[1], label: match[2] }] : [];
    })
    .slice(0, 100);
  if (!models.length)
    throw new Error("Model list unavailable for this installation.");
  return { source: "installed", models };
}
