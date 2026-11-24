import { join, extname, basename } from "node:path";
import { Store, now, json } from "../server/db";
import { DomainError } from "../server/files";
import {
  LocalEmbeddings,
  embeddingModel,
  parseDocument,
  type Embed,
} from "../server/document-processing";
import type { LearningService } from "./service";
import type { ProfileSource } from "./sources";
import type { Operation } from "./contracts";
export const documentCategories = [
  "resume",
  "job_description",
  "learning",
  "other",
] as const;
export type DocumentCategory = (typeof documentCategories)[number];
export type DocumentRecord = {
  source_id: string;
  filename: string;
  mime: string;
  bytes: number;
  category: DocumentCategory;
  status: "queued" | "indexing" | "ready" | "failed";
  error: string | null;
  version_id: string | null;
  model: string | null;
  updated: string;
};
export type DocumentContext = {
  sourceId: string;
  versionId: string;
  name: string;
  category: string;
  start: number;
  end: number;
  text: string;
};
export function detectCategory(
  name: string,
  content: string,
): DocumentCategory {
  if (
    /(?<![\p{L}\p{N}])(?:resume|résumé|cv)(?![\p{L}\p{N}])/iu.test(
      name.normalize("NFC"),
    )
  )
    return "resume";
  if (/job[ _-]?description|\bjd\b/i.test(name.replace(/[_-]/g, " ")))
    return "job_description";
  if (
    /\b(responsibilities|what you.ll do|about the role)\b/i.test(content) &&
    /\b(requirements|qualifications|what you.ll bring)\b/i.test(content)
  )
    return "job_description";
  if (
    (/\b(experience|employment)\b/i.test(content) &&
      /\b(education|professional summary|skills)\b/i.test(content)) ||
    (/^\s*(?:technical\s+)?skills(?:\s*:|\s*$)/im.test(content) &&
      /^\s*(?:education|projects|certifications)(?:\s*:|\s*$)/im.test(content))
  )
    return "resume";
  if (
    /\b(tutorial|lesson|chapter|documentation|learning objectives|study notes)\b/i.test(
      content + " " + name,
    )
  )
    return "learning";
  return "other";
}
export function documentChunks(content: string) {
  const chunks: { start: number; end: number; text: string }[] = [];
  for (let start = 0; start < content.length; ) {
    let end = Math.min(content.length, start + 1000);
    if (end < content.length) {
      const boundary = content.lastIndexOf(" ", end);
      if (boundary > start + 600) end = boundary;
    }
    chunks.push({ start, end, text: content.slice(start, end) });
    if (end === content.length) break;
    start = end - 120;
  }
  return chunks;
}
function validateVectors(vectors: number[][], count: number) {
  if (
    vectors.length !== count ||
    vectors.some((v) => v.length !== 384 || v.some((x) => !Number.isFinite(x)))
  )
    throw new DomainError("Embedding output is invalid. Retry indexing.");
}
const fields =
  "source_id,filename,mime,bytes,category,status,error,version_id,model,updated";
