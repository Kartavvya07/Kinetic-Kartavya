import { spawn } from "node:child_process";
export class ProcessFailure extends Error {
  constructor(
    readonly kind:
      | "timeout"
      | "cancelled"
      | "output_limit"
      | "not_installed"
      | "process_failed",
    readonly code?: number | null,
  ) {
    super(kind);
  }
}
export async function boundedProcess(
  executable: string,
  args: string[],
  options: {
    cwd: string;
    input?: string;
    signal?: AbortSignal;
    timeout?: number;
    limit?: number;
    env?: NodeJS.ProcessEnv;
  },
): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(executable, args, {
      cwd: options.cwd,
      stdio: ["pipe", "pipe", "pipe"],
      shell: false,
      detached: process.platform !== "win32",
      env: options.env || process.env,
    });
    let stdout = "",
      size = 0,
      failure: ProcessFailure | undefined,
      killTimer: ReturnType<typeof setTimeout> | undefined;
    const kill = (force = false) => {
      try {
        if (process.platform !== "win32" && child.pid)
          process.kill(-child.pid, force ? "SIGKILL" : "SIGTERM");
        else child.kill(force ? "SIGKILL" : "SIGTERM");
      } catch {
        /* process already stopped */
      }
    };
    const stop = (reason: ProcessFailure) => {
      if (failure) return;
      failure = reason;
      kill();
      killTimer = setTimeout(() => kill(true), 1000);
    };
    const abort = () => stop(new ProcessFailure("cancelled"));
    options.signal?.addEventListener("abort", abort, { once: true });
    const timer = setTimeout(
      () => stop(new ProcessFailure("timeout")),
      options.timeout ?? 60000,
    );
    if (options.signal?.aborted) abort();
    for (const [stream, collect] of [
      [child.stdout, true],
      [child.stderr, false],
    ] as const)
      stream.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > (options.limit ?? 256000)) {
          stop(new ProcessFailure("output_limit"));
          return;
        }
        if (collect) stdout += chunk.toString("utf8");
      });
    child.on("error", () => {
      clearTimeout(timer);
      if (killTimer) clearTimeout(killTimer);
      options.signal?.removeEventListener("abort", abort);
      reject(new ProcessFailure("not_installed"));
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (killTimer) clearTimeout(killTimer);
      options.signal?.removeEventListener("abort", abort);
      if (failure) reject(failure);
      else if (code !== 0) reject(new ProcessFailure("process_failed", code));
      else resolve(stdout);
    });
    child.stdin.on("error", () => {});
    child.stdin.end(options.input || "");
  });
}
