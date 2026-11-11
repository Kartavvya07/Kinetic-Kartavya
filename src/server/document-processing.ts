import { Worker } from "node:worker_threads";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { DomainError } from "./files";
export const embeddingModel =
  "Xenova/all-MiniLM-L6-v2@751bff37182d3f1213fa05d7196b954e230abad9:q8";
export type Embed = (texts: string[]) => Promise<number[][]>;
function worker(cache: string) {
  mkdirSync(cache, { recursive: true, mode: 0o700 });
  const source = join(process.cwd(), "src/server/document-worker.mjs");
  return new Worker(
    existsSync(source)
      ? source
      : join(process.cwd(), "dist/document-worker.mjs"),
    {
      workerData: { cache },
      resourceLimits: { maxOldGenerationSizeMb: 256 },
      stdout: true,
      stderr: true,
    },
  );
}
function call<T>(
  w: Worker,
  request: unknown,
  timeout: number,
  signal?: AbortSignal,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const finish = (error?: Error, value?: T) => {
      clearTimeout(timer);
      w.off("message", message);
      w.off("error", failed);
      w.off("exit", exited);
      signal?.removeEventListener("abort", aborted);
      if (error) {
        void w.terminate();
        reject(error);
      } else resolve(value!);
    };
    const failed = () =>
      finish(
        new DomainError(
          "Document processing failed. Retry or use a smaller document.",
        ),
      );
    const exited = () => failed();
    const aborted = () =>
      finish(new DomainError("Document processing cancelled."));
    const message = (r: { error?: string; value: T }) =>
      r.error ? finish(new DomainError(r.error)) : finish(undefined, r.value);
    const timer = setTimeout(
      () =>
        finish(
          new DomainError("Document processing timed out. Retry indexing."),
        ),
      timeout,
    );
    w.once("message", message);
    w.once("error", failed);
    w.once("exit", exited);
    signal?.addEventListener("abort", aborted, { once: true });
    if (signal?.aborted) aborted();
    else w.postMessage(request);
  });
}
export async function parseDocument(
  cache: string,
  extension: string,
  data: Uint8Array,
  signal?: AbortSignal,
) {
  const w = worker(cache);
  try {
    return await call<string>(
      w,
      { type: "parse", extension, data },
      20000,
      signal,
    );
  } finally {
    await w.terminate();
  }
}
export class LocalEmbeddings {
  private current?: Worker;
  private pending: Promise<unknown> = Promise.resolve();
  private stopped = false;
  private queued = 0;
  constructor(readonly cache: string) {}
  embed: Embed = (texts) => {
    if (this.queued >= 8)
      return Promise.reject(
        new DomainError("Document retrieval is busy. Retry shortly.", 429),
      );
    if (
      !texts.length ||
      texts.length > 8 ||
      texts.some((text) => text.length > 2000)
    )
      return Promise.reject(
        new DomainError("Embedding input exceeds document processing limits."),
      );
    this.queued++;
    const next = this.pending.then(async () => {
      if (this.stopped) throw new DomainError("App is shutting down.");
      const w = (this.current ||= worker(this.cache));
      try {
        return await call<number[][]>(w, { type: "embed", texts }, 180000);
      } catch (e) {
        if (this.current === w) this.current = undefined;
        throw e;
      }
    });
    const result = next.finally(() => {
      this.queued--;
    });
    this.pending = result.catch(() => {});
    return result;
  };
  async stop() {
    this.stopped = true;
    await this.current?.terminate();
    this.current = undefined;
    await this.pending;
  }
}
