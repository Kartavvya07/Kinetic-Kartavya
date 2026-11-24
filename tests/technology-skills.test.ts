import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import test from "node:test";
import { Conversations } from "../src/agents/conversations";
import { operations } from "../src/modules/contracts";
import { resumeSkills, resumeClaimNote } from "../src/modules/resume-skills";
import { Sources } from "../src/modules/sources";
import { skillKeys, technologySkill } from "../src/modules/technology-skills";
import { publicLogo } from "../src/server/public-resources";
import { fixture } from "./helpers";

test("skill aliases share a canonical identity while related technologies stay distinct", () => {
  assert.deepEqual(
    skillKeys([
      "JavaScript/TS",
      "React.JS",
      "react-native",
      "C/C++/C#",
      "NodeJS",
      "node.js",
      "Postgres",
      "CI/CD",
      ".NET",
    ]),
    [
      "javascript",
      "typescript",
      "react",
      "react native",
      "c",
      "c++",
      "c#",
      "node.js",
      "postgresql",
      "ci/cd",
      ".net",
    ],
  );
  assert.equal(
    technologySkill("Vite")?.logo,
    "/api/technology-logo/vitejs.svg",
  );
  assert.equal(
    technologySkill("Vite blockchain")?.logo,
    "/api/technology-logo/vite.svg",
  );
  assert.equal(technologySkill("Jest.js")?.logo, "/technology/jest.svg");
  assert.equal(technologySkill("Postgres tuning"), undefined);
  assert.notEqual(
    technologySkill("React Native")?.logo,
    technologySkill("React")?.logo,
  );
  const text = "Technical skills: JS / TS, C, CI/CD";
  assert.deepEqual(
    resumeSkills(text).map(({ skill, start, end }) => [
      skill,
      text.slice(start, end),
    ]),
    [
      ["javascript", "JS"],
      ["typescript", "TS"],
      ["c", "C"],
      ["ci/cd", "CI/CD"],
    ],
  );
});

test("stored grouped claims resolve to separate skills with exact spans", async () => {
  const f = fixture();
  try {
    const content = "Skills: JavaScript/TypeScript, NodeJS";
    const { id } = (await f.service.perform({
      op: "source.import",
      kind: "resume",
      name: "Synthetic résumé",
      content,
      identity: "",
    })) as { id: string };
    const v = f.service.sources.latest(id);
    const previous = JSON.stringify([
      {
        skill: "javascript/typescript",
        start: 8,
        end: 29,
        stance: "claimed",
        note: resumeClaimNote,
      },
      {
        skill: "nodejs",
        start: 31,
        end: content.length,
        stance: "claimed",
        note: resumeClaimNote,
      },
    ]);
    f.store.run(
      "UPDATE source_versions SET claims=? WHERE id=?",
      previous,
      v.id,
    );
    assert.deepEqual(
      f.service.sources
        .skills()
        .map(({ name, claims, score }) => [
          name,
          content.slice(claims[0].span.start, claims[0].span.end),
          score,
        ]),
      [
        ["javascript", "JavaScript", null],
        ["typescript", "TypeScript", null],
        ["node.js", "NodeJS", null],
      ],
    );
    assert.deepEqual(
      f.service.sources
        .context([id], ["TS"])[0]
        .claims.map((claim) => claim.skill),
      ["typescript"],
    );
    assert.equal(f.service.sources.latest(id).claims, previous);
  } finally {
    f.close();
  }
});

test("agent logos require a reviewed action for the selected source and are removed on source deletion", async () => {
  const f = fixture();
  try {
    const { id: sourceId } = (await f.service.perform({
      op: "source.import",
      kind: "resume",
      name: "Synthetic résumé",
      content: "Skills: SyntheticDB",
      identity: "",
    })) as { id: string };
    const operation = operations.parse({
      op: "source.logo",
      sourceId,
      versionId: f.service.sources.latest(sourceId).id,
      skill: "SyntheticDB",
      url: "https://example.com/logo.svg",
    });
    let fetches = 0;
    let finishFetch!: () => void;
    f.service.sources = new Sources(f.store, f.service, async (url) => {
      fetches++;
      if (fetches > 1)
        await new Promise<void>((resolve) => {
          finishFetch = resolve;
        });
      return {
        url,
        type: "image/svg+xml",
        bytes: Buffer.from(
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle r="5" cx="8" cy="8"/></svg>',
        ),
      };
    });
    const agent = new Conversations(f.store, f.service, async () => ({
      response: "I found a candidate logo.",
      actions: [
        {
          operation: JSON.stringify(operation),
          reason: "Use the project's logo.",
        },
      ],
    }));
    f.service.conversations = agent;
    for (const sourceIds of [[], [sourceId]]) {
      const conversation = (await f.service.perform({
        op: "conversation.create",
        title: "Synthetic logo lookup",
        provider: "codex",
        profile: "",
        sourceIds,
        moduleIds: [],
        jobIds: [],
      })) as { id: string };
      const turn = (await f.service.perform({
        op: "conversation.send",
        conversationId: conversation.id,
        key: randomUUID(),
        message: "Find the SyntheticDB logo.",
        executeRequested: true,
      })) as { id: string };
      while (agent.controllers.size) await setTimeout(5);
      assert.equal(agent.turn(turn.id).status, "succeeded");
      assert.equal(fetches, 0);
      const apply = {
        op: "conversation.apply",
        turnId: turn.id,
        index: 0,
      } as const;
      if (sourceIds.length) {
        await f.service.perform(apply);
        await f.service.perform(apply);
      } else {
        await assert.rejects(
          f.service.perform(apply),
          /Select the current skill source/,
        );
      }
    }
    assert.equal(fetches, 1);
    assert.equal(f.service.sources.skills()[0].branding?.name, "SyntheticDB");
    assert.equal(f.service.sources.skills()[0].score, null);
    const pendingLogo = f.service.perform(operation);
    await f.service.perform({ op: "source.remove", sourceId });
    finishFetch();
    await assert.rejects(pendingLogo, /Record not found/);
    assert.equal(f.service.sources.skills().length, 0);
    assert.equal(f.store.one("SELECT id FROM skill_logos"), undefined);
    await assert.rejects(
      publicLogo("https://127.0.0.1/logo.svg"),
      /Private\/local/,
    );
  } finally {
    await f.service.conversations.stop();
    f.close();
  }
});
