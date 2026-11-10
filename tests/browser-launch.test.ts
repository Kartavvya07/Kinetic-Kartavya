import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile);

test(
  "browser launcher hands off authentication privately and handles a missing opener",
  { skip: process.platform !== "linux" },
  async () => {
    const directory = await mkdtemp(join(tmpdir(), "kynetic-browser-launch-"));
    const bin = join(directory, "bin"),
      receipt = join(directory, "receipt");
    const key = "synthetic-browser-bootstrap";
    try {
      await mkdir(bin);
      await writeFile(
        join(directory, "runtime.json"),
        JSON.stringify({
          pid: process.pid,
          origin: "http://127.0.0.1:12345",
          key,
        }),
      );
      await writeFile(
        join(bin, "xdg-open"),
        '#!/bin/sh\nprintf \'%s\' "$1" > "$KYNETIC_BROWSER_TEST_RECEIPT"\n',
        { mode: 0o700 },
      );
      const options = {
        env: {
          ...process.env,
          PATH: bin,
          KYNETIC_DATA_DIR: directory,
          KYNETIC_BROWSER_TEST_RECEIPT: receipt,
        },
      };
      const result = await run(
        process.execPath,
        ["--import", "tsx", "scripts/open.ts", "--dev"],
        options,
      );
      let handedOff = "";
      for (let i = 0; i < 50; i++) {
        try {
          handedOff = await readFile(receipt, "utf8");
        } catch {}
        if (handedOff) break;
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      assert.equal(handedOff, `http://127.0.0.1:12345/connect?key=${key}`);
      assert.ok(!`${result.stdout}${result.stderr}`.includes(key));
      await rm(join(bin, "xdg-open"));
      await assert.rejects(
        run(
          process.execPath,
          ["--import", "tsx", "scripts/open.ts", "--dev"],
          options,
        ),
        (error) => {
          const failure = error as Error & { stderr: string };
          assert.match(failure.stderr, /Could not launch your default browser/);
          assert.ok(!failure.stderr.includes(key));
          return true;
        },
      );
      await rm(join(directory, "runtime.json"));
      await assert.rejects(
        run(
          process.execPath,
          ["--import", "tsx", "scripts/open.ts", "--dev"],
          options,
        ),
        (error) => {
          assert.match(
            (error as Error & { stderr: string }).stderr,
            /pnpm dev:browser/,
          );
          return true;
        },
      );
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  },
);

test(
  "Orca launcher opens the plain browser-mode URL in this workspace without falling back to the system browser",
  { skip: process.platform !== "linux" },
  async () => {
    const directory = await mkdtemp(join(tmpdir(), "kynetic-orca-launch-"));
    const receipt = join(directory, "receipt"),
      command = join(directory, "orca-test");
    try {
      await writeFile(
        join(directory, "runtime.json"),
        JSON.stringify({
          pid: process.pid,
          origin: "http://127.0.0.1:3000",
          key: "synthetic-private-key",
          browserAccess: true,
        }),
      );
      await writeFile(
        command,
        '#!/bin/sh\nprintf \'%s\\n\' "$@" > "$KYNETIC_BROWSER_TEST_RECEIPT"\n',
        { mode: 0o700 },
      );
      const options = {
        env: {
          ...process.env,
          KYNETIC_DATA_DIR: directory,
          ORCA_CLI_COMMAND: command,
          KYNETIC_BROWSER_TEST_RECEIPT: receipt,
        },
      };
      const result = await run(
        process.execPath,
        ["--import", "tsx", "scripts/open.ts", "--dev", "--orca"],
        options,
      );
      assert.deepEqual((await readFile(receipt, "utf8")).trim().split("\n"), [
        "tab",
        "create",
        "--url",
        "http://127.0.0.1:3000",
        "--worktree",
        `path:${process.cwd()}`,
        "--json",
      ]);
      assert.ok(
        !`${result.stdout}${result.stderr}`.includes("synthetic-private-key"),
      );
      await rm(command);
      await assert.rejects(
        run(
          process.execPath,
          ["--import", "tsx", "scripts/open.ts", "--dev", "--orca"],
          options,
        ),
        (error) => {
          assert.match(
            (error as Error & { stderr: string }).stderr,
            /Could not launch Orca/,
          );
          return true;
        },
      );
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  },
);
