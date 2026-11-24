import { DatabaseSync, backup } from "node:sqlite";
import {
  existsSync,
  readFileSync,
  renameSync,
  unlinkSync,
  chmodSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { DomainError } from "./files";
export async function restoreDatabase(directory: string, source: string) {
  const lock = join(directory, "runtime.json");
  if (existsSync(lock)) {
    const { pid } = JSON.parse(readFileSync(lock, "utf8")) as { pid: number };
    let live = false;
    try {
      process.kill(pid, 0);
      live = true;
    } catch {}
    if (live) throw new DomainError("Stop Kynetic before restoring.");
  }
  const target = join(directory, "kynetic.sqlite");
  if (resolve(source) === resolve(target))
    throw new DomainError("Choose a separate backup file.");
  const candidate = new DatabaseSync(source, { readOnly: true });
  let current: DatabaseSync | undefined;
  const temp = join(directory, "restore-pending.sqlite");
  try {
    if (
      (
        candidate.prepare("PRAGMA integrity_check").get() as {
          integrity_check: string;
        }
      ).integrity_check !== "ok" ||
      candidate.prepare("PRAGMA foreign_key_check").all().length
    )
      throw new DomainError("Backup consistency check failed.");
    const schema = candidate
      .prepare("SELECT value FROM meta WHERE key='schema'")
      .get() as { value: string } | undefined;
    if (schema?.value !== "1")
      throw new DomainError("Unsupported backup schema.");
    if (existsSync(target)) {
      current = new DatabaseSync(target, { readOnly: true });
      for (const row of current
        .prepare("SELECT key FROM meta WHERE key LIKE 'removed:%'")
        .all() as { key: string }[])
        if (!candidate.prepare("SELECT key FROM meta WHERE key=?").get(row.key))
          throw new DomainError(
            "Backup predates a source deletion. Restore is refused to avoid reintroducing removed private content.",
          );
      await backup(
        current,
        join(directory, `before-restore-${Date.now()}.sqlite`),
      );
      current.close();
      current = undefined;
    }
    await backup(candidate, temp);
    chmodSync(temp, 0o600);
    const restored = new DatabaseSync(temp);
    try {
      if (
        restored
          .prepare(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='project_tasks'",
          )
          .get()
      )
        restored.exec(
          "UPDATE project_tasks SET status='cancelled' WHERE status IN ('queued','running')",
        );
      if (
        restored
          .prepare(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='project_analysis'",
          )
          .get()
      )
        restored.exec(
          "UPDATE project_analysis SET status='cancelled' WHERE status IN ('queued','running')",
        );
      if (
        restored
          .prepare(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='conversation_turns'",
          )
          .get()
      )
        restored.exec(
          "UPDATE conversation_turns SET status='failed',error='restored_interrupted' WHERE status IN ('queued','running')",
        );
      restored.exec(
        "UPDATE grants SET revoked=1; UPDATE submissions SET status='rejected',payload='{}' WHERE status='pending'; UPDATE runs SET status='cancelled',result=NULL WHERE status IN ('queued','running');",
      );
    } finally {
      restored.close();
    }
  } finally {
    candidate.close();
    current?.close();
  }
  for (const suffix of ["-wal", "-shm"])
    if (existsSync(target + suffix)) unlinkSync(target + suffix);
  renameSync(temp, target);
  return { ok: true };
}
