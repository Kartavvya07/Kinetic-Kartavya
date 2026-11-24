import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync, chmodSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve, relative, isAbsolute } from "node:path";
import { randomUUID } from "node:crypto";

export function dataDirectory() {
  const base =
    process.platform === "darwin"
      ? join(homedir(), "Library/Application Support")
      : process.platform === "win32"
        ? process.env.LOCALAPPDATA || homedir()
        : process.env.XDG_DATA_HOME || join(homedir(), ".local/share");
  const dir = resolve(
    process.env.KYNETIC_DATA_DIR ||
      join(
        base,
        "kynetic",
        process.argv.includes("--dev") ? "development" : "default",
      ),
  );
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const canonical = realpathSync(dir);
  const within = relative(realpathSync(process.cwd()), canonical);
  if (!isAbsolute(within) && (!within || !within.startsWith("..")))
    throw new Error("Application data must be outside the source directory.");
  chmodSync(canonical, 0o700);
  return canonical;
}
export class Store {
  db: DatabaseSync;
  workspace: string;
  constructor(readonly directory = dataDirectory()) {
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    this.db = new DatabaseSync(join(directory, "kynetic.sqlite"));
    this.db.exec(
      "PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA secure_delete=ON;",
    );
    this.db.exec(
      readFileSync(join(process.cwd(), "migrations/001_initial.sql"), "utf8"),
    );
    this.db.exec(
      readFileSync(join(process.cwd(), "migrations/002_expansion.sql"), "utf8"),
    );
    this.transaction(() =>
      this.db.exec(
        readFileSync(
          join(process.cwd(), "migrations/003_conversation_agents.sql"),
          "utf8",
        ),
      ),
    );
    this.db.exec(
      readFileSync(
        join(process.cwd(), "migrations/004_task_planning.sql"),
        "utf8",
      ),
    );
    this.db.exec(
      readFileSync(join(process.cwd(), "migrations/005_documents.sql"), "utf8"),
    );
    this.db.exec(
      readFileSync(
        join(process.cwd(), "migrations/006_goal_roadmap.sql"),
        "utf8",
      ),
    );
    this.db.exec(
      readFileSync(
        join(process.cwd(), "migrations/007_job_listing_sources.sql"),
        "utf8",
      ),
    );
    this.db.exec(
      readFileSync(
        join(process.cwd(), "migrations/008_project_analysis.sql"),
        "utf8",
      ),
    );
    this.db.exec(
      readFileSync(
        join(process.cwd(), "migrations/009_skill_logos.sql"),
        "utf8",
      ),
    );
    this.db.exec(
      readFileSync(
        join(process.cwd(), "migrations/010_conversation_turn_edits.sql"),
        "utf8",
      ),
    );
    this.db
      .prepare("INSERT OR IGNORE INTO meta VALUES (?, ?)")
      .run("schema", "1");
    this.db
      .prepare("INSERT OR IGNORE INTO meta VALUES (?, ?)")
      .run("workspace", randomUUID());
    this.workspace = (
      this.db
        .prepare("SELECT value FROM meta WHERE key=?")
        .get("workspace") as { value: string }
    ).value;
    chmodSync(join(directory, "kynetic.sqlite"), 0o600);
  }
  all<T>(sql: string, ...params: (string | number | null)[]): T[] {
    return this.db.prepare(sql).all(...params) as T[];
  }
  one<T>(sql: string, ...params: (string | number | null)[]): T | undefined {
    return this.db.prepare(sql).get(...params) as T | undefined;
  }
  run(sql: string, ...params: (string | number | null | Uint8Array)[]) {
    return this.db.prepare(sql).run(...params);
  }
  transaction<T>(fn: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const value = fn();
      this.db.exec("COMMIT");
      return value;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }
  close() {
    this.db.close();
  }
}
export const now = () => new Date().toISOString();
export const id = () => randomUUID();
export const json = <T>(value: string): T => JSON.parse(value) as T;
