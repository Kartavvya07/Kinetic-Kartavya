import { constants } from "node:fs";
import { realpath, open, stat } from "node:fs/promises";
import { relative, resolve, isAbsolute, sep } from "node:path";
import { homedir } from "node:os";
import { createHash } from "node:crypto";
import type { FileSnapshot } from "../modules/types";
export class DomainError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
export const requireValue = (
  value: unknown,
  message: string,
): asserts value => {
  if (!value) throw new DomainError(message);
};
export function inside(root: string, path: string) {
  const rel = relative(root, path);
  return !!rel && !isAbsolute(rel) && rel !== ".." && !rel.startsWith(".." + sep);
}
const excluded =
  /(^|\/)(\.git|node_modules|vendor|dist|build|\.next|\.env[^/]*|\.ssh|\.aws|credentials[^/]*|secrets?[^/]*)(\/|$)|\.(pem|key|p12|sqlite|db|log)$/i;
export const isExcluded = (path: string) => excluded.test(path);
export async function projectRoot(path: string) {
  try {
    const root = await realpath(
      path === "~"
        ? homedir()
        : path.startsWith("~/")
          ? resolve(homedir(), path.slice(2))
          : path,
    );
    if (!(await stat(root)).isDirectory()) throw new Error();
    return root;
  } catch {
    throw new DomainError("Choose an accessible local project directory.");
  }
}
export async function capture(
  root: string,
  paths: string[],
): Promise<FileSnapshot[]> {
  const canonical = await projectRoot(root);
  if (canonical !== root)
    throw new DomainError(
      "Project root changed. Re-add the project explicitly.",
    );
  if (
    !paths.length ||
    paths.length > 20 ||
    new Set(paths).size !== paths.length
  )
    throw new DomainError("Select 1–20 unique relative text files.");
  const files: FileSnapshot[] = [];
  let total = 0;
  for (const path of paths) {
    if (
      path.length > 500 ||
      path.includes("\\") ||
      path.split("/").includes("..") ||
      isAbsolute(path) ||
      excluded.test(path)
    )
      throw new DomainError(
        "A selected path is excluded or outside the project.",
      );
    let resolved: string;
    try {
      resolved = await realpath(resolve(root, path));
    } catch {
      throw new DomainError(
        "A selected file is unavailable. Select files and refresh again.",
      );
    }
    if (!inside(root, resolved) || excluded.test(relative(root, resolved).split(sep).join("/")))
      throw new DomainError(
        "Symlink escapes or excluded files are not allowed.",
      );
    const handle = await open(
      resolved,
      constants.O_RDONLY |
        (constants.O_NONBLOCK ?? 0) |
        (constants.O_NOFOLLOW ?? 0),
    );
    try {
      // Revalidate after opening to reject a symlink swap during selection.
      if ((await realpath(resolve(root, path))) !== resolved)
        throw new DomainError("Selected file changed during capture.");
      if (
        process.platform === "linux" &&
        !inside(root, await realpath(`/proc/self/fd/${handle.fd}`))
      )
        throw new DomainError("Opened file escaped project.");
      const info = await handle.stat();
      if (!info.isFile() || info.size > 100_000)
        throw new DomainError(
          "Each selected file must be a text file under 100 KB.",
        );
      const buffer = Buffer.alloc(100_001);
      const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
      total += bytesRead;
      if (
        bytesRead > 100_000 ||
        total > 500_000 ||
        buffer.subarray(0, bytesRead).includes(0)
      )
        throw new DomainError(
          "Selected context must be text under 500 KB in total.",
        );
      const content = new TextDecoder("utf-8", { fatal: true }).decode(
        buffer.subarray(0, bytesRead),
      );
      files.push({
        path,
        content,
        hash: createHash("sha256").update(content).digest("hex"),
      });
    } finally {
      await handle.close();
    }
  }
  return files;
}
export const digest = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
