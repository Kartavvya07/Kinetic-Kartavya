import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { copyFileSync } from "node:fs";
import { Worker } from "node:worker_threads";
import { once } from "node:events";
import { zipSync, strToU8 } from "fflate";
import {
  Documents,
  documentChunks,
  detectCategory,
} from "../src/modules/documents";
import { parseDocument, type Embed } from "../src/server/document-processing";
import { fixture } from "./helpers";
import { Store } from "../src/server/db";
import { LearningService } from "../src/modules/service";
import { Conversations } from "../src/agents/conversations";
const vector = () => [1, ...Array<number>(383).fill(0)];
const embed: Embed = async (texts) => texts.map(vector);
const pause = () => new Promise((r) => setTimeout(r, 5));
async function waitFor(fn: () => boolean) {
  for (let i = 0; i < 200 && !fn(); i++) await pause();
  assert.equal(fn(), true);
}
function indexFixture() {
  const f = fixture();
  f.service.documents = new Documents(f.store, f.service, embed);
  return f;
}
function pdf(text: string) {
  const stream = `BT /F1 12 Tf 40 100 Td (${text}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let body = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, i) => {
    offsets.push(body.length);
    body += `${i + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = body.length;
  body += `xref\n0 6\n0000000000 65535 f \n${offsets
    .slice(1)
    .map((n) => `${String(n).padStart(10, "0")} 00000 n \n`)
    .join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(body);
}
test("missing parser dependencies report an installation problem without blaming the document", async () => {
  const f = fixture();
  const path = join(f.dir, "document-worker.mjs");
  copyFileSync("src/server/document-worker.mjs", path);
  const worker = new Worker(path, { stdout: true, stderr: true });
  try {
    // The temporary worker has no node_modules, reproducing an incomplete installation.
    for (const extension of ["pdf", "docx"]) {
      const result = once(worker, "message");
      worker.postMessage({ type: "parse", extension, data: pdf("Synthetic resume") });
      const [message] = await result;
      assert.match(message.error, /Document reader is unavailable/);
      assert.doesNotMatch(message.error, /Could not read|Synthetic|node_modules/);
    }
  } finally {
    await worker.terminate();
    f.close();
  }
});
test("document parsers read bounded UTF-8, PDF and DOCX without running imported content", async () => {
  const f = fixture();
  const cache = join(f.dir, "models");
  try {
    assert.equal(
      await parseDocument(
        cache,
        "txt",
        Buffer.from("Synthetic notes in Python"),
      ),
      "Synthetic notes in Python",
    );
    assert.match(
      await parseDocument(
        cache,
        "pdf",
        pdf("Synthetic Resume Education Python"),
      ),
      /Synthetic Resume Education Python/,
    );
    const word = zipSync({
      "word/document.xml": strToU8(
        '<w:document xmlns:w="word"><w:body><w:p><w:r><w:t>Synthetic resume</w:t></w:r></w:p><w:p><w:r><w:t>Python experience</w:t></w:r></w:p></w:body></w:document>',
      ),
    });
    assert.equal(
      await parseDocument(cache, "docx", word),
      "Synthetic resume\nPython experience",
    );
    await assert.rejects(
      parseDocument(cache, "pdf", Buffer.from("not a PDF")),
      /Could not read/,
    );
    await assert.rejects(
      parseDocument(cache, "txt", Buffer.from([0, 0xff])),
      /Could not read/,
    );
    await assert.rejects(
      parseDocument(cache, "txt", Buffer.from("a".repeat(60001))),
      /Could not read/,
    );
    const bomb = zipSync({ "word/document.xml": strToU8("a".repeat(1000001)) });
    await assert.rejects(parseDocument(cache, "docx", bomb), /Could not read/);
  } finally {
    f.close();
  }
});
test("upload detects categories, persists embeddings and original bytes, retrieves by provenance, and isolates workspaces", async () => {
  const f = indexFixture(),
    other = indexFixture();
  try {
    const raw = Buffer.from(
      "Synthetic developer experience. Education: computing. Skills: Python.",
    );
    const { id } = await f.service.documents.upload(
      "engineer-resume.txt",
      "text/html",
      raw,
    );
    f.service.documents.start();
    await f.service.documents.idle();
    const record = f.service.documents.view().documents[0];
    assert.equal(record.category, "resume");
    assert.equal(record.status, "ready");
    assert.equal(record.mime, "text/plain");
    assert.deepEqual(
      Buffer.from(
        f.store.one<{ original: Uint8Array }>(
          "SELECT original FROM documents WHERE source_id=?",
          id,
        )!.original,
      ),
      raw,
    );
    const context = await f.service.documents.retrieve(
      "Python developer interview",
    );
    assert.equal(context[0].sourceId, id);
    assert.equal(context[0].text, raw.toString());
    assert.equal((await other.service.documents.retrieve("Python")).length, 0);
    assert.equal(f.service.sources.skills().length, 0); // Indexing cannot award a skill claim or assessment.
    await f.service.perform({
      op: "document.update",
      sourceId: id,
      revision: 0,
      category: "job_description",
      included: false,
    });
    assert.equal((await f.service.documents.retrieve("Python")).length, 0);
    assert.throws(
      () => f.service.documents.fresh(context),
      /Document context changed/,
    );
    await assert.rejects(
      f.service.perform({
        op: "document.update",
        sourceId: id,
        revision: 0,
        category: "other",
        included: true,
      }),
      /view changed/,
    );
    await f.service.perform({
      op: "document.update",
      sourceId: id,
      revision: 1,
      category: "resume",
      included: true,
    });
    await f.service.documents.stop();
    f.store.close();
    const reopened = new Store(join(f.dir, "data"));
    const service = new LearningService(reopened);
    service.documents = new Documents(reopened, service, embed);
    try {
      assert.equal(service.documents.view().documents[0].status, "ready");
      assert.equal(
        (await service.documents.retrieve("Python"))[0].sourceId,
        id,
      );
      await service.perform({ op: "source.remove", sourceId: id });
      assert.equal(
        reopened.one<{ n: number }>("SELECT COUNT(*) n FROM document_chunks")!
          .n,
        0,
      );
      assert.equal(service.documents.view().documents.length, 0);
      assert.equal((await service.documents.retrieve("Python")).length, 0);
    } finally {
      await service.documents.stop();
      reopened.close();
    }
  } finally {
    await other.service.documents.stop();
    other.close();
    try {
      f.close();
    } catch {}
  }
});
test("indexing rejects late versions and deleted sources, exposes failures and supports retry", async () => {
  const f = indexFixture();
  let release!: (values: number[][]) => void;
  let calls = 0;
  const blocked: Embed = (texts) => {
    calls++;
    return new Promise((resolve) => {
      release = () => resolve(texts.map(vector));
    });
  };
  f.service.documents = new Documents(f.store, f.service, blocked);
  try {
    const source = (await f.service.sources.perform({
      op: "source.import",
      kind: "resume",
      name: "Old resume",
      identity: "",
      content: "Old synthetic Python experience",
    })) as { id: string };
    f.service.documents.start();
    await waitFor(() => calls === 1);
    await f.service.sources.perform({
      op: "source.import",
      sourceId: source.id,
      revision: 0,
      kind: "resume",
      name: "New resume",
      identity: "",
      content: "New synthetic SQL experience",
    });
    release([]);
    await waitFor(() => calls === 2);
    assert.equal(
      f.store.one<{ n: number }>("SELECT COUNT(*) n FROM document_chunks")!.n,
      0,
    );
    await f.service.perform({ op: "source.remove", sourceId: source.id });
    release([]);
    await f.service.documents.idle();
    assert.equal(
      f.store.one<{ n: number }>("SELECT COUNT(*) n FROM document_chunks")!.n,
      0,
    );
    await f.service.documents.stop();
    f.service.documents = new Documents(f.store, f.service, async () => {
      throw Error("private failure must not be exposed");
    });
    const retry = (await f.service.sources.perform({
      op: "source.import",
      kind: "manual",
      name: "notes",
      identity: "",
      content: "Synthetic study notes",
    })) as { id: string };
    f.service.documents.start();
    await f.service.documents.idle();
    assert.equal(f.service.documents.view().documents[0].status, "failed");
    assert.doesNotMatch(
      f.service.documents.view().documents[0].error!,
      /private failure/,
    );
    await f.service.documents.stop();
    f.service.documents = new Documents(f.store, f.service, embed);
    f.service.documents.start();
    await f.service.perform({
      op: "document.retry",
      sourceId: retry.id,
      revision: 0,
    });
    await f.service.documents.idle();
    await waitFor(
      () => f.service.documents.view().documents[0].status === "ready",
    );
  } finally {
    await f.service.documents.stop();
    f.close();
  }
});
test("automatic document context reaches conversations without selection and removal cancels its dependent turn", async () => {
  const f = indexFixture();
  let invoked = false,
    aborted = false;
  f.service.conversations = new Conversations(
    f.store,
    f.service,
    async (_p, _n, prompt, _cwd, signal) => {
      assert.match(prompt, /Synthetic confidential resume Python/);
      invoked = true;
      await new Promise<void>((resolve) =>
        signal.addEventListener(
          "abort",
          () => {
            aborted = true;
            resolve();
          },
          { once: true },
        ),
      );
      return { response: "Discarded output", actions: [] };
    },
  );
  try {
    const source = (await f.service.sources.perform({
      op: "source.import",
      kind: "resume",
      name: "resume",
      identity: "",
      content: "Synthetic confidential resume Python",
    })) as { id: string };
    f.service.documents.start();
    await f.service.documents.idle();
    const conversation = (await f.service.perform({
      op: "conversation.create",
      title: "Synthetic prep",
      provider: "codex",
      profile: "",
      moduleIds: [],
      sourceIds: [],
      jobIds: [],
    })) as { id: string };
    await f.service.perform({
      op: "conversation.send",
      conversationId: conversation.id,
      key: crypto.randomUUID(),
      message: "Prepare for a Python interview",
      executeRequested: false,
    });
    await waitFor(() => invoked);
    await f.service.perform({ op: "source.remove", sourceId: source.id });
    await waitFor(() => aborted);
    assert.equal(
      f.store.one("SELECT id FROM conversations WHERE id=?", conversation.id),
      undefined,
    );
    assert.equal(
      f.store.one<{ n: number }>("SELECT COUNT(*) n FROM document_uses")!.n,
      0,
    );
  } finally {
    await f.service.conversations.stop();
    await f.service.documents.stop();
    f.close();
  }
});
test("document categories and chunks retain exact spans and reject unsafe upload types and sizes", async () => {
  const f = indexFixture();
  try {
    assert.equal(
      detectCategory("backend_jd.txt", "Synthetic content"),
      "job_description",
    );
    assert.equal(
      detectCategory(
        "notes.txt",
        "Responsibilities: build software. Requirements: Python.",
      ),
      "job_description",
    );
    assert.equal(detectCategory("notes.txt", "Chapter 1 tutorial"), "learning");
    const content = "Synthetic paragraph about systems. ".repeat(1000);
    for (const chunk of documentChunks(content)) {
      assert.equal(content.slice(chunk.start, chunk.end), chunk.text);
      assert.ok(chunk.text.length <= 1000);
    }
    await assert.rejects(
      f.service.documents.upload("../../resume.txt", "", Buffer.from("test")),
      /file name/,
    );
    await assert.rejects(
      f.service.documents.upload("resume.exe", "", Buffer.from("test")),
      /Choose a PDF/,
    );
    await assert.rejects(
      f.service.documents.upload("resume.pdf", "", new Uint8Array(5000001)),
      /up to 5 MB/,
    );
    const controller = new AbortController();
    controller.abort();
    await assert.rejects(
      f.service.documents.upload(
        "resume.txt",
        "",
        Buffer.from("test"),
        controller.signal,
      ),
      /cancelled/,
    );
    assert.equal(f.service.sources.view().profileSources.length, 0);
  } finally {
    await f.service.documents.stop();
    f.close();
  }
});

test("authenticated upload endpoint enforces local origin, input bounds and parser failures", async () => {
  const f = indexFixture();
  const { createRuntime } = await import("../src/server/runtime");
  const runtime = await createRuntime({ store: f.store });
  await runtime.service.documents.stop();
  runtime.service.documents = new Documents(f.store, runtime.service, embed);
  runtime.service.documents.start();
  try {
    const connected = await fetch(
      `${runtime.origin}/connect?key=${runtime.bootstrap}`,
      { redirect: "manual" },
    );
    const cookie = connected.headers.get("set-cookie")!.split(";")[0];
    const url = `${runtime.origin}/api/documents/upload`;
    const headers = {
      cookie,
      origin: runtime.origin,
      "content-type": "text/plain",
      "x-document-name": "synthetic-resume.txt",
    };
    assert.equal(
      (
        await fetch(url, {
          method: "POST",
          body: "Synthetic",
          headers: { ...headers, cookie: "" },
        })
      ).status,
      401,
    );
    assert.equal(
      (
        await fetch(url, {
          method: "POST",
          body: "Synthetic",
          headers: { ...headers, origin: "https://unrelated.example" },
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await fetch(url, {
          method: "POST",
          body: "Synthetic",
          headers: { ...headers, origin: "" },
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await fetch(url, {
          method: "POST",
          body: "Synthetic",
          headers: { ...headers, "x-document-name": "program.exe" },
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await fetch(url, {
          method: "POST",
          body: "not a pdf",
          headers: { ...headers, "x-document-name": "bad.pdf" },
        })
      ).status,
      400,
    );
    const added = await fetch(url, {
      method: "POST",
      body: "Synthetic resume skills Python education",
      headers,
    });
    assert.equal(added.status, 200);
    await runtime.service.documents.idle();
    const state = await (
      await fetch(`${runtime.origin}/api/state`, { headers: { cookie } })
    ).json();
    assert.equal(state.documents[0].category, "resume");
    assert.equal(state.documents[0].status, "ready");
    assert.equal("original" in state.documents[0], false);
    assert.doesNotMatch(
      JSON.stringify(state),
      /Synthetic resume skills Python education/,
    );
  } finally {
    await runtime.close();
    f.close();
  }
});

test("automatic document passages bind practice sessions and interrupted indexing recovers on restart", async () => {
  const f = indexFixture();
  try {
    const source = (await f.service.sources.perform({
      op: "source.import",
      kind: "resume",
      name: "Synthetic resume",
      identity: "",
      content: "Synthetic Python developer experience",
    })) as { id: string };
    f.service.documents.start();
    await f.service.documents.idle();
    const session = (await f.service.perform({
      op: "practice.start",
      surface: "quiz",
      skills: ["Python"],
      depth: "basic",
      mode: "assessed",
      sourceIds: [],
      moduleId: null,
      jobId: null,
    })) as { id: string };
    const context = JSON.parse(
      f.store.one<{ context: string }>(
        "SELECT context FROM adaptive_sessions WHERE id=?",
        session.id,
      )!.context,
    );
    assert.equal(context.documents[0].sourceId, source.id);
    await f.service.perform({
      op: "document.update",
      sourceId: source.id,
      revision: 0,
      category: "resume",
      included: false,
    });
    assert.equal(f.service.adaptive.session(session.id).status, "stale");
    await assert.rejects(
      f.service.adaptive.fresh(f.service.adaptive.session(session.id)),
      /stale/,
    );
    await f.service.perform({ op: "source.remove", sourceId: source.id });
    assert.equal(
      f.store.one("SELECT id FROM adaptive_sessions WHERE id=?", session.id),
      undefined,
    );
    const next = (await f.service.sources.perform({
      op: "source.import",
      kind: "manual",
      name: "Synthetic notes",
      identity: "",
      content: "Synthetic study notes about functions",
    })) as { id: string };
    await f.service.documents.idle();
    await f.service.documents.stop();
    f.store.run(
      "UPDATE documents SET status='indexing' WHERE source_id=?",
      next.id,
    );
    f.store.close();
    const reopened = new Store(join(f.dir, "data"));
    const service = new LearningService(reopened);
    service.documents = new Documents(reopened, service, embed);
    try {
      service.documents.start();
      await service.documents.idle();
      assert.equal(service.documents.view().documents[0].status, "ready");
      assert.equal(
        (await service.documents.retrieve("functions"))[0].sourceId,
        next.id,
      );
    } finally {
      await service.documents.stop();
      reopened.close();
    }
  } finally {
    await f.service.documents.stop();
    try {
      f.close();
    } catch {}
  }
});

test("résumé uploads extract exact-span unverified skills without depending on indexing", async () => {
  const f = indexFixture();
  try {
    const first = await f.service.documents.upload(
      "Synthetic_Résumé.md",
      "text/markdown",
      Buffer.from(
        "# Technical Skills\nLanguages: Python, TS; Databases: PostgreSQL\n**Frameworks:** React.js, FastAPI, C++ (advanced)\nNo Docker\n\n# Experience\nEvaluated Rust in a job description.",
      ),
    );
    await f.service.documents.upload(
      "Synthetic CV.pdf",
      "application/pdf",
      pdf("Skills: TypeScript, Kubernetes"),
    );
    const skills = f.service.sources.skills();
    assert.deepEqual(skills.map((skill) => skill.name).sort(), [
      "c++",
      "fastapi",
      "kubernetes",
      "postgresql",
      "python",
      "react",
      "typescript",
    ]);
    assert.equal(
      skills.find((skill) => skill.name === "typescript")?.duplicates,
      1,
    );
    for (const skill of skills) {
      assert.equal(skill.score, null);
      assert.equal(skill.status, "unverified claim");
      for (const claim of skill.claims) {
        const v = f.service.sources.latest(claim.sourceId);
        const excerpt = v.content.slice(claim.span.start, claim.span.end);
        assert.match(
          excerpt,
          /^(C\+\+|FastAPI|Kubernetes|PostgreSQL|Python|React\.js|TS|TypeScript)$/,
        );
      }
    }
    const source = f.service.sources.source(first.id);
    await f.service.perform({
      op: "document.update",
      sourceId: first.id,
      revision: source.revision,
      category: "other",
      included: true,
    });
    assert.deepEqual(
      f.service.sources
        .skills()
        .map((skill) => skill.name)
        .sort(),
      ["kubernetes", "typescript"],
    );
    await f.service.perform({
      op: "document.update",
      sourceId: first.id,
      revision: source.revision + 1,
      category: "resume",
      included: true,
    });
    assert.equal(f.service.sources.skills().length, skills.length);
  } finally {
    await f.service.documents.stop();
    f.close();
  }
});

test("startup extracts skills from older unreviewed résumés and retains reviewed exclusions", async () => {
  const f = indexFixture();
  try {
    const content = "Skills: Python, Kotlin";
    const auto = (await f.service.sources.perform({
      op: "source.import",
      kind: "resume",
      name: "Synthetic old résumé",
      identity: "",
      content,
    })) as { id: string };
    const initial = f.service.sources.latest(auto.id);
    f.store.run(
      "UPDATE source_versions SET claims=? WHERE id=?",
      JSON.stringify(f.service.sources.extract(content, false)),
      initial.id,
    );
    const reviewed = (await f.service.sources.perform({
      op: "source.import",
      kind: "resume",
      name: "Synthetic reviewed résumé",
      identity: "",
      content: "Skills: Terraform",
    })) as { id: string };
    await f.service.sources.perform({
      op: "source.review",
      sourceId: reviewed.id,
      revision: 0,
      included: true,
      claims: [],
    });
    f.service.documents.start();
    await f.service.documents.idle();
    assert.deepEqual(
      f.service.sources
        .skills()
        .map(({ name }) => name)
        .sort(),
      ["kotlin", "python"],
    );
    assert.notEqual(f.service.sources.latest(auto.id).id, initial.id);
    assert.equal(f.service.sources.latest(reviewed.id).claims, "[]");
  } finally {
    await f.service.documents.stop();
    f.close();
  }
});
