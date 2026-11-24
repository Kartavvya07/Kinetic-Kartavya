import { Store, id, now, json } from "../server/db";
import { DomainError, digest } from "../server/files";
import type { LearningService } from "./service";
import type { Operation } from "./contracts";
import { literalClaimNote, resumeSkills } from "./resume-skills";
import type { SourceClaim } from "./expansion-contracts";
import {
  canonicalSkill,
  skillKeys,
  skillParts,
  technologySkill,
} from "./technology-skills";
import { publicLogo } from "../server/public-resources";
export type ProfileSource = {
  id: string;
  kind: string;
  name: string;
  identity: string;
  revision: number;
  included: number;
  created: string;
};
export type SourceVersion = {
  id: string;
  source_id: string;
  version: number;
  content: string;
  hash: string;
  claims: string;
  created: string;
};
const known = [
  "Python",
  "TypeScript",
  "JavaScript",
  "React",
  "SQL",
  "HTTP",
  "CSRF",
  "retries",
  "idempotency",
  "machine learning",
  "Git",
  "Docker",
  "Java",
  "C++",
  "Rust",
  "Go",
];

function normalizedClaims(content: string, claims: SourceClaim[]) {
  return claims.flatMap((claim) => {
    const keys = skillKeys([claim.skill]);
    const parts = skillParts(content.slice(claim.start, claim.end));
    return keys.map((skill) => {
      const part =
        keys.length > 1
          ? parts.find(({ label }) => canonicalSkill(label) === skill)
          : undefined;
      const start = part ? claim.start + part.offset : claim.start;
      return {
        ...claim,
        skill,
        start,
        end: part ? start + part.label.length : claim.end,
      };
    });
  });
}
export class Sources {
  constructor(
    readonly store: Store,
    readonly learning: LearningService,
    readonly fetchLogo = publicLogo,
  ) {}
  source(key: string) {
    return this.learning.must(
      this.store.one<ProfileSource>(
        "SELECT * FROM profile_sources WHERE id=?",
        key,
      ),
    );
  }
  latest(key: string) {
    this.source(key);
    return this.learning.must(
      this.store.one<SourceVersion>(
        "SELECT * FROM source_versions WHERE source_id=? ORDER BY version DESC LIMIT 1",
        key,
      ),
    );
  }
  extract(content: string, resume: boolean) {
    const claims = resume ? resumeSkills(content) : [];
    const claimed = new Set(claims.map(({ skill }) => skill));
    for (const skill of known) {
      if (claims.length >= 200 || claimed.has(canonicalSkill(skill))) continue;
      const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const match = new RegExp(
        `(?<![a-zA-Z0-9])${escaped}(?![a-zA-Z0-9])`,
        "i",
      ).exec(content);
      if (match)
        claims.push({
          skill: canonicalSkill(skill),
          start: match.index,
          end: match.index + match[0].length,
          stance: "excluded",
          note: literalClaimNote,
        });
    }
    return claims;
  }
  updateAutomaticClaims(sourceId: string, resume: boolean) {
    if (
      this.store.one(
        "SELECT key FROM meta WHERE key=?",
        `source-reviewed:${sourceId}`,
      )
    )
      return false;
    const v = this.latest(sourceId);
    const changed = JSON.stringify(this.extract(v.content, resume));
    const previous = new Map<string, SourceClaim>();
    for (const claim of normalizedClaims(
      v.content,
      json<SourceClaim[]>(v.claims),
    ))
      if (!previous.has(claim.skill)) previous.set(claim.skill, claim);
    if (
      v.claims === changed ||
      JSON.stringify([...previous.values()]) !==
        JSON.stringify(this.extract(v.content, !resume))
    )
      return false;
    const s = this.store;
    const used = s.one<{ n: number }>(
      "SELECT COALESCE(SUM(length(CAST(content AS BLOB))),0) n FROM source_versions",
    )!.n;
    if (used + Buffer.byteLength(v.content) > 20_000_000)
      throw new DomainError(
        "Stored claim limit reached. Remove an unused document and try again.",
      );
    s.run(
      "INSERT INTO source_versions VALUES (?,?,?,?,?,?,?)",
      id(),
      sourceId,
      v.version + 1,
      v.content,
      v.hash,
      changed,
      now(),
    );
    return true;
  }
  async perform(input: Operation): Promise<unknown> {
    const s = this.store;
    switch (input.op) {
      case "source.logo": {
        const skill = canonicalSkill(input.skill);
        const revision = this.source(input.sourceId).revision;
        const checkClaim = () => {
          const version = this.latest(input.sourceId);
          const source = this.source(input.sourceId);
          if (
            !source.included ||
            source.revision !== revision ||
            version.id !== input.versionId
          )
            throw new DomainError(
              "The selected source changed. Review the current claims.",
              409,
            );
          if (
            !normalizedClaims(
              version.content,
              json<SourceClaim[]>(version.claims),
            ).some(
              (claim) => claim.skill === skill && claim.stance === "claimed",
            )
          )
            throw new DomainError(
              "Choose a skill claimed in the selected source.",
            );
        };
        checkClaim();
        if (technologySkill(skill))
          throw new DomainError("This technology already has a catalog logo.");
        const logo = await this.fetchLogo(input.url);
        return s.transaction(() => {
          checkClaim();
          const used = s.one<{ bytes: number }>(
            "SELECT COALESCE(SUM(length(image)),0) bytes FROM skill_logos WHERE source_version_id<>? OR skill<>?",
            input.versionId,
            skill,
          )!.bytes;
          if (used + logo.bytes.length > 10_000_000)
            throw new DomainError(
              "Stored technology logos have reached the 10 MB limit.",
            );
          const logoId = id();
          s.run(
            `INSERT INTO skill_logos VALUES (?,?,?,?,?,?,?)
            ON CONFLICT(source_version_id,skill) DO UPDATE SET id=excluded.id,name=excluded.name,
              url=excluded.url,mime=excluded.mime,image=excluded.image`,
            logoId,
            input.versionId,
            skill,
            input.skill,
            logo.url,
            logo.type,
            logo.bytes,
          );
          return { id: logoId, name: input.skill, url: logo.url };
        });
      }
      case "source.import": {
        if (
          !input.sourceId &&
          s.one<{ n: number }>("SELECT COUNT(*) n FROM profile_sources")!.n >=
            100
        )
          throw new DomainError(
            "Document limit reached (100). Remove an unused document first.",
          );
        const used = s.one<{ n: number }>(
          "SELECT COALESCE(SUM(length(CAST(content AS BLOB))),0) n FROM source_versions",
        )!.n;
        if (used + Buffer.byteLength(input.content) > 20_000_000)
          throw new DomainError(
            "Stored import limit reached (20 MB). Remove unused sources.",
          );
        const sourceId = input.sourceId || id();
        if (input.sourceId) {
          const source = this.source(sourceId);
          this.learning.revision(source.revision, input.revision ?? -1);
          if (source.kind !== input.kind)
            throw new DomainError("Source type cannot change on refresh.");
        }
        const category = input.sourceId
          ? s.one<{ category: string }>(
              "SELECT category FROM documents WHERE source_id=?",
              sourceId,
            )?.category
          : undefined;
        const claims = this.extract(
          input.content,
          category ? category === "resume" : input.kind === "resume",
        );
        s.transaction(() => {
          if (!input.sourceId)
            s.run(
              "INSERT INTO profile_sources (id,kind,name,identity,created) VALUES (?,?,?,?,?)",
              sourceId,
              input.kind,
              input.name,
              input.identity,
              now(),
            );
          else
            s.run(
              "UPDATE profile_sources SET name=?,identity=?,revision=revision+1 WHERE id=?",
              input.name,
              input.identity,
              sourceId,
            );
          const version = s.one<{ n: number }>(
            "SELECT COALESCE(MAX(version),0)+1 n FROM source_versions WHERE source_id=?",
            sourceId,
          )!.n;
          s.run(
            "INSERT INTO source_versions VALUES (?,?,?,?,?,?,?)",
            id(),
            sourceId,
            version,
            input.content,
            digest(input.content),
            JSON.stringify(claims),
            now(),
          );
          if (input.sourceId) this.invalidate(sourceId, false);
        });
        if (input.sourceId)
          s.run(
            "UPDATE documents SET original=NULL,filename=?,mime='text/plain',bytes=? WHERE source_id=?",
            input.name,
            Buffer.byteLength(input.content),
            sourceId,
          );
        this.learning.documents.queue(sourceId);
        return { id: sourceId };
      }
      case "source.review": {
        const source = this.source(input.sourceId);
        this.learning.revision(source.revision, input.revision);
        const v = this.latest(source.id);
        const claims = normalizedClaims(v.content, input.claims);
        if (
          s.one<{ n: number }>(
            "SELECT COALESCE(SUM(length(CAST(content AS BLOB))),0) n FROM source_versions",
          )!.n +
            Buffer.byteLength(v.content) >
          20_000_000
        )
          throw new DomainError(
            "Stored import/review limit reached (20 MB). Remove an unused source first.",
          );
        if (claims.length > 200)
          throw new DomainError(
            "Review up to 200 individual skills per source.",
          );
        if (new Set(claims.map((c) => c.skill)).size !== claims.length)
          throw new DomainError(
            "Combine duplicate skills in this source review.",
          );
        for (const c of input.claims)
          if (
            c.start >= c.end ||
            c.end > v.content.length ||
            !v.content.slice(c.start, c.end).trim()
          )
            throw new DomainError("Every claim needs a valid source span.");
        s.transaction(() => {
          s.run(
            "INSERT INTO source_versions VALUES (?,?,?,?,?,?,?)",
            id(),
            source.id,
            v.version + 1,
            v.content,
            v.hash,
            JSON.stringify(claims),
            now(),
          );
          s.run(
            "UPDATE profile_sources SET included=?,revision=revision+1 WHERE id=?",
            Number(input.included),
            source.id,
          );
          s.run(
            "INSERT OR IGNORE INTO meta VALUES (?,'1')",
            `source-reviewed:${source.id}`,
          );
          this.invalidate(source.id, false);
        });
        this.learning.documents.queue(source.id);
        return { ok: true };
      }
      case "source.remove": {
        this.source(input.sourceId);
        s.transaction(() => {
          this.invalidate(input.sourceId, true);
          s.run("DELETE FROM profile_sources WHERE id=?", input.sourceId);
          s.run(
            "DELETE FROM meta WHERE key=?",
            `source-reviewed:${input.sourceId}`,
          );
          s.run(
            "INSERT INTO meta VALUES (?,?)",
            `removed:${id()}`,
            JSON.stringify({ date: now(), kind: "profile_source" }),
          );
        });
        s.db.exec("PRAGMA wal_checkpoint(TRUNCATE); VACUUM;");
        return { ok: true };
      }
      default:
        throw new DomainError("Unknown source action.");
    }
  }
  invalidate(sourceId: string, erase: boolean) {
    this.store.run(
      "DELETE FROM skill_logos WHERE source_version_id IN (SELECT id FROM source_versions WHERE source_id=?)",
      sourceId,
    );
    for (const use of this.store.all<{ owner_kind: string; owner_id: string }>(
      "SELECT owner_kind,owner_id FROM document_uses WHERE source_id=?",
      sourceId,
    )) {
      if (use.owner_kind === "conversation") {
        if (erase) {
          for (const turn of this.store.all<{ id: string }>(
            "SELECT id FROM conversation_turns WHERE conversation_id=?",
            use.owner_id,
          ))
            this.learning.conversations.controllers.get(turn.id)?.abort();
          this.store.run("DELETE FROM conversations WHERE id=?", use.owner_id);
        } else
          this.store.run(
            "UPDATE conversation_turns SET status='stale',response=NULL,actions=NULL,error='document_changed' WHERE conversation_id=? AND status IN ('queued','running','succeeded')",
            use.owner_id,
          );
      } else {
        this.learning.cancelDocumentRun?.(use.owner_id);
        this.store.run(
          "UPDATE runs SET status='stale',result=NULL,error='document_changed' WHERE id=?",
          use.owner_id,
        );
      }
    }
    if (erase)
      this.store.run("DELETE FROM document_uses WHERE source_id=?", sourceId);
    // Remove derived private content, including generated prompts and transcripts, on deletion.
    for (const row of this.store.all<{ id: string; context: string }>(
      "SELECT id,context FROM adaptive_sessions",
    ))
      if (
        json<{ sourceVersions?: { sourceId: string }[] }>(
          row.context,
        ).sourceVersions?.some((v) => v.sourceId === sourceId) ||
        json<{ documents?: { sourceId: string }[] }>(
          row.context,
        ).documents?.some((v) => v.sourceId === sourceId)
      ) {
        if (erase) {
          this.learning.adaptive.controllers.get(row.id)?.abort();
          this.store.run("DELETE FROM adaptive_sessions WHERE id=?", row.id);
        } else
          this.store.run(
            "UPDATE adaptive_sessions SET status='stale' WHERE id=?",
            row.id,
          );
      }
    for (const row of this.store.all<{ id: string; context: string }>(
      "SELECT id,context FROM conversations",
    ))
      if (
        json<{ sourceIds?: string[] }>(row.context).sourceIds?.includes(
          sourceId,
        )
      ) {
        if (erase) {
          for (const t of this.store.all<{ id: string }>(
            "SELECT id FROM conversation_turns WHERE conversation_id=?",
            row.id,
          ))
            this.learning.conversations.controllers.get(t.id)?.abort();
          this.store.run("DELETE FROM conversations WHERE id=?", row.id);
        } else
          this.store.run(
            "UPDATE conversation_turns SET status='stale',response=NULL,actions=NULL,error='source_changed' WHERE conversation_id=? AND status IN ('queued','running','succeeded')",
            row.id,
          );
      }
  }
  skills() {
    const merged = new Map<
      string,
      {
        name: string;
        claims: {
          sourceId: string;
          sourceName: string;
          versionId: string;
          span: { start: number; end: number };
          stance: string;
          note: string;
        }[];
        branding?: { name: string; logo: string };
        score: null;
      }
    >();
    for (const source of this.store.all<ProfileSource>(
      "SELECT * FROM profile_sources WHERE included=1",
    )) {
      const v = this.latest(source.id);
      const logos = new Map(
        this.store
          .all<{
            id: string;
            skill: string;
            name: string;
          }>(
            "SELECT id,skill,name FROM skill_logos WHERE source_version_id=?",
            v.id,
          )
          .map((logo) => [logo.skill, logo]),
      );
      for (const c of normalizedClaims(
        v.content,
        json<SourceClaim[]>(v.claims),
      ).filter((c) => c.stance !== "excluded")) {
        const key = c.skill;
        const entry = merged.get(key) || { name: key, claims: [], score: null };
        const logo = logos.get(key);
        if (logo && !entry.branding)
          entry.branding = {
            name: logo.name,
            logo: `/api/source-logo?id=${logo.id}`,
          };
        entry.claims.push({
          sourceId: source.id,
          sourceName: source.name,
          versionId: v.id,
          span: { start: c.start, end: c.end },
          stance: c.stance,
          note: c.note,
        });
        merged.set(key, entry);
      }
    }
    return [...merged.values()].map((s) => ({
      ...s,
      conflict: s.claims.some((c) => c.stance === "disputed"),
      status: "unverified claim",
      duplicates: Math.max(0, s.claims.length - 1),
    }));
  }
  context(sourceIds: string[], skills: string[]) {
    const keys = new Set(skillKeys(skills));
    return sourceIds.map((key) => {
      const source = this.source(key);
      if (!source.included)
        throw new DomainError("A selected source is excluded.");
      const v = this.latest(key);
      const claims = normalizedClaims(
        v.content,
        json<SourceClaim[]>(v.claims),
      ).filter(
        (c) => c.stance !== "excluded" && (!keys.size || keys.has(c.skill)),
      );
      return {
        sourceId: key,
        versionId: v.id,
        name: source.name,
        claims: claims.map((c) => ({
          ...c,
          excerpt: v.content.slice(
            Math.max(0, c.start - 100),
            Math.min(v.content.length, c.end + 200),
          ),
        })),
      };
    });
  }
  view() {
    return {
      profileSources: this.store
        .all<ProfileSource>(
          "SELECT * FROM profile_sources ORDER BY created DESC",
        )
        .map((s) => {
          const v = this.latest(s.id);
          return {
            ...s,
            versionId: v.id,
            hash: v.hash,
            claims: json<SourceClaim[]>(v.claims),
            version: v.version,
          };
        }),
      claimedSkills: this.skills(),
    };
  }
}
