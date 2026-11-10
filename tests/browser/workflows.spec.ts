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
async function expectNoHorizontalOverflow(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          Math.max(
            document.body.scrollWidth,
            document.documentElement.scrollWidth,
          ) <= window.innerWidth,
      ),
    )
    .toBe(true);
}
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
    page.getByRole("heading", { name: "Your learning, on this device" }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Main navigation" }),
  ).toHaveCount(0);
  await page.goto(`${connection.origin}/projects`);
  await expect(page).toHaveURL(`${connection.origin}/setup`);
  await expect(page.getByLabel("Workspace name", { exact: true })).toHaveCount(
    0,
  );
  await capture(page, "test-results/setup-workspace-desktop.png");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Choose a coding agent" }),
  ).toBeFocused();
  await expect(page.getByLabel("Workspace name", { exact: true })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(
    page.getByRole("heading", {
      name: "Your learning, on this device",
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await capture(page, "test-results/setup-desktop.png");
  await page.setViewportSize({ width: 768, height: 1000 });
  await expectNoHorizontalOverflow(page);
  await capture(page, "test-results/setup-tablet.png");
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoHorizontalOverflow(page);
  await capture(page, "test-results/setup-mobile.png");
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/action", async (route) => {
    if (route.request().postDataJSON().op === "setup") {
      await route.fulfill({
        status: 503,
        json: { error: "Could not save settings. Retry." },
      });
    } else await route.continue();
  });
  await page.getByRole("button", { name: "Finish setup", exact: true }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "Could not save settings. Retry.",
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
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Projects", exact: true })
    .click();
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
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Skills", exact: true })
    .click();
  await page.getByRole("tab", { name: "Module history", exact: true }).click();
  await expect(
    page.getByRole("cell", { name: "Not yet assessed", exact: true }).first(),
  ).toBeVisible();
  await capture(page, "test-results/history-desktop.png");
  await page.getByRole("link", { name: "Jobs", exact: true }).click();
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
  await expectNoHorizontalOverflow(page);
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
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Skills", exact: true })
    .click();
  await page.getByRole("tab", { name: "Module history", exact: true }).click();
  await page.getByRole("tab", { name: "Timeline" }).click();
  await expect(
    page.getByText("Submitted Background jobs check", { exact: true }).first(),
  ).toBeVisible();
});
test("project create/search/layout/edit/folder browse/clone validation/removal work end to end", async ({
  page,
}) => {
  await page.goto(`${connection.origin}/connect?key=${connection.key}`);
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Projects", exact: true })
    .click();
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
  await expectNoHorizontalOverflow(page);
  await capture(page, "test-results/projects-tablet.png");
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoHorizontalOverflow(page);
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
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Projects", exact: true })
    .click();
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
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await capture(page, "test-results/settings-desktop.png");
  await page.getByRole("tab", { name: "Data & backups", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Local data & backups", exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Workspace name", { exact: true })).toHaveCount(
    0,
  );
  await expect(page.locator(".workspace-bar, .workspace-button")).toHaveCount(
    0,
  );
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
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Projects", exact: true })
    .click();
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

test("goals, Today, combined source claims and skill-only adaptive assessments are real persistent flows", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto(`${connection.origin}/connect?key=${connection.key}`);
  const initial = await (
    await page.request.get(`${connection.origin}/api/state`)
  ).json();
  if (!initial.preferences) {
    await page.goto(`${connection.origin}/setup`);
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page
      .getByRole("button", { name: "Skip for now", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Projects", exact: true }),
    ).toBeVisible();
  }
  await page.goto(`${connection.origin}/roadmaps`);
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await expect(nav.getByRole("link")).toHaveText([
    "Agent",
    "Today",
    "Projects",
    "Goals/Roadmaps",
    "Jobs",
    "Skills",
    "Quiz",
    "Interview",
  ]);
  await page.getByRole("button", { name: "Add goal", exact: true }).click();
  await page
    .getByLabel("Goal title", { exact: true })
    .fill("Synthetic basic Python");
  await page
    .getByLabel("Concrete outcome")
    .fill("Explain basic Python functions independently.");
  await page.getByRole("button", { name: "Save goal", exact: true }).click();
  const goal = page.locator("section").filter({
    has: page.getByRole("heading", {
      name: "Synthetic basic Python",
      exact: true,
    }),
  });
  await goal.getByLabel("New roadmap title").fill("Personal foundations");
  await goal.getByRole("button", { name: "Create roadmap" }).click();
  await page.getByRole("button", { name: "Edit roadmap revision" }).click();
  await page.getByRole("button", { name: "Add task", exact: true }).click();
  await page
    .getByLabel("Task title", { exact: true })
    .fill("Read and explain a Python function");
  await page.getByLabel("Skill/topic").fill("python");
  await page
    .getByLabel("Reason for revision")
    .fill("Start with my stated outcome.");
  await page.getByRole("button", { name: "Save proposal for review" }).click();
  await page
    .getByRole("button", { name: "Adopt revision 1", exact: true })
    .click();
  await expect(
    page.getByText("0 / 1 required tasks complete", { exact: false }),
  ).toBeVisible();
  await nav.getByRole("link", { name: "Today", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Today", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("article")
    .filter({
      has: page.getByRole("heading", {
        name: "Read and explain a Python function",
        exact: true,
      }),
    })
    .getByRole("combobox", { name: "Task status", exact: true })
    .selectOption("done");
  await page.reload();
  await expect(
    page.getByText("1 / 1 required tasks complete", { exact: false }),
  ).toBeVisible();
  await page.goto(`${connection.origin}/profile`);
  for (const name of ["Resume Alpha", "Resume Beta"]) {
    await page.getByLabel("Source name", { exact: true }).fill(name);
    await page
      .getByLabel("Text or exported information")
      .fill("Python: synthetic claimed experience.");
    await page.getByRole("button", { name: "Import for review" }).click();
    await page
      .getByLabel("Interpretation", { exact: true })
      .selectOption("claimed");
    await page
      .getByRole("button", { name: "Save source review", exact: true })
      .click();
    await page.goto(`${connection.origin}/profile`);
  }
  await page.goto(`${connection.origin}/skills`);
  await expect(page.getByText(/2 source claims/)).toBeVisible();
  await expect(
    page
      .locator("section")
      .filter({
        has: page.getByRole("heading", { name: "python", exact: true }),
      })
      .getByText("Score: not assessed", { exact: true }),
  ).toBeVisible();
  await nav.getByRole("link", { name: "Quiz", exact: true }).click();
  await page.getByLabel("Skills (comma separated)").fill("Python");
  await page.getByRole("button", { name: "Start quiz", exact: true }).click();
  for (let i = 0; i < 8; i++) {
    await page.getByRole("radio").first().check();
    await page
      .getByLabel("Assistance used", { exact: true })
      .selectOption("none");
    await page
      .getByRole("button", { name: "Submit answer", exact: true })
      .click();
    if (i < 7)
      await page
        .getByRole("button", { name: "Generate next question", exact: true })
        .click();
  }
  await expect(
    page.getByRole("heading", { name: /Overall basic-language score:/ }),
  ).toBeVisible();
  const quizUrl = page.url();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: /Overall basic-language score:/ }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoHorizontalOverflow(page);
  await capture(page, "test-results/adaptive-python-mobile.png");
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${connection.origin}/interview`);
  await page.getByLabel("Skills (comma separated)").fill("Python");
  await page
    .getByRole("button", { name: "Start interview", exact: true })
    .click();
  await page.getByRole("radio").first().check();
  await page
    .getByLabel("Assistance used", { exact: true })
    .selectOption("notes");
  await page
    .getByRole("button", { name: "Submit answer", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Generate next question", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Generate next question", exact: true }),
  ).toBeVisible();
  await page.goto(`${connection.origin}/resources`);
  await page.getByRole("tab", { name: "Find & review", exact: true }).click();
  await page
    .getByLabel("Public HTTPS resource URL")
    .fill("https://127.0.0.1/private");
  await page
    .getByRole("button", { name: "Retrieve and split into sections" })
    .click();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "Private/local",
  );
  await page.goto(`${connection.origin}/agent`);
  await page
    .getByLabel("Conversation title", { exact: true })
    .fill("Synthetic saved planning");
  await page
    .getByText("Agent profile & selected context", { exact: false })
    .click();
  await page
    .getByRole("checkbox", { name: "Resume Beta", exact: true })
    .check();
  await page
    .getByRole("button", { name: "Start conversation", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Synthetic saved planning",
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", {
      name: "Synthetic saved planning",
      exact: true,
    }),
  ).toBeVisible();
  const conversationUrl = page.url();
  await page.goto(`${connection.origin}/profile`);
  await page.getByRole("link", { name: "Resume Beta", exact: true }).click();
  await page
    .getByRole("button", {
      name: "Remove source and dependent private context",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", { name: "Profile sources", exact: true }),
  ).toBeVisible();
  await page.goto(conversationUrl);
  await expect(
    page.getByRole("heading", {
      name: "Conversation unavailable",
      exact: true,
    }),
  ).toBeVisible();
  await page.goto(quizUrl);
  await expect(
    page.getByRole("heading", { name: /Overall basic-language score:/ }),
  ).toBeVisible();
  await capture(page, "test-results/adaptive-python-desktop.png");
});

test("tracking views share task state, prerequisites, notes, history and scheduling", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto(`${connection.origin}/connect?key=${connection.key}`);
  async function action(operation: Record<string, unknown>) {
    const response = await page.request.post(
      `${connection.origin}/api/action`,
      { headers: { origin: connection.origin }, data: operation },
    );
    expect(response.ok(), await response.text()).toBeTruthy();
    return response.json();
  }
  const initial = await (
    await page.request.get(`${connection.origin}/api/state`)
  ).json();
  if (!initial.preferences)
    await action({
      op: "setup",
      name: "Synthetic tracking workspace",
      defaultAgent: "none",
    });
  const goal = await action({
    op: "goal.save",
    title: "Synthetic tracking review",
    outcome: "Explain retries with evidence from a selected module.",
    depth: "applied",
  });
  const roadmap = await action({
    op: "roadmap.create",
    goalId: goal.id,
    title: "Tracking test roadmap",
  });
  const first = crypto.randomUUID(),
    second = crypto.randomUUID();
  const tasks = [
    {
      id: first,
      title: "Read retry semantics",
      skill: "retries",
      milestone: "Foundations",
      required: true,
      prerequisites: [],
      minutes: 20,
      moduleId: null,
      resourceId: null,
    },
    {
      id: second,
      title: "Explain duplicate delivery",
      skill: "idempotency",
      milestone: "Explain",
      required: true,
      prerequisites: [first],
      minutes: 30,
      moduleId: null,
      resourceId: null,
    },
  ];
  const proposal = await action({
    op: "roadmap.propose",
    roadmapId: roadmap.id,
    revision: 0,
    tasks,
    rationale: "Synthetic tracking workflow.",
  });
  await action({
    op: "roadmap.adopt",
    roadmapId: roadmap.id,
    revision: 0,
    versionId: proposal.id,
  });
  await page.goto(
    `${connection.origin}/today?view=board&roadmap=${roadmap.id}`,
  );
  await expect(
    page.getByRole("tab", { name: "Board", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(
    page.getByRole("button", {
      name: "Complete Explain duplicate delivery",
      exact: true,
    }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Complete Read retry semantics", exact: true })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Complete Explain duplicate delivery",
      exact: true,
    }),
  ).toBeEnabled();
  await page
    .getByRole("button", {
      name: "Details for Explain duplicate delivery",
      exact: true,
    })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page
    .getByLabel("Blocker / completion note", { exact: true })
    .fill("Need an example of a repeated side effect.");
  await page
    .getByRole("dialog")
    .getByLabel("Status", { exact: true })
    .selectOption("blocked");
  await page.getByRole("button", { name: "Save task", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByText("Need an example of a repeated side effect.", {
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "List", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Filter by roadmap", exact: true })
    .selectOption(roadmap.id);
  await page
    .getByRole("combobox", { name: "Filter by task status", exact: true })
    .selectOption("blocked");
  await expect(page.locator(".tracked-task")).toHaveCount(1);
  await page
    .getByRole("textbox", { name: "Search tasks", exact: true })
    .fill("does-not-exist");
  await expect(
    page.getByRole("heading", { name: "No tasks match these filters" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Clear filters", exact: true })
    .click();
  await page.getByRole("tab", { name: "Progress", exact: true }).click();
  const progress = page.getByRole("progressbar", {
    name: "Synthetic tracking review work completion",
    exact: true,
  });
  await expect(progress).toHaveAttribute("aria-valuenow", "1");
  await expect(progress).toHaveAttribute("aria-valuemax", "2");
  await page.getByRole("button", { name: "Schedule", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Scheduling approach", exact: true })
    .selectOption("focus");
  await page
    .getByLabel("Focus roadmap", { exact: true })
    .selectOption(roadmap.id);
  await page
    .getByRole("button", { name: "Save scheduling", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("tab", { name: "Activity", exact: true }).click();
  await expect(
    page
      .locator(".timeline-entry")
      .filter({ hasText: "Need an example of a repeated side effect." }),
  ).toBeVisible();
  // Retirement retains completed work and its activity even when it leaves the active task list.
  const revision = await action({
    op: "roadmap.propose",
    roadmapId: roadmap.id,
    revision: 1,
    tasks: [{ ...tasks[1], prerequisites: [] }],
    rationale: "Retain history while retiring a completed task.",
  });
  await action({
    op: "roadmap.adopt",
    roadmapId: roadmap.id,
    revision: 1,
    versionId: revision.id,
  });
  await page.reload();
  await expect(
    page.locator(".timeline-entry").filter({ hasText: "Read retry semantics" }),
  ).toBeVisible();
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const view of ["overview", "board", "list", "progress"]) {
      await page.goto(`${connection.origin}/today?view=${view}`);
      await expect(
        page.getByRole("heading", { name: "Today", exact: true }),
      ).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await capture(page, `test-results/tracking-${view}-${width}.png`);
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Schedule", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(
    await page
      .getByRole("dialog")
      .evaluate((el) => getComputedStyle(el).transitionDuration),
  ).toBe("0s");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("navigation preserves the workspace without startup flashes or tab round trips", async ({
  page,
}) => {
  await page.goto(`${connection.origin}/connect?key=${connection.key}`);
  const state = await (
    await page.request.get(`${connection.origin}/api/state`)
  ).json();
  if (!state.preferences) {
    await page.request.post(`${connection.origin}/api/action`, {
      headers: { origin: connection.origin },
      data: {
        op: "setup",
        name: "Synthetic navigation workspace",
        defaultAgent: "none",
      },
    });
  }
  await page.goto(`${connection.origin}/agent`);
  await expect(
    page.getByRole("heading", { name: "Agent", exact: true }),
  ).toBeVisible();
  const sidebar = await page.locator(".sidebar").elementHandle();
  const initialSidebar = await page.locator(".sidebar").boundingBox();
  await page.evaluate(() => {
    const probe = { startupFlashes: 0 };
    Object.assign(window, { kyneticNavigationTest: probe });
    const observer = new MutationObserver((records) => {
      for (const record of records)
        for (const node of record.addedNodes) {
          if (
            node instanceof Element &&
            (node.matches(".startup-screen") ||
              node.querySelector(".startup-screen"))
          )
            probe.startupFlashes++;
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
  // Slow real state reads make transient unmount/loading regressions observable.
  await page.route("**/api/state", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    await route.continue();
  });
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  for (const name of [
    "Today",
    "Projects",
    "Goals/Roadmaps",
    "Skills",
    "Quiz",
    "Interview",
    "Agent",
    "Today",
  ]) {
    await nav.getByRole("link", { name, exact: true }).click();
    await expect(nav.getByRole("link", { name, exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(await sidebar!.evaluate((node) => node.isConnected)).toBe(true);
    const box = await page.locator(".sidebar").boundingBox();
    expect(box!.x).toBe(initialSidebar!.x);
    expect(box!.width).toBe(initialSidebar!.width);
  }
  await expect(
    page.getByRole("heading", { name: "Today", exact: true }),
  ).toBeVisible();
  const tabBar = await page.getByRole("tablist").elementHandle();
  const tabBox = await page.getByRole("tablist").boundingBox();
  let routeRequests = 0;
  page.on("request", (request) => {
    if (
      request.headers().rsc === "1" ||
      new URL(request.url()).searchParams.has("_rsc")
    )
      routeRequests++;
  });
  for (const view of ["Board", "List", "Progress", "Activity", "Overview"]) {
    await page.getByRole("tab", { name: view, exact: true }).click();
    await expect(
      page.getByRole("tab", { name: view, exact: true }),
    ).toHaveAttribute("aria-selected", "true");
    expect(await tabBar!.evaluate((node) => node.isConnected)).toBe(true);
    const box = await page.getByRole("tablist").boundingBox();
    expect(box!.x).toBe(tabBox!.x);
    expect(box!.y).toBe(tabBox!.y);
    expect(box!.width).toBe(tabBox!.width);
  }
  expect(routeRequests).toBe(0);
  expect(
    await page.evaluate(
      () =>
        (
          window as unknown as Window & {
            kyneticNavigationTest: { startupFlashes: number };
          }
        ).kyneticNavigationTest.startupFlashes,
    ),
  ).toBe(0);
});