export class Documents {
  readonly embeddings: LocalEmbeddings;
  readonly embed: Embed;
  private active = false;
  private stopped = false;
  private pending?: Promise<void>;
  private uploads = 0;
  constructor(
    readonly store: Store,
    readonly learning: LearningService,
    embed?: Embed,
  ) {
    this.embeddings = new LocalEmbeddings(join(store.directory, "models"));
    this.embed = embed || this.embeddings.embed;
  }
  view() {
    return {
      documents: this.store.all<DocumentRecord>(
        `SELECT ${fields} FROM documents ORDER BY updated DESC`,
      ),
    };
  }
  queue(sourceId: string) {
    const source = this.learning.sources.source(sourceId),
      v = this.learning.sources.latest(sourceId);
    const category =
      source.kind === "resume"
        ? "resume"
        : detectCategory(source.name, v.content);
    this.store.run(
      `INSERT INTO documents (source_id,filename,mime,bytes,category,updated) VALUES (?,?,?,?,?,?)
      ON CONFLICT(source_id) DO UPDATE SET status='queued',error=NULL,version_id=NULL,updated=excluded.updated`,
      sourceId,
      source.name,
      "text/plain",
      Buffer.byteLength(v.content),
      category,
      now(),
    );
    this.store.run("DELETE FROM document_chunks WHERE source_id=?", sourceId);
    if (this.active) void this.dispatch();
  }
  start() {
    this.store.run(
      "UPDATE documents SET status='queued',error=NULL WHERE status='indexing'",
    );
    for (const source of this.store.all<ProfileSource>(
      "SELECT * FROM profile_sources WHERE id NOT IN (SELECT source_id FROM documents)",
    ))
      this.queue(source.id);
    for (const source of this.store.all<{
      id: string;
    }>(`SELECT p.id FROM profile_sources p
      JOIN documents d ON d.source_id=p.id WHERE d.category='resume' AND p.revision=0`)) {
      try {
        const changed = this.store.transaction(() => {
          if (!this.learning.sources.updateAutomaticClaims(source.id, true))
            return false;
          this.store.run(
            "UPDATE profile_sources SET revision=revision+1 WHERE id=?",
            source.id,
          );
          this.learning.sources.invalidate(source.id, false);
          return true;
        });
        if (changed) this.queue(source.id);
      } catch (error) {
        if (!(error instanceof DomainError)) throw error;
      }
    }
    this.active = true;
    void this.dispatch();
  }
  async dispatch() {
    if (!this.active || this.stopped || this.pending) return;
    this.pending = this.drain();
    try {
      await this.pending;
    } finally {
      this.pending = undefined;
      if (
        !this.stopped &&
        this.store.one(
          "SELECT source_id FROM documents WHERE status='queued' LIMIT 1",
        )
      )
        void this.dispatch();
    }
  }
  private async drain() {
    while (!this.stopped) {
      const record = this.store.one<DocumentRecord>(
        `SELECT ${fields} FROM documents WHERE status='queued' ORDER BY updated LIMIT 1`,
      );
      if (!record) return;
      const v = this.learning.sources.latest(record.source_id);
      this.store.run(
        "UPDATE documents SET status='indexing',error=NULL WHERE source_id=?",
        record.source_id,
      );
      try {
        const chunks = documentChunks(v.content);
        const vectors: number[][] = [];
        let abandoned = false;
        for (let i = 0; i < chunks.length; i += 8) {
          if (this.stopped) return;
          const latest = this.store.one<{ status: string }>(
            "SELECT status FROM documents WHERE source_id=?",
            record.source_id,
          );
          if (
            !latest ||
            latest.status !== "indexing" ||
            this.learning.sources.latest(record.source_id).id !== v.id
          ) {
            abandoned = true;
            break;
          }
          const batch = chunks.slice(i, i + 8);
          const output = await this.embed(batch.map((c) => c.text));
          validateVectors(output, batch.length);
          vectors.push(...output);
        }
        if (abandoned) continue;
        const current = this.store.one<DocumentRecord>(
          `SELECT ${fields} FROM documents WHERE source_id=?`,
          record.source_id,
        );
        if (this.stopped || !current) continue;
        if (
          current.status !== "indexing" ||
          this.learning.sources.latest(record.source_id).id !== v.id
        )
          continue;
        this.store.transaction(() => {
          this.store.run(
            "DELETE FROM document_chunks WHERE source_id=?",
            record.source_id,
          );
          chunks.forEach((c, ordinal) =>
            this.store.run(
              "INSERT INTO document_chunks VALUES (?,?,?,?,?,?,?)",
              record.source_id,
              v.id,
              ordinal,
              c.start,
              c.end,
              c.text,
              JSON.stringify(vectors[ordinal]),
            ),
          );
          this.store.run(
            "UPDATE documents SET status='ready',version_id=?,model=?,updated=? WHERE source_id=?",
            v.id,
            embeddingModel,
            now(),
            record.source_id,
          );
        });
      } catch {
        if (!this.stopped)
          this.store.run(
            "UPDATE documents SET status='failed',error=? WHERE source_id=? AND status='indexing'",
            "Indexing failed. Check the connection for the first local model download, then retry.",
            record.source_id,
          );
      }
    }
  }
  async idle() {
    while (this.pending) await this.pending;
  }
  async upload(
    filename: string,
    mime: string,
    bytes: Uint8Array,
    signal?: AbortSignal,
  ) {
    if (this.stopped) throw new DomainError("App is shutting down.");
    if (this.uploads >= 2)
      throw new DomainError(
        "Two documents are already being processed. Try again shortly.",
        429,
      );
    if (
      filename !== basename(filename) ||
      filename.length > 150 ||
      /[\x00-\x1f]/.test(filename)
    )
      throw new DomainError(
        "Use a file name of up to 150 characters without directory paths.",
      );
    const extension = extname(filename).slice(1).toLowerCase();
    if (!["pdf", "docx", "txt", "md", "markdown"].includes(extension))
      throw new DomainError("Choose a PDF, DOCX, TXT or Markdown document.");
    if (!bytes.length || bytes.length > 5_000_000)
      throw new DomainError("Choose a nonempty document up to 5 MB.", 413);
    this.uploads++;
    try {
      const content = await parseDocument(
        join(this.store.directory, "models"),
        extension,
        bytes,
        signal,
      );
      if (signal?.aborted || this.stopped)
        throw new DomainError("Upload cancelled.");
      const used = this.store.one<{ count: number; bytes: number }>(
        "SELECT COUNT(*) count,COALESCE(SUM(bytes),0) bytes FROM documents",
      )!;
      if (used.count >= 100 || used.bytes + bytes.length > 100_000_000)
        throw new DomainError(
          "Document storage limit reached (100 documents / 100 MB). Remove unused documents.",
        );
      const category = detectCategory(filename, content);
      const result = (await this.learning.sources.perform({
        op: "source.import",
        kind: category === "resume" ? "resume" : "manual",
        name: filename,
        identity: filename,
        content,
      })) as { id: string };
      const expected =
        extension === "pdf"
          ? "application/pdf"
          : extension === "docx"
            ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            : "text/plain";
      // MIME comes from the validated extension/parser, never from an upload's claim.
      void mime;
      this.store.run(
        "UPDATE documents SET filename=?,mime=?,bytes=?,original=?,category=? WHERE source_id=?",
        filename,
        expected,
        bytes.length,
        bytes,
        category,
        result.id,
      );
      return result;
    } finally {
      this.uploads--;
    }
  }
  async perform(input: Operation): Promise<unknown> {
    if (input.op !== "document.retry" && input.op !== "document.update")
      throw new DomainError("Unknown document action.");
    const source = this.learning.sources.source(input.sourceId);
    this.learning.revision(source.revision, input.revision);
    if (input.op === "document.retry") {
      const record = this.store.one<DocumentRecord>(
        `SELECT ${fields} FROM documents WHERE source_id=?`,
        source.id,
      );
      if (record?.status === "indexing")
        throw new DomainError("This document is already indexing.");
      this.queue(source.id);
    } else {
      const record = this.store.one<{ category: string }>(
        "SELECT category FROM documents WHERE source_id=?",
        source.id,
      );
      const changed = this.store.transaction(() => {
        const updated =
          record?.category !== input.category &&
          this.learning.sources.updateAutomaticClaims(
            source.id,
            input.category === "resume",
          );
        this.store.run(
          "UPDATE documents SET category=? WHERE source_id=?",
          input.category,
          source.id,
        );
        this.store.run(
          "UPDATE profile_sources SET included=?,revision=revision+1 WHERE id=?",
          Number(input.included),
          source.id,
        );
        this.learning.sources.invalidate(source.id, false);
        return updated;
      });
      if (changed) this.queue(source.id);
    }
    return { ok: true };
  }
  async retrieve(
    query: string,
    sourceIds?: string[],
  ): Promise<DocumentContext[]> {
    const rows = this.store
      .all<DocumentContext & { embedding: string }>(
        `SELECT c.source_id sourceId,c.version_id versionId,p.name,d.category,c.start,c.end,c.text,c.embedding
      FROM document_chunks c JOIN documents d ON d.source_id=c.source_id JOIN profile_sources p ON p.id=c.source_id
      WHERE p.included=1 AND d.status='ready' AND d.model=? AND c.version_id=d.version_id`,
        embeddingModel,
      )
      .filter((c) => !sourceIds || sourceIds.includes(c.sourceId));
    if (!rows.length) return [];
    const vectors = await this.embed([query.slice(0, 2000)]);
    validateVectors(vectors, 1);
    const ranked = rows
      .map((row) => ({
        row,
        score: json<number[]>(row.embedding).reduce(
          (n, v, i) => n + v * vectors[0][i],
          0,
        ),
      }))
      .sort((a, b) => b.score - a.score);
    const counts = new Map<string, number>(),
      result: DocumentContext[] = [];
    for (const { row, score } of ranked) {
      if (score < 0.15 || (counts.get(row.sourceId) || 0) >= 2) continue;
      const { embedding: _, ...ref } = row;
      void _;
      result.push(ref);
      counts.set(row.sourceId, (counts.get(row.sourceId) || 0) + 1);
      if (result.length === 6) break;
    }
    this.fresh(result);
    return result;
  }
  fresh(refs: DocumentContext[]) {
    for (const ref of refs) {
      const source = this.learning.sources.source(ref.sourceId);
      if (
        !source.included ||
        this.learning.sources.latest(ref.sourceId).id !== ref.versionId
      )
        throw new DomainError(
          "Document context changed. Retry with the current documents.",
          409,
        );
    }
  }
  record(
    kind: "conversation" | "run",
    ownerId: string,
    refs: DocumentContext[],
  ) {
    this.fresh(refs);
    for (const ref of refs)
      this.store.run(
        "INSERT OR REPLACE INTO document_uses VALUES (?,?,?,?)",
        kind,
        ownerId,
        ref.sourceId,
        ref.versionId,
      );
  }
  async stop() {
    this.stopped = true;
    await this.embeddings.stop();
    await this.pending;
  }
}
