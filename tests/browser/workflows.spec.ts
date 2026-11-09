import { test, expect, type Page } from "@playwright/test";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  existsSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn, type ChildProcess } from "node:child_process";
let directory: string,
  root: string,
  server: ChildProcess,
  connection: { origin: string; key: string };
async function capture(page: Page, path: string) {
  await page.evaluate(async () => {
    window.scrollTo(0, 0);
    await document.fonts.ready;
    await Promise.all(
      document
        .getAnimations()
        .map((animation) => animation.finished.catch(() => {})),
    );
  });
  await page.screenshot({ path, fullPage: true });
}
test.beforeAll(async () => {
  directory = mkdtempSync(join(tmpdir(), "kynetic-browser-"));
  root = join(directory, "project");
  mkdirSync(root);
  writeFileSync(join(root, "worker.ts"), "export const retries = 3;\n");
  server = spawn(process.execPath, ["dist/server.cjs"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      KYNETIC_DATA_DIR: join(directory, "data"),
      NODE_ENV: "production",
    },
    stdio: "ignore",
  });
  for (let i = 0; i < 150; i++) {
    if (existsSync(join(directory, "data/runtime.json"))) {
      connection = JSON.parse(
        readFileSync(join(directory, "data/runtime.json"), "utf8"),
      );
      return;
    }
    if (server.exitCode !== null) throw new Error("Production server exited.");
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("Production server did not start.");
});
test.afterAll(async () => {
  if (server && server.exitCode === null) {
    server.kill("SIGTERM");
    await new Promise<void>((resolve) => server.once("exit", () => resolve()));
  }
  rmSync(directory, { recursive: true, force: true });
});
test("learning and career flows use the redesigned UI and survive restart", async ({
  page,
}) => {
  await page.goto(`${connection.origin}/connect?key=${connection.key}`);
  await expect(page).toHaveURL(`${connection.origin}/setup`);
  await expect(
    page.getByRole("heading", { name: "Name your workspace" }),
  ).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Workspace" })).toHaveCount(
    0,
  );
  await page.goto(`${connection.origin}/projects`);
  await expect(page).toHaveURL(`${connection.origin}/setup`);
  await page
    .getByLabel("Workspace name", { exact: true })
    .fill("Learning workspace");
  await capture(page, "test-results/setup-workspace-desktop.png");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Choose a coding agent" }),
  ).toBeFocused();
  await expect(page.getByLabel("Workspace name", { exact: true })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByLabel("Workspace name", { exact: true })).toHaveValue(
    "Learning workspace",
  );
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await capture(page, "test-results/setup-desktop.png");
  await page.setViewportSize({ width: 768, height: 1000 });
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 768);
  await capture(page, "test-results/setup-tablet.png");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
  await capture(page, "test-results/setup-mobile.png");
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/action", async (route) => {
    if (route.request().postDataJSON().op === "setup") {
      await route.fulfill({
        status: 503,
        json: { error: "Could not save workspace. Retry." },
      });
    } else await route.continue();
  });
  await page.getByRole("button", { name: "Finish setup", exact: true }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "Could not save workspace. Retry.",
  );
  await expect(page).toHaveURL(`${connection.origin}/setup`);
  await page.unroute("**/api/action");
  await page.getByRole("button", { name: "Skip for now", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Projects", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Projects", exact: true }),
  ).toBeVisible();
  await page.goto(`${connection.origin}/setup`);
  await expect(page).toHaveURL(`${connection.origin}/projects`);
  await expect(
    page.getByRole("heading", { name: "Projects", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Projects", exact: true }).click();
  await page
    .getByRole("button", { name: "Add project", exact: true })
    .first()
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await capture(page, "test-results/projects-add-desktop.png");
  await page
    .getByRole("button", { name: "Open local folder", exact: false })
    .click();
  await page.getByLabel("Project name", { exact: true }).fill("Taskboard");
  await page.getByLabel("Local folder", { exact: true }).fill(directory);
  await page.getByRole("button", { name: "Browse…", exact: true }).click();
  await page.getByRole("button", { name: "project", exact: true }).click();
  await page
    .getByRole("button", { name: "Select this folder", exact: true })
    .click();
  await expect(page.getByLabel("Local folder", { exact: true })).toHaveValue(
    root,
  );
  await page
    .getByLabel("Description (optional)")
    .fill("A collaborative task manager");
  await page.getByRole("button", { name: "Open project", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Taskboard", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Add module", exact: true })
    .first()
    .click();
  await page.getByLabel("Module name", { exact: true }).fill("Background jobs");
  await page
    .getByLabel("Module purpose", { exact: true })
    .fill("Send reminders reliably when work runs more than once.");
  await page.getByLabel("Selected relative file paths").fill("worker.ts");
  await page
    .getByRole("button", { name: "Capture selected files", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Background jobs", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Choose topics", exact: true })
    .click();
  await page.getByLabel("Retries and failure", { exact: true }).check();
  await page
    .getByLabel("Idempotent operations (prerequisite: retries)", {
      exact: true,
    })
    .check();
  await page
    .getByRole("button", { name: "Propose selected topics for review" })
    .click();
  await page.getByRole("button", { name: "Adopt this version" }).click();
  await expect(
    page.getByText("Adopted · Version 1", { exact: true }),
  ).toBeVisible();
  await capture(page, "test-results/module-desktop.png");
  await page
    .getByRole("button", { name: "Start a check", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Check your understanding",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByLabel("The queue can redeliver the job", { exact: true })
    .check();
  await page
    .getByRole("button", { name: "Next question", exact: true })
    .click();
  await page
    .getByLabel("Record a stable operation key atomically with the effect", {
      exact: true,
    })
    .check();
  await page
    .getByRole("button", { name: "Next question", exact: true })
    .click();
  await page
    .getByLabel("Your explanation or proposed change")
    .fill(
      "Record the operation key with the side effect in one transaction. A crash before acknowledgement may repeat the job; duplicates return the prior result.",
    );
  await page.getByLabel("Assistance used").selectOption("none");
  await page.getByRole("button", { name: "Submit issued answers" }).click();
  await expect(
    page.getByRole("heading", { name: "Your feedback", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Needs review · ungraded", { exact: true }),
  ).toBeVisible();
  await capture(page, "test-results/feedback-desktop.png");
  await page
    .getByRole("link", { name: "Learning history", exact: true })
    .click();
  await expect(
    page.getByRole("cell", { name: "Not yet assessed", exact: true }).first(),
  ).toBeVisible();
  await capture(page, "test-results/history-desktop.png");
  await page.getByRole("link", { name: "Jobs & gaps", exact: true }).click();
  await page
    .getByRole("button", { name: "Add job description", exact: true })
    .first()
    .click();
  await page.getByLabel("Role / company").fill("Backend developer");
  await page
    .getByRole("textbox", {
      name: "Job description (up to 40 non-empty lines)",
      exact: true,
    })
    .fill(
      "Build idempotent background processing\nFive years professional experience",
    );
  await page.getByRole("button", { name: "Extract lines for review" }).click();
  await page
    .getByRole("button", { name: "Review requirements", exact: true })
    .click();
  await page.getByLabel("Topic mapping").first().selectOption("idempotency");
  await page
    .getByRole("button", { name: "Adopt reviewed requirement set" })
    .click();
  await expect(
    page.getByText("partial: limited quiz evidence", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("unmapped / requires other evidence", { exact: true }),
  ).toBeVisible();
  await capture(page, "test-results/jobs-desktop.png");
  await page
    .getByRole("tab", { name: "Preparation plan", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Adopt this preparation plan" })
    .click();
  await page
    .getByLabel("Project example")
    .selectOption({ label: "Background jobs" });
  await page.getByRole("button", { name: "Start text interview" }).click();
  await page
    .getByLabel("Your answer", { exact: true })
    .fill(
      "I would begin with a stable operation identity, atomic writes, and recovery tests.",
    );
  await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Your answer", { exact: true })).toHaveValue(
    "I would begin with a stable operation identity, atomic writes, and recovery tests.",
  );
  await page
    .getByRole("button", { name: "Next question", exact: true })
    .click();
  await capture(page, "test-results/interview-desktop.png");
  const count = await page.locator(".meta-strip").innerText();
  const match = count.match(/Question \d+ of (\d+)/);
  if (!match) throw new Error("Question count missing");
  const total = Number(match[1]);
  for (let i = 1; i < total; i++) {
    await page
      .getByLabel("Your answer", { exact: true })
      .fill(
        "I would state assumptions, explain my actual contribution and validate the failure boundary. No invented professional experience.",
      );
    if (i < total - 1)
      await page
        .getByRole("button", { name: "Next question", exact: true })
        .click();
  }
  await page
    .getByRole("button", { name: "Save interview and review prompts" })
    .click();
  await expect(
    page.getByText("Review and follow up", { exact: true }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
  await capture(page, "test-results/interview-mobile.png");
  server.kill("SIGTERM");
  await new Promise<void>((resolve) => server.once("exit", () => resolve()));
  server = spawn(process.execPath, ["dist/server.cjs"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      KYNETIC_DATA_DIR: join(directory, "data"),
      NODE_ENV: "production",
    },
    stdio: "ignore",
  });
  for (let i = 0; i < 100; i++) {
    if (existsSync(join(directory, "data/runtime.json"))) {
      connection = JSON.parse(
        readFileSync(join(directory, "data/runtime.json"), "utf8"),
      );
      break;
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  await page.goto(`${connection.origin}/connect?key=${connection.key}`);
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  await page
    .getByRole("link", { name: "Learning history", exact: true })
    .click();
  await page.getByRole("tab", { name: "Timeline" }).click();
  await expect(
    page.getByText("Submitted Background jobs check", { exact: true }).first(),
  ).toBeVisible();
});
test("project create/search/layout/edit/folder browse/clone validation/removal work end to end", async ({
  page,
}) => {
  await page.goto(`${connection.origin}/connect?key=${connection.key}`);
  await page.getByRole("link", { name: "Projects", exact: true }).click();
  await page
    .getByRole("button", { name: "Add project", exact: true })
    .first()
    .click();
  await page
    .getByRole("button", { name: "Create new project", exact: false })
    .click();
  await page
    .getByLabel("Project name", { exact: true })
    .fill("personal-website");
  await page.getByLabel("Project location", { exact: true }).fill(directory);
  await page
    .getByLabel("Description (optional)")
    .fill("A place for selected work and writing");
  await page
    .getByRole("button", { name: "Create project", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "personal-website", exact: true }),
  ).toBeVisible();
  expect(existsSync(join(directory, "personal-website"))).toBeTruthy();
  await page.getByRole("button", { name: "Project actions" }).click();
  await page.getByRole("button", { name: "Edit project", exact: true }).click();
  await page
    .getByLabel("Project name", { exact: true })
    .fill("Personal website");
  await page.getByRole("button", { name: "Save project" }).click();
  await expect(
    page.getByRole("heading", { name: "Personal website", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Projects", exact: true })
    .first()
    .click();
  await page.getByRole("textbox", { name: "Find a project" }).fill("website");
  await expect(page.locator(".project-row")).toHaveCount(1);
  await page.getByRole("button", { name: "Grid view" }).click();
  await expect(page.locator(".project-list")).toHaveClass(/grid/);
  await page.getByRole("textbox", { name: "Find a project" }).fill("not-found");
  await expect(
    page.getByRole("heading", { name: "No matching projects" }),
  ).toBeVisible();
  await page.getByRole("textbox", { name: "Find a project" }).fill("");
  await page.getByRole("button", { name: "List view" }).click();
  await capture(page, "test-results/projects-desktop.png");
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 768);
  await capture(page, "test-results/projects-tablet.png");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
  await capture(page, "test-results/projects-mobile.png");
  await page.setViewportSize({ width: 1280, height: 900 });
  await page
    .getByRole("button", { name: "Add project", exact: true })
    .first()
    .click();
  await page
    .getByRole("button", { name: "Clone from Git", exact: false })
    .click();
  await page.getByLabel("Repository URL").fill("https://example.com/repo.git");
  await page.getByLabel("Clone location").fill(directory);
  await page.getByLabel("Folder name").fill("personal-website");
  await page
    .getByRole("button", { name: "Clone repository", exact: true })
    .click();
  await expect(
    page.getByRole("dialog").getByText(/Destination already exists/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.getByRole("link", { name: /^Personal website/ }).click();
  await page.getByRole("button", { name: "Project actions" }).click();
  await page.getByRole("button", { name: "Remove from Kynetic" }).click();
  await page.getByRole("textbox").fill("Personal website");
  await page.getByRole("button", { name: "Remove project records" }).click();
  await expect(
    page.getByRole("heading", { name: "Projects", exact: true }),
  ).toBeVisible();
  expect(existsSync(join(directory, "personal-website"))).toBeTruthy();
});
test("remaining screen layouts, keyboard tabs, and dialog focus stay usable", async ({
  page,
}) => {
  await page.goto(`${connection.origin}/connect?key=${connection.key}`);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await capture(page, "test-results/today-desktop.png");
  await page.getByRole("link", { name: "Projects", exact: true }).click();
  await page
    .getByRole("button", { name: "Add project", exact: true })
    .first()
    .click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Add project", exact: true }).first(),
  ).toBeFocused();
  await page.getByRole("link", { name: /^Taskboard/ }).click();
  await capture(page, "test-results/project-detail-desktop.png");
  const firstTab = page.getByRole("tab", { name: "Modules", exact: true });
  await firstTab.focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("tab", { name: "Project files", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Home");
  await page.locator(".workspace-button").click();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await capture(page, "test-results/settings-desktop.png");
  await page.getByRole("tab", { name: "General", exact: true }).click();
  await expect(
    page.getByLabel("Workspace name", { exact: true }),
  ).toBeVisible();
  await page.locator(".workspace-button").click();
  await expect(
    page.getByRole("link", { name: "Workspace setup", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Settings", exact: true }),
  ).toBeVisible();
});
test("folder picker never selects a previous or out-of-order directory", async ({
  page,
}) => {
  await page.goto(`${connection.origin}/connect?key=${connection.key}`);
  await page.getByRole("link", { name: "Projects", exact: true }).click();
  await page
    .getByRole("button", { name: "Add project", exact: true })
    .first()
    .click();
  await page
    .getByRole("button", { name: "Open local folder", exact: false })
    .click();
  await page.getByLabel("Local folder", { exact: true }).fill(directory);
  await page.getByRole("button", { name: "Browse…", exact: true }).click();
  const picker = page.getByRole("dialog", {
    name: "Choose a local folder",
    exact: true,
  });
  const path = picker.getByRole("textbox", {
      name: "Folder path",
      exact: true,
    }),
    select = picker.getByRole("button", {
      name: "Select this folder",
      exact: true,
    });
  await expect(select).toBeEnabled();
  await path.fill(join(directory, "missing-directory"));
  await expect(select).toBeDisabled();
  await picker.getByRole("button", { name: "Go", exact: true }).click();
  await expect(picker.getByRole("alert")).toContainText(
    "accessible local project directory",
  );
  await expect(select).toBeDisabled();
  await capture(page, "test-results/folder-picker-error.png");
  let release: () => void = () => {};
  let started: () => void = () => {};
  const pending = new Promise<void>((resolve) => (release = resolve)),
    requested = new Promise<void>((resolve) => (started = resolve));
  const slow = join(directory, "slow-directory");
  await page.route("**/api/action", async (route) => {
    const body = route.request().postDataJSON();
    if (body.op === "directory.browse" && body.path === slow) {
      started();
      await pending;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          path: directory,
          parent: null,
          entries: [],
          truncated: false,
        }),
      });
    } else await route.continue();
  });
  try {
    await path.fill(slow);
    await picker.getByRole("button", { name: "Go", exact: true }).click();
    await requested;
    await path.fill(root);
    await expect(select).toBeDisabled();
    await picker.getByRole("button", { name: "Go", exact: true }).click();
    await expect(path).toHaveValue(root);
    await expect(select).toBeEnabled();
    const delayed = page.waitForResponse(
      (response) =>
        response.request().method() === "POST" &&
        response.url().endsWith("/api/action") &&
        response.request().postDataJSON().path === slow,
    );
    release();
    await (await delayed).finished();
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
    );
    await expect(path).toHaveValue(root);
    await capture(page, "test-results/folder-picker-current.png");
    await select.click();
    await expect(page.getByLabel("Local folder", { exact: true })).toHaveValue(
      root,
    );
  } finally {
    release();
    await page.unroute("**/api/action");
  }
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
});
