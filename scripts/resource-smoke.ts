import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Store } from "../src/server/db";
import { LearningService } from "../src/modules/service";
const directory = mkdtempSync(join(tmpdir(), "kynetic-resource-smoke-"));
const store = new Store(directory),
  learning = new LearningService(store);
try {
  await learning.perform({
    op: "resource.discover",
    outcome:
      "Understand Python basic function definitions and return values using the official Python tutorial",
    prerequisites: ["basic Python values"],
    depth: "basic",
  });
  while (learning.resources.controllers.size)
    await new Promise((r) => setTimeout(r, 100));
  const discovery = learning.resources.view().resourceDiscoveries[0];
  if (discovery.status !== "completed")
    throw new Error(`Discovery unavailable: ${discovery.error}`);
  const results = JSON.parse(discovery.results) as { resourceId?: string }[];
  if (!results.some((r) => r.resourceId))
    throw new Error(
      "No candidate could be retrieved. Discovery did not fabricate checked content.",
    );
  const sections = learning.resources.search("Python functions return");
  if (!sections.length) throw new Error("No relevant fetched sections.");
  console.log(
    `Configured native web search -> public HTTPS validation -> exact local section retrieval: passed (${sections.length} candidate chunks, suitability still requires review).`,
  );
} finally {
  await learning.resources.stop();
  store.close();
  rmSync(directory, { recursive: true, force: true });
}
