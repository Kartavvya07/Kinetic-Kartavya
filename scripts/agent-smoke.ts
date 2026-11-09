import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { boundedProcess } from "../src/agents/process";
import { extractPayload, taskArgs } from "../src/agents/gateway";
const provider = process.argv.includes("--provider")
  ? process.argv[process.argv.indexOf("--provider") + 1]
  : "codex";
if (provider !== "codex" && provider !== "claude")
  throw new Error("Choose codex or claude.");
const cwd = await mkdtemp(join(tmpdir(), "kynetic-agent-smoke-"));
try {
  const output = await boundedProcess(provider, taskArgs(provider), {
    cwd,
    input:
      'Synthetic compatibility check. Do not use tools. Return exactly JSON {"ok":true,"topic":"idempotency"}.',
    timeout: 60000,
    limit: 256000,
  });
  const result = extractPayload(provider, output) as {
    ok?: boolean;
    topic?: string;
  };
  if (result.ok !== true || result.topic !== "idempotency")
    throw new Error("Invalid smoke result.");
  console.log(
    `${provider} synthetic task: passed (JSON result validated; no project source supplied).`,
  );
} catch {
  console.log(
    `${provider} synthetic task: unavailable or failed. No compatibility claim.`,
  );
  process.exitCode = 1;
} finally {
  await rm(cwd, { recursive: true, force: true });
}
