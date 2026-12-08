import { test, expect, type Page, type Locator } from "@playwright/test";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  existsSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { spawn, type ChildProcess } from "node:child_process";
let directory: string,
  root: string,
  server: ChildProcess,
  connection: { origin: string; key: string };
async function chooseOption(
  control: Locator,
  choice: string | { label: string },
) {
  control = control.and(control.page().getByRole("combobox"));
  const label =
    typeof choice === "string"
      ? await control
          .locator("..")
          .locator("select")
          .evaluate(
            (el, value) =>
              Array.from((el as HTMLSelectElement).options).find(
                (option) => option.value === value,
              )?.textContent || "",
            choice,
          )
      : choice.label;
  await control.click();
  const listId = await control.getAttribute("aria-controls");
  await control
    .page()
    .locator(`[id="${listId}"]`)
    .getByRole("option", { name: label, exact: true })
    .click();
}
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
async function noProjectControls(page: Page) {
  await expect(page.getByRole("tablist")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Add module" })).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Project actions" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Project context" }),
  ).toHaveCount(0);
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
async function waitForBrowserServer() {
  const file = join(directory, "data/runtime.json");
  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error("Production server exited.");
    if (existsSync(file)) {
      const runtime = JSON.parse(readFileSync(file, "utf8"));
      if (runtime.pid === server.pid) return runtime;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("Production server did not start.");
}
test.beforeAll(async () => {
  test.setTimeout(60000);
  directory = mkdtempSync(join(tmpdir(), "kynetic-browser-"));
  root = join(directory, "project");
  mkdirSync(root);
  writeFileSync(join(root, "worker.ts"), "export const retries = 3;\n");
  const binaries = join(directory, "bin");
  mkdirSync(binaries);
  writeFileSync(
    join(binaries, "codex"),
    `#!${process.execPath}
if (process.argv.includes("--version")) {
  console.log("codex-cli 0.167.0");
} else {
  const request = require("fs").readFileSync(0, "utf8");
  if (!request.includes("SYNTHETIC_PROJECT_QUIZ")) process.exit(1);
  const slots = JSON.parse(request.split("\\nSLOTS ")[1].split("\\n")[0]);
  const result = { items: slots.map((module, index) => ({
    prompt: "Which design would fit scenario " + (index + 1) + " for " + module + "?",
    options: ["Separate responsibilities", "Duplicate the source of truth", "Share every intermediate state", "Remove all boundaries"],
    correct: 0,
    explanation: "A dedicated boundary keeps responsibilities independent.",
  })) };
  console.log(JSON.stringify({ type: "item.completed", item: { type: "agent_message", text: JSON.stringify(result) } }));
}
`,
    { mode: 0o755 },
  );
  server = spawn(process.execPath, ["dist/server.cjs"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      KYNETIC_DATA_DIR: join(directory, "data"),
      PATH: [join(directory, "bin"), process.env.PATH].join(delimiter),
      NODE_ENV: "production",
    },
    stdio: "ignore",
  });
  connection = await waitForBrowserServer();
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
  test.setTimeout(90000);
  await page.goto(`${connection.origin}/connect?key=${connection.key}`);
  await expect(page).toHaveURL(`${connection.origin}/setup`);
  await expect(page.getByRole("heading", { name: "Set your first learning goal" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main navigation" })).toHaveCount(0);
  await page.goto(`${connection.origin}/projects`);
  await expect(page).toHaveURL(`${connection.origin}/setup`);
  await expect(page.getByRole("button", { name: "Skip setup" })).toBeVisible();
  await capture(page, "test-results/setup-desktop.png");

  await page.getByLabel("What do you want to achieve?").fill("Build reliable background jobs");
  await page.getByLabel("What would success look like?").fill("Demonstrate that duplicate jobs send one reminder");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Where are you starting?" })).toBeFocused();
  await page.getByLabel("What can you already do?").fill("Queue jobs and read logs");
  await page.getByLabel("Where do you need help?").fill("Handle retries safely");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByLabel("What do you want to achieve?")).toHaveValue("Build reliable background jobs");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByLabel("Where do you need help?")).toHaveValue("Handle retries safely");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Add work you already have" })).toBeFocused();
  await page.setViewportSize({ width: 768, height: 1000 });
  await expectNoHorizontalOverflow(page);
  await capture(page, "test-results/setup-tablet.png");
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoHorizontalOverflow(page);
  await capture(page, "test-results/setup-mobile.png");
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole("button", { name: /R?sum?/ }).click();
  await expect(page.getByLabel("Choose document")).toBeAttached();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /GitLab/ }).click();
  await expect(page.getByLabel("Repository URL")).toHaveAttribute("placeholder", /gitlab.com/);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /LinkedIn/ }).click();
  await expect(page.getByLabel("Profile or export text")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /^Project / }).click();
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
  await expect(page).toHaveURL(`${connection.origin}/setup`);
  await expect(page.locator(".guided-added").getByText("Taskboard", { exact: true })).toBeVisible();
  await chooseOption(page.getByRole("combobox", { name: "Use a project in the roadmap (optional)" }), { label: "Taskboard" });
  await page.route("**/api/action", async (route) => {
    if (route.request().postDataJSON().op === "setup") {
      await route.fulfill({
        status: 503,
        json: { error: "Could not save settings. Retry." },
      });
    } else await route.continue();
  });
  await page.getByRole("button", { name: "Review draft roadmap" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("Could not save settings. Retry.");
  await expect(page).toHaveURL(`${connection.origin}/setup`);
  await page.unroute("**/api/action");
  await page.getByRole("button", { name: "Review draft roadmap" }).click();
  await expect(page).toHaveURL(/\/roadmaps\/[^/?]+\?review=1$/);
  await expect(page.getByRole("heading", { name: "Build reliable background jobs", exact: true })).toBeVisible();
  await expect(page.getByText(/Try a focused exercise in Taskboard.*Handle retries safely/, { exact: false })).toBeVisible();
  await expect(page.getByText(/Try your success check without assistance/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Build reliable background jobs", exact: true })).toBeVisible();
  await page.goto(`${connection.origin}/setup`);
  await expect(page).toHaveURL(`${connection.origin}/projects`);
  await page.getByRole("link", { name: "Taskboard", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Taskboard", exact: true })).toBeVisible();
  await expect(page.locator(".project-module-card")).toHaveText("Worker");
  // Legacy module learning remains reachable from its saved route.
  const projectId = new URL(page.url()).pathname.split("/").at(-1);
  const response = await page.request.post(`${connection.origin}/api/action`, {
    headers: { origin: connection.origin },
    data: {
      op: "module.add",
      projectId,
      name: "Background jobs",
      purpose: "Send reminders reliably when work runs more than once.",
      paths: ["worker.ts"],
    },
  });
  expect(response.ok()).toBe(true);
  const legacyModule = await response.json();
  await page.goto(
    `${connection.origin}/projects/${projectId}/modules/${legacyModule.id}`,
  );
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
  await chooseOption(page.getByLabel("Assistance used"), "none");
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
  await expect(page.getByRole("tablist")).toHaveCount(0);
  await page.getByRole("link", { name: "TypeScript Not assessed" }).click();
  const skillProject = page
    .getByRole("complementary", { name: "Projects" })
    .getByRole("link", {
      name: "Taskboard",
      exact: true,
    });
  await expect(skillProject).toHaveCSS("border-bottom-width", "0px");
  await skillProject.click();
  await expect(
    page.getByRole("heading", { name: "Taskboard", exact: true }),
  ).toBeVisible();
  await page.reload();
  await page.getByRole("link", { name: "Back to TypeScript" }).click();
  await expect(page).toHaveURL(`${connection.origin}/skills/typescript`);
  await page.getByRole("link", { name: "Back to Skills" }).click();
  await page.getByRole("link", { name: "Jobs", exact: true }).click();
  await page
    .getByRole("button", { name: "Add Job", exact: true })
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
  await chooseOption(page.getByLabel("Topic mapping").first(), "idempotency");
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
  await chooseOption(page.getByLabel("Project example"), {
    label: "Background jobs",
  });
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
      PATH: [join(directory, "bin"), process.env.PATH].join(delimiter),
      NODE_ENV: "production",
    },
    stdio: "ignore",
  });
  connection = await waitForBrowserServer();
  await page.goto(`${connection.origin}/connect?key=${connection.key}`);
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Skills", exact: true })
    .click();
  await page
    .getByRole("link", { name: "retries Not assessed", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "Previous quizzes" }).getByRole("link", {
      name: /Background jobs check/,
    }),
  ).toBeVisible();
});
test("Jobs exposes public listing filters with a secondary manual action", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1340, height: 890 });
  await page.goto(`${connection.origin}/connect?key=${connection.key}`);
  await page.goto(`${connection.origin}/jobs`);
  const search = page.getByRole("button", { name: "Search Jobs", exact: true });
  const addJob = page.getByRole("button", { name: "Add Job", exact: true });
  await expect(search).not.toHaveClass(/secondary/);
  await expect(addJob).toHaveClass(/secondary/);
  await expect(page.getByText("Preferences & project comparison")).toHaveCount(
    0,
  );
  await expect(
    page.getByText("Job discovery is not connected yet.", { exact: false }),
  ).toHaveCount(0);
  await search.click();
  const searchInput = page.getByRole("searchbox", { name: "Role or company" });
  const searchRegion = page.getByRole("region", { name: "Find open roles" });
  await expect(searchInput).toBeFocused();
  await expect(
    searchRegion.getByRole("button", { name: "Search", exact: true }),
  ).toHaveCount(0);

  const queries: Record<string, unknown>[] = [];
  const staleResponse = Promise.withResolvers<void>();
  await page.route("**/api/action", async (route) => {
    const action = route.request().postDataJSON();
    if (action.op !== "job.search") return route.continue();
    queries.push(action);
    if (queries.length === 1)
      return route.fulfill({
        status: 502,
        json: { error: "Job boards are unavailable. Try again." },
      });
    if (action.keywords === "Outdated") await staleResponse.promise;
    const title =
      action.keywords === "Outdated"
        ? "Outdated role"
        : action.keywords
          ? "Backend Engineer"
          : "Designer";
    await route
      .fulfill({
        json: {
          total: 11,
          unavailable: 1,
          pageSize: 10,
          listings: [
            {
              id: "greenhouse-stripe:123",
              revision: "0".repeat(64),
              title,
              company: "Stripe",
              location: "India",
              workplace: "remote",
              url: "https://careers.example.test/job",
              description: "Design idempotent message handling.",
              descriptionTruncated: false,
            },
          ],
        },
      })
      .catch((error) => {
        if (action.keywords !== "Outdated") throw error;
      });
  });
  await searchInput.pressSequentially("Backend Stripe");
  await expect(searchRegion.getByRole("alert")).toHaveText(
    "Job boards are unavailable. Try again.",
  );
  expect(queries.map(({ keywords }) => keywords)).toEqual(["Backend Stripe"]);
  await searchRegion.getByRole("button", { name: "Try again" }).click();
  await expect(
    page.getByRole("heading", { name: "Backend Engineer" }),
  ).toBeVisible();
  await searchRegion.getByRole("button", { name: "Next" }).click();
  await expect(searchRegion.getByText("Page 2 of 2")).toBeVisible();

  const location = searchRegion.getByRole("button", {
    name: "Location",
    exact: true,
  });
  await location.press("Enter");
  const locationInput = searchRegion.getByRole("searchbox", {
    name: "Location",
  });
  await expect(locationInput).toBeFocused();
  await locationInput.fill("India");
  await expect
    .poll(() => queries.at(-1))
    .toMatchObject({ location: "India", page: 1 });
  await locationInput.press("Escape");
  await expect(locationInput).toBeHidden();
  await expect(
    searchRegion.getByRole("button", { name: "Location: India", exact: true }),
  ).toBeFocused();
  const skill = searchRegion.getByRole("button", {
    name: "Skill",
    exact: true,
  });
  await skill.click();
  const skillInput = searchRegion.getByRole("searchbox", { name: "Skill" });
  await expect(skillInput).toBeFocused();
  await skillInput.fill("TypeScript");
  await expect
    .poll(() => queries.at(-1))
    .toMatchObject({ skill: "TypeScript" });
  await skillInput.press("Enter");
  await expect(skillInput).toBeHidden();
  await chooseOption(page.getByLabel("Work arrangement"), "remote");
  await expect
    .poll(() => queries.at(-1))
    .toEqual({
      op: "job.search",
      keywords: "Backend Stripe",
      company: "",
      location: "India",
      skill: "TypeScript",
      workplace: "remote",
      page: 1,
    });
  await searchInput.fill("Outdated");
  await expect.poll(() => queries.at(-1)?.keywords).toBe("Outdated");
  const staleRequestFailed = page.waitForEvent(
    "requestfailed",
    (request) =>
      request.url().endsWith("/api/action") &&
      request.postDataJSON()?.keywords === "Outdated",
  );
  await searchInput.fill("Backend Stripe");
  await staleRequestFailed;
  await expect(
    page.getByRole("heading", { name: "Backend Engineer" }),
  ).toBeVisible();
  staleResponse.resolve();
  await expect(
    page.getByRole("heading", { name: "Outdated role" }),
  ).toHaveCount(0);
  await expect(
    page.getByText("1 job board is temporarily unavailable.", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "View posting" }),
  ).toHaveAttribute("href", "https://careers.example.test/job");
  await searchRegion.getByText("Job description", { exact: true }).click();
  await expect(
    page.getByText("Design idempotent message handling.", { exact: true }),
  ).toBeVisible();
  await capture(page, "test-results/job-search-desktop.png");
  await page.setViewportSize({ width: 768, height: 890 });
  await expectNoHorizontalOverflow(page);
  await capture(page, "test-results/job-search-tablet.png");
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoHorizontalOverflow(page);
  await capture(page, "test-results/job-search-mobile.png");
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(searchInput).toHaveValue("");
  await expect(
    page.getByRole("combobox", { name: "Work arrangement" }),
  ).toHaveText("Work arrangement");
  await expect(page.getByRole("heading", { name: "Designer" })).toBeVisible();
  expect(queries.at(-1)).toMatchObject({
    keywords: "",
    location: "",
    skill: "",
    workplace: "any",
    page: 1,
  });
  await skill.click();
  await expect(skillInput).toHaveValue("");
  await capture(page, "test-results/job-search-filter-mobile.png");
});

test("project creation handles an empty folder and clone validation still works", async ({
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
  await expect(
    page.getByText("No modules found in the source files."),
  ).toBeVisible();
  await noProjectControls(page);
  await page
    .locator(".breadcrumbs")
    .getByRole("link", { name: "Projects" })
    .click();
  await expect(
    page.getByRole("link", { name: "personal-website", exact: true }),
  ).toBeVisible();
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
  await expect(
    page.getByRole("link", { name: "personal-website", exact: true }),
  ).toBeVisible();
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
  await expect(
    page.getByRole("heading", { name: "Modules", exact: true }),
  ).toBeVisible();
  await noProjectControls(page);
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
    await page.getByRole("button", { name: "Skip setup", exact: true }).click();
    await expect(page).toHaveURL(`${connection.origin}/projects`);
  }
  await page.goto(`${connection.origin}/roadmaps`);
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await expect(nav.getByRole("link")).toHaveText([
    "Agent",
    "Today",
    "Projects",
    "Goals",
    "Jobs",
    "Skills",
    "Quiz",
    "Interview",
  ]);
  await page.getByRole("button", { name: "Add goal", exact: true }).click();
  const goalDialog = page.getByRole("dialog", {
    name: "Add a goal",
    exact: true,
  });
  await expect(goalDialog).toBeVisible();
  await goalDialog
    .getByRole("button", { name: /Custom learning goal/i })
    .click();
  await goalDialog
    .getByLabel("Goal title", { exact: true })
    .fill("Synthetic basic Python");
  await goalDialog
    .getByLabel("Concrete outcome")
    .fill("Explain basic Python functions independently.");
  await goalDialog.getByRole("button", { name: "Continue", exact: true }).click();
  await goalDialog.getByRole("button", { name: "Continue", exact: true }).click();
  await goalDialog
    .getByLabel(/Save goal only \(empty draft\)/i)
    .check();
  await goalDialog.getByRole("button", { name: "Save goal", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Synthetic basic Python", exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("New roadmap title")).toHaveCount(0);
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
  await expect(
    page.getByRole("button", { name: "Choose tasks", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", {
      name: "Complete Read and explain a Python function",
      exact: true,
    })
    .click();
  await page.reload();
  await expect(
    page
      .locator(".today-goal")
      .filter({ hasText: "Synthetic basic Python" })
      .getByText("1 / 1 required tasks complete", { exact: false }),
  ).toBeVisible();
  await nav.getByRole("link", { name: "Goals", exact: true }).click();
  const goalCard = page
    .locator(".goal-pathway")
    .filter({ hasText: "Synthetic basic Python" });
  await expect(goalCard.locator(".learning-card")).toHaveCount(1);
  await expect(page.getByText("Add a roadmap", { exact: true })).toHaveCount(0);
  await expect(page.getByLabel("New roadmap title")).toHaveCount(0);
  for (const width of [1340, 768, 390]) {
    await page.setViewportSize({ width, height: 890 });
    await expectNoHorizontalOverflow(page);
    await capture(page, `test-results/goals-single-pathway-${width}.png`);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await goalCard
    .getByRole("button", { name: "Edit goal", exact: true })
    .click();
  await page
    .getByLabel("Concrete outcome")
    .fill("Explain and trace basic Python functions independently.");
  await page.getByRole("button", { name: "Save goal", exact: true }).click();
  await expect(goalCard).toContainText(
    "Explain and trace basic Python functions independently.",
  );
  await expect(goalCard.locator(".learning-card")).toHaveCount(1);
  for (const name of ["Resume Alpha", "Resume Beta"]) {
    await page.goto(`${connection.origin}/resources`);
    await page
      .getByRole("button", { name: "Add a document", exact: true })
      .first()
      .click();
    await page.getByLabel("Choose document").setInputFiles({
      name: `${name}.txt`,
      mimeType: "text/plain",
      buffer: Buffer.from("Python: synthetic claimed experience."),
    });
    await page
      .getByRole("button", { name: "Add document", exact: true })
      .click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page
      .getByRole("link", { name: `Open ${name}.txt`, exact: true })
      .click();
    await page.getByText("Review skill claims", { exact: true }).click();
    await chooseOption(
      page.getByLabel("Interpretation", { exact: true }),
      "claimed",
    );
    await page
      .getByRole("button", { name: "Save source review", exact: true })
      .click();
  }
  await page.goto(`${connection.origin}/skills`);
  await page
    .getByRole("link", { name: "Python Not assessed", exact: true })
    .click();
  await expect(page.getByText(/^Source claims/)).toHaveCount(0);
  const emptyQuizzes = page.getByText("No quizzes taken for this skill yet.");
  await expect(emptyQuizzes).toBeVisible();
  await expect(emptyQuizzes).toHaveCSS("border-top-width", "0px");
  await nav.getByRole("link", { name: "Quiz", exact: true }).click();
  const pythonCard = page.getByRole("link", { name: "Set up Python quiz" });
  await expect(pythonCard.locator("img")).toHaveJSProperty(
    "src",
    `${connection.origin}/technology/python.svg`,
  );
  await expect(
    page.getByRole("link", { name: "Set up JavaScript quiz" }),
  ).toHaveCount(0);
  await pythonCard.click();
  await expect(
    page.getByRole("heading", { name: "Set up quiz" }),
  ).toBeFocused();
  await page.getByRole("link", { name: "Cancel", exact: true }).click();
  await pythonCard.click();
  await page.getByRole("button", { name: "Create quiz" }).click();
  const player = page.locator(".quiz-player");
  await expect(player.getByRole("heading")).toContainText("Python type");
  await expect(player.getByRole("button", { name: "Previous" })).toBeDisabled();
  await expect(player.getByRole("button", { name: "Next" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "History" })).toHaveCount(0);
  await expect(
    page.getByText("Adaptive decisions", { exact: true }),
  ).toHaveCount(0);
  await expect(page.getByText("Assistance used", { exact: true })).toHaveCount(
    0,
  );
  await expect(
    page.getByText("Issued questions and feedback", { exact: true }),
  ).toHaveCount(0);
  await player.getByRole("radio", { name: "Boolean" }).check();
  await player.getByRole("button", { name: "Next" }).click();
  await expect(player.getByRole("heading")).toContainText(
    "condition remains true",
  );
  await page.reload();
  await expect(player.getByRole("heading")).toContainText(
    "condition remains true",
  );
  await player.getByRole("button", { name: "Previous" }).click();
  await expect(player.getByRole("radio", { name: "Boolean" })).toBeChecked();
  await player.getByRole("radio", { name: "Integer" }).check();
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoHorizontalOverflow(page);
  await capture(page, "test-results/quiz-player-mobile.png");
  await page.setViewportSize({ width: 1280, height: 900 });
  const remainingChoices = [
    "A while loop",
    "A dictionary",
    "To pass a result back to the caller",
    "Convert the text to an integer",
    "Continue",
    "A list",
    "When the caller omits an argument for that parameter",
  ];
  for (let i = 0; i < 8; i++) {
    if (i > 0)
      await player
        .getByRole("radio", { name: remainingChoices[i - 1], exact: true })
        .check();
    const heading = await player.getByRole("heading").textContent();
    await player
      .getByRole("button", { name: i === 7 ? "Submit" : "Next", exact: true })
      .click();
    if (i < 7)
      await expect(player.getByRole("heading")).not.toHaveText(heading!);
  }
  await expect(
    page.getByRole("heading", { name: "Quiz results", exact: true }),
  ).toBeFocused();
  const metrics = page.locator(".quiz-results dl");
  await expect(metrics.locator("dt")).toHaveText([
    "Correct answers",
    "Time taken",
    "Accuracy",
    "Estimated skill level",
  ]);
  await expect(metrics.locator("dd")).toHaveText([
    "5 / 8",
    /^(?:\d+m )?\d+s$/,
    "62.5%",
    "50 / 100",
  ]);
  await capture(page, "test-results/quiz-results-desktop.png");
  const quizUrl = page.url();
  await page.goto(`${connection.origin}/skills`);
  const scoredPython = page.getByRole("link", {
    name: "Python Estimated skill level 50 / 100",
    exact: true,
  });
  await expect(scoredPython).toBeVisible();
  await capture(page, "test-results/skills-desktop.png");
  await scoredPython.focus();
  await scoredPython.press("Enter");
  await expect(page).toHaveURL(`${connection.origin}/skills/python`);
  const previousQuiz = page
    .getByRole("region", { name: "Previous quizzes" })
    .getByRole("link", { name: /Basic quiz.*50 \/ 100 estimated/ });
  await expect(previousQuiz).toHaveAttribute("href", new URL(quizUrl).pathname);
  await expect(page.locator("main header")).not.toContainText("50 / 100");
  await expect(
    page.getByRole("link", { name: "Back to Skills" }),
  ).toBeVisible();
  await capture(page, "test-results/skill-detail-desktop.png");
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoHorizontalOverflow(page);
  await capture(page, "test-results/skill-detail-mobile.png");
  await previousQuiz.click();
  await expect(page).toHaveURL(quizUrl);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole("link", { name: "Back to Quiz", exact: true }).click();
  await expect(page).toHaveURL(`${connection.origin}/quiz`);
  await page.getByRole("button", { name: "History", exact: true }).click();
  const quizHistory = page.getByRole("dialog", { name: "Quiz history" });
  await quizHistory.getByLabel("Search quizzes").fill("no matching quiz");
  await expect(
    quizHistory.getByText("No quizzes match your search."),
  ).toBeVisible();
  await quizHistory.getByLabel("Search quizzes").fill("Python");
  await quizHistory.getByRole("link", { name: /python.*completed/ }).click();
  await expect(page).toHaveURL(quizUrl);
  await page.reload();
  await expect(metrics.locator("dd")).toHaveText([
    "5 / 8",
    /^(?:\d+m )?\d+s$/,
    "62.5%",
    "50 / 100",
  ]);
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
  await chooseOption(
    page.getByLabel("Assistance used", { exact: true }),
    "notes",
  );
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
  await page.goto(`${connection.origin}/resources?view=discover`);
  await expect(
    page.getByRole("button", { name: "Find learning material", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByLabel("Public HTTPS resource URL")).toHaveCount(0);
  await page.goto(`${connection.origin}/agent`);
  await page
    .getByLabel("Message", { exact: true })
    .fill("Synthetic saved planning");
  await page.getByRole("button", { name: "Context", exact: true }).click();
  await page
    .locator(".agent-context-menu")
    .getByRole("button", { name: "Documents", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("checkbox", { name: /Resume Beta/ })
    .check();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Use selected context" })
    .click();
  // UI persistence does not require calling a real configured provider.
  await page.route("**/api/action", async (route) => {
    if (route.request().postDataJSON().op === "conversation.send")
      await route.fulfill({ json: { ok: true } });
    else await route.continue();
  });
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  await page.waitForURL(/\/agent\/[^/]+$/);
  await page.unroute("**/api/action");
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
  const beforeRemoval = await (
    await page.request.get(`${connection.origin}/api/state`)
  ).json();
  const beta = beforeRemoval.profileSources.find(
    (s: { name: string }) => s.name === "Resume Beta.txt",
  );
  const quiz = beforeRemoval.adaptiveSessions.find((s: { id: string }) =>
    quizUrl.endsWith(s.id),
  );
  const quizUsedBeta = quiz.context.documents?.some(
    (d: { sourceId: string }) => d.sourceId === beta.id,
  );
  await page.goto(`${connection.origin}/profile`);
  await expect(page).toHaveURL(`${connection.origin}/resources`);
  await page
    .getByRole("link", { name: "Open Resume Beta.txt", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "Remove document and dependent private context",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", { name: "Documents", exact: true }),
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
    page.getByText(quizUsedBeta ? "Quiz unavailable" : "Quiz results", {
      exact: true,
    }),
  ).toBeVisible();
  await capture(page, "test-results/adaptive-python-desktop.png");
});

test("Today task views share daily intent, priorities, completion, notes and retained history with minimal chrome", async ({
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
  // Explicitly defer earlier fixtures so only this goal's work appears today.
  const currentIds = initial.roadmaps.flatMap((r: { active_version: string }) =>
    JSON.parse(
      initial.roadmapVersions.find(
        (v: { id: string }) => v.id === r.active_version,
      )?.tasks || "[]",
    ).map((t: { id: string }) => t.id),
  );
  if (currentIds.length)
    await action({ op: "task.plan", taskIds: currentIds, date: "2099-01-01" });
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
    second = crypto.randomUUID(),
    future = crypto.randomUUID(),
    unscheduled = crypto.randomUUID();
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
    {
      id: future,
      title: "Future retry practice",
      skill: "retries",
      milestone: "Later",
      required: false,
      prerequisites: [],
      minutes: 15,
      moduleId: null,
      resourceId: null,
    },
    {
      id: unscheduled,
      title: "Unscheduled retry practice",
      skill: "retries",
      milestone: "Later",
      required: false,
      prerequisites: [],
      minutes: 15,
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
  await action({ op: "task.plan", taskIds: [future], date: "2099-01-01" });
  await page.goto(`${connection.origin}/today?view=board`);
  await expect(
    page.getByRole("heading", {
      name: "Unscheduled retry practice",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Future retry practice", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("tab", { name: "Kanban", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(
    page.getByRole("combobox", { name: "Task view", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.locator(".today-task-panel").getByRole("tablist"),
  ).toBeVisible();
  await expect(page.locator(".tracked-task")).toHaveCount(3);
  await expect(
    page.getByRole("combobox", { name: "Task status", exact: true }),
  ).toHaveCount(3);
  await expect(page.locator(".task-check")).toHaveCount(0);
  await expect(
    page.getByRole("combobox", { name: /^Priority for/ }),
  ).toHaveCount(0);
  await page.getByRole("tab", { name: "List", exact: true }).click();
  await expect(
    page.getByRole("combobox", { name: "Task status", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("combobox", { name: /^Priority for/ }),
  ).toHaveCount(0);
  await expect(
    page.locator(
      ".task-list-heading, .task-details-button, .task-status-control .status-mark",
    ),
  ).toHaveCount(0);
  const rowSpacing = await page
    .locator(".task-line")
    .first()
    .evaluate((el) => {
      const style = getComputedStyle(el);
      return [
        style.paddingTop,
        style.paddingRight,
        style.paddingBottom,
        style.paddingLeft,
      ];
    });
  expect(rowSpacing).toEqual(["16px", "16px", "16px", "16px"]);
  for (const removed of [
    "Schedule",
    "Add tasks",
    "Adjust schedule",
    "Add from roadmaps",
    "View all goal progress",
  ])
    await expect(
      page.getByRole("button", { name: removed, exact: true }),
    ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Active goals", exact: false }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("textbox", { name: "Search tasks", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.locator(
      ".today-task-header, .today-task-footer, .today-attention, .today-progress-basis, .today-schedule, .today-view-bar",
    ),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Choose tasks", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator(".tracked-task")).toHaveCount(3);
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
    .locator(".tracked-task")
    .filter({ hasText: "Explain duplicate delivery" })
    .click({ position: { x: 200, y: 12 } });
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByRole("dialog").getByLabel("Eisenhower priority", { exact: true }),
  ).toHaveCount(0);
  await page
    .getByLabel("Blocker / completion note", { exact: true })
    .fill("Need an example of a repeated side effect.");
  await chooseOption(
    page.getByRole("dialog").getByLabel("Status", { exact: true }),
    "blocked",
  );
  await page.getByRole("button", { name: "Save task", exact: true }).click();
  await page.reload();
  await expect(
    page.getByText("Need an example of a repeated side effect.", {
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Eisenhower", exact: true }).click();
  await expect(
    page
      .getByRole("region", { name: "Unprioritized tasks", exact: true })
      .locator(".tracked-task"),
  ).toHaveCount(3);
  await chooseOption(
    page.getByRole("combobox", {
      name: "Priority for Read retry semantics",
      exact: true,
    }),
    "do",
  );
  await chooseOption(
    page.getByRole("combobox", {
      name: "Priority for Explain duplicate delivery",
      exact: true,
    }),
    "schedule",
  );
  await expect(
    page
      .getByRole("region", { name: "Do first quadrant", exact: true })
      .getByRole("button", {
        name: "Reopen Read retry semantics",
        exact: true,
      }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Schedule quadrant", exact: true })
      .locator(".tracked-task"),
  ).toHaveCount(1);
  await chooseOption(
    page.getByRole("combobox", {
      name: "Priority for Explain duplicate delivery",
      exact: true,
    }),
    "delegate",
  );
  await expect(
    page
      .getByRole("region", { name: "Delegate quadrant", exact: true })
      .locator(".tracked-task"),
  ).toHaveCount(1);
  await chooseOption(
    page.getByRole("combobox", {
      name: "Priority for Explain duplicate delivery",
      exact: true,
    }),
    "eliminate",
  );
  await page.reload();
  await expect(
    page
      .getByRole("region", { name: "Eliminate quadrant", exact: true })
      .getByText("Need an example of a repeated side effect.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("combobox", { name: "Task status", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("tab", { name: "List", exact: true }).click();
  await page
    .getByRole("button", { name: "Explain duplicate delivery", exact: true })
    .click();
  await expect(
    page.getByLabel("Eisenhower priority", { exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Save task", exact: true }).click();
  await page.getByRole("tab", { name: "Eisenhower", exact: true }).click();
  await expect(
    page
      .getByRole("region", { name: "Eliminate quadrant", exact: true })
      .locator(".tracked-task"),
  ).toHaveCount(1);
  const mainBox = await page.locator(".today-task-panel").boundingBox(),
    railBox = await page.locator(".today-goals-panel").boundingBox();
  expect(mainBox!.x + mainBox!.width).toBeLessThan(railBox!.x);
  await expect(
    page.getByRole("progressbar", {
      name: "Synthetic tracking review work completion",
      exact: true,
    }),
  ).toHaveAttribute("aria-valuenow", "1");
  const goalCard = page
    .locator(".today-goal")
    .filter({ hasText: "Synthetic tracking review" });
  await expect(
    page
      .locator(".today-rail")
      .getByRole("heading", { name: "Goals", exact: true }),
  ).toBeVisible();
  await expect(
    goalCard.locator(
      ".today-goal-outcome, .today-milestone, .today-roadmap-progress, .today-goal-label",
    ),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "View all goals", exact: true }),
  ).toHaveCount(1);
  await goalCard
    .getByRole("link", {
      name: "Open goal Synthetic tracking review",
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(`${connection.origin}/roadmaps/${roadmap.id}`);
  await page.goto(`${connection.origin}/today?view=eisenhower`);
  await capture(page, "test-results/today-matrix-desktop.png");
  // Pausing hides daily work and active-goal presentation, but preserves the plan and progress.
  await action({
    op: "roadmap.status",
    roadmapId: roadmap.id,
    revision: 1,
    status: "paused",
  });
  await page.reload();
  await expect(page.locator(".tracked-task")).toHaveCount(0);
  await expect(
    page
      .locator(".today-goal")
      .filter({ hasText: "Synthetic tracking review" }),
  ).toHaveCount(0);
  await action({
    op: "roadmap.status",
    roadmapId: roadmap.id,
    revision: 2,
    status: "active",
  });
  await page.reload();
  await expect(page.locator(".tracked-task")).toHaveCount(3);
  // Full progress retains saved deep links after its marked header control was removed.
  await page.goto(`${connection.origin}/today?view=progress`);
  const progress = page.getByRole("progressbar", {
    name: "Synthetic tracking review work completion",
    exact: true,
  });
  await expect(progress).toHaveAttribute("aria-valuenow", "1");
  await expect(progress).toHaveAttribute("aria-valuemax", "2");
  await page.getByRole("button", { name: "Activity", exact: true }).click();
  const noteHistory = page
    .locator(".timeline-entry")
    .filter({ hasText: "Need an example of a repeated side effect." });
  await expect(noteHistory).toHaveCount(2);
  await expect(noteHistory.first()).toBeVisible();
  const revision = await action({
    op: "roadmap.propose",
    roadmapId: roadmap.id,
    revision: 3,
    tasks: [{ ...tasks[1], prerequisites: [] }],
    rationale: "Retain history while retiring a completed task.",
  });
  await action({
    op: "roadmap.adopt",
    roadmapId: roadmap.id,
    revision: 3,
    versionId: revision.id,
  });
  await page.reload();
  await expect(
    page.locator(".timeline-entry").filter({ hasText: "Read retry semantics" }),
  ).toBeVisible();
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const view of ["list", "kanban", "eisenhower"]) {
      await page.goto(`${connection.origin}/today?view=${view}`);
      await expect(
        page.getByRole("heading", { name: "Today", exact: true }),
      ).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await capture(page, `test-results/tracking-${view}-${width}.png`);
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page
    .getByRole("button", { name: "Explain duplicate delivery", exact: true })
    .focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(
    await page
      .getByRole("dialog")
      .evaluate((el) => getComputedStyle(el).transitionDuration),
  ).toBe("0s");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("agent composer keeps selected context and recovers a failed first send without duplicating the conversation", async ({
  page,
}) => {
  await page.goto(`${connection.origin}/connect?key=${connection.key}`);
  const state = await (
    await page.request.get(`${connection.origin}/api/state`)
  ).json();
  if (!state.preferences)
    await page.request.post(`${connection.origin}/api/action`, {
      headers: { origin: connection.origin },
      data: { op: "setup", name: "Synthetic agent UI", defaultAgent: "none" },
    });
  await page.goto(`${connection.origin}/agent`);
  await expect(
    page.getByRole("button", { name: "Send message", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Plan my learning", exact: false })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Plan my learning" }),
  ).toBeVisible();
  await expect(page.getByLabel("Message", { exact: true })).toHaveValue("");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Cancel", exact: true })
    .click();
  await page
    .getByLabel("Message", { exact: true })
    .fill("Synthetic composer recovery");
  await chooseOption(page.getByLabel("Installed agent"), "antigravity");
  await page.getByRole("button", { name: "Context", exact: true }).click();
  const contextMenu = page.locator("#agent-context");
  await expect(
    contextMenu.getByRole("button", { name: "Projects" }),
  ).toBeVisible();
  await expect(contextMenu.locator("input")).toHaveCount(0);
  await page.getByRole("button", { name: "Context", exact: true }).click();
  await capture(page, "test-results/agent-composer-desktop.png");
  for (const width of [768, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await expectNoHorizontalOverflow(page);
    await expect(
      page.getByRole("button", { name: "Send message", exact: true }),
    ).toBeVisible();
    if (width === 390)
      await capture(page, "test-results/agent-composer-mobile.png");
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  const sends: {
    conversationId: string;
    key: string;
    message: string;
    executeRequested: boolean;
  }[] = [];
  let creates = 0;
  await page.route("**/api/action", async (route) => {
    const operation = route.request().postDataJSON();
    if (operation.op === "conversation.create") {
      creates++;
      await route.continue();
    } else if (operation.op === "conversation.send") {
      sends.push(operation);
      await route.fulfill(
        sends.length === 1
          ? {
              status: 503,
              json: {
                error: "Synthetic provider unavailable. Retry your message.",
              },
            }
          : { json: { ok: true } },
      );
    } else await route.continue();
  });
  await page.getByLabel("Message", { exact: true }).press("Shift+Enter");
  await expect(page.getByLabel("Message", { exact: true })).toHaveValue(
    "Synthetic composer recovery\n",
  );
  await page.getByLabel("Message", { exact: true }).press("Enter");
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "Synthetic provider unavailable",
  );
  await expect(page.getByLabel("Message", { exact: true })).toHaveValue(
    "Synthetic composer recovery\n",
  );
  await expect(
    page.getByRole("combobox", { name: "Installed agent" }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  await page.waitForURL(/\/agent\/[^/]+$/);
  expect(creates).toBe(1);
  expect(sends).toHaveLength(2);
  expect(sends[0]).toEqual(sends[1]);
  expect(sends[1].executeRequested).toBe(true);
  const conversation = (
    await (await page.request.get(`${connection.origin}/api/state`)).json()
  ).conversations.find(
    (item: { id: string }) => item.id === sends[1].conversationId,
  );
  expect(conversation.provider).toBe("antigravity");
  expect(conversation.title).toBe("Synthetic composer recovery");
  expect(conversation.profile).toBe("");
  expect(JSON.parse(conversation.context)).toEqual({
    moduleIds: [],
    sourceIds: [],
    jobIds: [],
    documentIds: [],
    goalIds: [],
    roadmapIds: [],
  });
  await page.unroute("**/api/action");
  await expect(
    page.getByRole("heading", {
      name: "Synthetic composer recovery",
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator(".agent-location-title")).toHaveText(
    "Synthetic composer recovery",
  );
  await page.locator(".agent-home").click();
  await expect(page).toHaveURL(`${connection.origin}/agent`);
  await expect(page.getByLabel("Message", { exact: true })).toHaveValue("");
  await page
    .getByRole("region", { name: "Recent chats" })
    .getByRole("link", { name: /Synthetic composer recovery/ })
    .click();
  await expect(page).toHaveURL(`${connection.origin}/agent/${conversation.id}`);
  await page.getByRole("button", { name: "History", exact: true }).click();
  await page
    .getByLabel("Search conversations")
    .fill("No matching synthetic conversation");
  await expect(
    page.getByText("No conversations match your search."),
  ).toBeVisible();
  await page
    .getByLabel("Search conversations")
    .fill("Synthetic composer recovery");
  await page
    .getByRole("dialog")
    .getByRole("link", { name: /Synthetic composer recovery/ })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Context", exact: true }).click();
  await expect(contextMenu.getByText("Conversation context")).toBeVisible();
  await expect(contextMenu.locator("input")).toHaveCount(0);
  await page.getByRole("button", { name: "Context", exact: true }).click();

  // Exercise the redesigned thread without invoking a model or applying a real action.
  const turnId = crypto.randomUUID();
  let turnStatus = "running";
  let applied = false;
  let showPreview = false;
  const threadOperations: string[] = [];
  await page.route("**/api/conversation-progress?*", async (route) => {
    await route.fulfill({
      contentType: "text/event-stream",
      body: `data: ${JSON.stringify({
        stage: showPreview ? "replying" : "thinking",
        text: showPreview ? "A partial learning reply" : "",
        summary: showPreview ? "Considering the learning goal." : "",
      })}\n\n`,
    });
  });
  await page.route("**/api/state", async (route) => {
    const response = await route.fetch();
    const current = await response.json();
    current.conversationTurns.push({
      id: turnId,
      conversation_id: conversation.id,
      operation_key: crypto.randomUUID(),
      message: "Help me plan what to learn next.",
      status: turnStatus,
      response:
        turnStatus === "succeeded"
          ? "Let’s start with your goal, then work out the next useful step. You can review the proposed action below."
          : null,
      actions: JSON.stringify([
        {
          operation: JSON.stringify({
            op: "goal.save",
            title: "Synthetic learning goal",
            outcome: "Explain a project module",
            depth: "basic",
          }),
          reason: "Save the learning goal you requested.",
        },
      ]),
      error: null,
      created: new Date().toISOString(),
      updated: new Date().toISOString(),
    });
    if (applied)
      current.actionReceipts.push({
        turn_id: turnId,
        action_index: 0,
        result: "Synthetic goal saved",
      });
    await route.fulfill({ json: current });
  });
  await page.route("**/api/action", async (route) => {
    const operation = route.request().postDataJSON();
    if (operation.op === "conversation.models") {
      await route.fulfill({ json: { models: [], source: "unavailable" } });
      return;
    }
    threadOperations.push(operation.op);
    expect(operation.turnId).toBe(turnId);
    if (operation.op === "conversation.cancel") turnStatus = "cancelled";
    else if (operation.op === "conversation.retry") turnStatus = "succeeded";
    else if (operation.op === "conversation.apply") {
      expect(operation.index).toBe(0);
      applied = true;
    } else throw new Error(`Unexpected thread action: ${operation.op}`);
    await route.fulfill({ json: { ok: true } });
  });
  await page.reload();
  await expect(page.getByText("Thinking…", { exact: true })).toBeVisible();
  await expect(page.locator(".agent-response-text")).toHaveCount(0);
  showPreview = true;
  await page.reload();
  await expect(page.getByText("Writing reply…", { exact: true })).toBeVisible();
  await expect(page.locator(".agent-response-text")).toHaveText(
    "A partial learning reply",
  );
  await page.getByText("Reasoning summary", { exact: true }).click();
  await expect(page.getByText("Considering the learning goal.")).toBeVisible();
  await expect(
    page.getByText("Inspect proposed action", { exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Send to Antigravity", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Cancel agent turn", exact: true })
    .click();
  await expect(page.locator(".agent-response-text")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Retry with current context", exact: true })
    .click();
  await expect(
    page.getByText(
      "Let’s start with your goal, then work out the next useful step.",
      { exact: false },
    ),
  ).toBeVisible();
  await page.getByText("Inspect proposed action", { exact: true }).click();
  await expect(page.locator(".agent-action pre")).toContainText(
    "Synthetic learning goal",
  );
  await page
    .getByRole("button", { name: "Apply this reviewed action", exact: true })
    .click();
  await expect(
    page.getByText("Actual action result: Synthetic goal saved", {
      exact: true,
    }),
  ).toBeVisible();
  expect(threadOperations).toEqual([
    "conversation.cancel",
    "conversation.retry",
    "conversation.apply",
  ]);
  await capture(page, "test-results/agent-conversation-desktop.png");
  const row = page.locator(".agent-composer-row");
  expect((await row.boundingBox())!.height).toBeLessThan(50);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoHorizontalOverflow(page);
  expect((await row.boundingBox())!.height).toBeLessThan(50);
  await capture(page, "test-results/agent-conversation-mobile.png");
});

test("agent shows recent chats, manages deletion in history, and handles empty history", async ({
  page,
}) => {
  await page.goto(`${connection.origin}/connect?key=${connection.key}`);
  const state = await (
    await page.request.get(`${connection.origin}/api/state`)
  ).json();
  if (!state.preferences)
    await page.request.post(`${connection.origin}/api/action`, {
      headers: { origin: connection.origin },
      data: {
        op: "setup",
        name: "Synthetic recent chats",
        defaultAgent: "none",
      },
    });
  const titles = [
    "A recent chat ".repeat(12).trim(),
    "Plan my learning",
    "Explain retries",
    "Older chat",
  ];
  let chats = titles.map((title, index) => ({
    id: crypto.randomUUID(),
    title,
    provider: "codex",
    profile: "",
    model: "",
    context: JSON.stringify({ moduleIds: [], sourceIds: [], jobIds: [] }),
    created: `2026-11-${String(11 - index).padStart(2, "0")}T12:00:00.000Z`,
  }));
  const removed: string[] = [];
  await page.route("**/api/state", async (route) => {
    const current = await (await route.fetch()).json();
    await route.fulfill({
      json: { ...current, conversations: chats, conversationTurns: [] },
    });
  });
  await page.route("**/api/action", async (route) => {
    const action = route.request().postDataJSON();
    if (action.op === "conversation.models")
      await route.fulfill({ json: { models: [], source: "unavailable" } });
    else if (action.op === "conversation.remove") {
      removed.push(action.conversationId);
      chats = chats.filter((chat) => chat.id !== action.conversationId);
      await route.fulfill({ json: { ok: true } });
    } else await route.continue();
  });
  await page.goto(`${connection.origin}/agent`);
  const recent = page.getByRole("region", { name: "Recent chats" });
  await expect(recent.getByRole("link")).toHaveCount(3);
  await expect(recent.getByRole("link").locator("span")).toHaveText(
    titles.slice(0, 3),
  );
  await expect(page.getByRole("link", { name: "Agent settings" })).toHaveCount(
    0,
  );
  await expect(page.getByText("Loading models…", { exact: true })).toHaveCount(
    0,
  );
  for (const width of [1340, 768, 390]) {
    await page.setViewportSize({ width, height: 890 });
    await expectNoHorizontalOverflow(page);
    await capture(page, `test-results/agent-recent-${width}.png`);
  }
  await recent.getByRole("button", { name: "View all" }).click();
  const history = page.getByRole("dialog", { name: "Conversation history" });
  await expect(history.getByRole("link")).toHaveCount(4);
  await page.keyboard.press("Escape");
  await recent.getByRole("link").first().click();
  await expect(page.locator(".agent-location-title")).toHaveText(titles[0]);
  await expectNoHorizontalOverflow(page);
  await expect(page.getByText("Conversation options")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Delete/ })).toHaveCount(0);
  await page.getByRole("button", { name: "History", exact: true }).click();
  const other = history.getByRole("button", { name: "Delete Older chat" });
  const currentId = chats[0].id;
  const otherId = chats[3].id;
  page.once("dialog", (dialog) => dialog.dismiss());
  await other.click();
  await expect(other).toBeVisible();
  expect(removed).toEqual([]);
  page.once("dialog", (dialog) => dialog.accept());
  await other.click();
  await expect(other).toHaveCount(0);
  await expect(page).toHaveURL(`${connection.origin}/agent/${currentId}`);
  page.once("dialog", (dialog) => dialog.accept());
  await history.getByRole("button", { name: `Delete ${titles[0]}` }).click();
  await expect(page).toHaveURL(`${connection.origin}/agent`);
  await expect(history).toHaveCount(0);
  expect(removed).toEqual([otherId, currentId]);
  await expect(page.getByLabel("Message", { exact: true })).toHaveValue("");
  chats = [];
  await page.reload();
  await expect(recent.getByRole("link")).toHaveCount(0);
  await expect(recent).toContainText(
    "Your chats will appear here after your first message.",
  );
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
    "Goals",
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
  const viewControl = page.locator(".today-task-panel").getByRole("tablist");
  const tabBar = await viewControl.elementHandle();
  const tabBox = await viewControl.boundingBox();
  let routeRequests = 0;
  page.on("request", (request) => {
    if (
      request.headers().rsc === "1" ||
      new URL(request.url()).searchParams.has("_rsc")
    )
      routeRequests++;
  });
  for (const view of ["Kanban", "List", "Eisenhower", "List"]) {
    await page.getByRole("tab", { name: view, exact: true }).click();
    await expect(
      page.getByRole("tab", { name: view, exact: true }),
    ).toHaveAttribute("aria-selected", "true");
    expect(await tabBar!.evaluate((node) => node.isConnected)).toBe(true);
    const box = await viewControl.boundingBox();
    expect(box!.x).toBe(tabBox!.x);
    expect(box!.y).toBe(tabBox!.y);
    expect(box!.width).toBe(tabBox!.width);
  }
  await page.getByRole("tab", { name: "List", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("tab", { name: "Kanban", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(
    page.getByRole("tab", { name: "Kanban", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("tab", { name: "Eisenhower", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(
    page.getByRole("tab", { name: "Eisenhower", exact: true }),
  ).toBeFocused();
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

test("agent starters send selected context and context drop-up opens focused overlays", async ({
  page,
}) => {
  await page.goto(`${connection.origin}/connect?key=${connection.key}`);
  const base = await (
    await page.request.get(`${connection.origin}/api/state`)
  ).json();
  if (!base.preferences)
    await page.request.post(`${connection.origin}/api/action`, {
      headers: { origin: connection.origin },
      data: { op: "setup", name: "Synthetic pickers", defaultAgent: "none" },
    });
  const ids = {
    project: crypto.randomUUID(),
    module: crypto.randomUUID(),
    source: crypto.randomUUID(),
    document: crypto.randomUUID(),
    goal: crypto.randomUUID(),
    roadmap: crypto.randomUUID(),
    job: crypto.randomUUID(),
  };
  let conversation: Record<string, unknown> | null = null;
  const creates: Record<string, unknown>[] = [],
    sends: Record<string, unknown>[] = [];
  await page.route("**/api/state", async (route) => {
    const response = await route.fetch();
    const state = await response.json();
    state.projects = [{ id: ids.project, name: "Picker project" }];
    state.modules = [
      {
        id: ids.module,
        project_id: ids.project,
        name: "Picker module",
        fresh: true,
        archived: 0,
        paths: '["worker.ts"]',
      },
    ];
    state.profileSources = [
      {
        id: ids.source,
        name: "Picker resume",
        kind: "resume",
        included: 1,
        version: 1,
      },
    ];
    state.learningResources = [
      {
        id: ids.document,
        title: "Picker document",
        chunks: [
          {
            id: "section",
            heading: "Retries",
            locator: "https://example.com#retries",
          },
        ],
      },
    ];
    state.goals = [
      { id: ids.goal, title: "Picker goal", outcome: "Understand retries" },
    ];
    state.roadmaps = [
      {
        id: ids.roadmap,
        title: "Picker roadmap",
        goal_id: ids.goal,
        status: "active",
      },
    ];
    state.jobs = [{ id: ids.job, title: "Picker job" }];
    state.conversations = conversation ? [conversation] : [];
    state.conversationTurns = [];
    await route.fulfill({ json: state });
  });
  await page.route("**/api/action", async (route) => {
    const op = route.request().postDataJSON();
    if (op.op === "conversation.create") {
      creates.push(op);
      conversation = {
        id: crypto.randomUUID(),
        title: op.title,
        provider: op.provider,
        profile: op.profile,
        model: op.model || "",
        context: JSON.stringify({
          moduleIds: op.moduleIds,
          sourceIds: op.sourceIds,
          jobIds: op.jobIds,
          documentIds: op.documentIds,
          goalIds: op.goalIds,
          roadmapIds: op.roadmapIds,
        }),
        created: new Date().toISOString(),
      };
      await route.fulfill({ json: { id: conversation.id } });
    } else if (op.op === "conversation.send") {
      sends.push(op);
      await route.fulfill({ json: { id: crypto.randomUUID() } });
    } else if (op.op === "conversation.models")
      await route.fulfill({ json: { models: [], source: "unavailable" } });
    else await route.continue();
  });
  await page.goto(`${connection.origin}/agent`);
  const provider = page.getByRole("combobox", { name: "Installed agent" });
  await provider.focus();
  await provider.press("Enter");
  await expect(
    page.getByRole("listbox", { name: "Installed agent" }),
  ).toBeVisible();
  await provider.press("End");
  await provider.press("Enter");
  await expect(provider).toContainText("Antigravity");
  await provider.press("Enter");
  await provider.press("Escape");
  await expect(provider).toBeFocused();
  await expect(provider).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("button", { name: "Context", exact: true }).click();
  const dropup = page.locator(".agent-context-menu");
  await expect(dropup).toBeVisible();
  const buttonBounds = await page
    .getByRole("button", { name: "Context", exact: true })
    .boundingBox();
  const menuBounds = await dropup.boundingBox();
  expect(menuBounds!.y).toBeLessThan(buttonBounds!.y);
  await capture(page, "test-results/agent-context-dropup.png");
  await dropup.getByRole("button", { name: "Documents", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("checkbox", { name: /Picker resume/ }).check();
  await dialog.getByRole("checkbox", { name: /Picker document/ }).check();
  expect(
    await dialog
      .getByRole("checkbox", { name: /Picker document/ })
      .evaluate((el) => getComputedStyle(el).appearance),
  ).toBe("none");
  await dialog.getByRole("button", { name: "Use selected context" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Context · 2", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Context · 2", exact: true }).click();
  await dropup.getByRole("button", { name: "Documents", exact: true }).click();
  await expect(
    dialog.getByRole("checkbox", { name: /Picker document/ }),
  ).toBeChecked();
  await dialog.getByRole("checkbox", { name: /Picker document/ }).uncheck();
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: /Understand a project/ }).click();
  await dialog.getByRole("checkbox", { name: /Picker module/ }).check();
  await capture(page, "test-results/agent-starter-project.png");
  await dialog.getByRole("button", { name: "Start conversation" }).click();
  await page.waitForURL(/\/agent\/[^/]+$/);
  expect(creates[0]).toMatchObject({
    provider: "antigravity",
    moduleIds: [ids.module],
    sourceIds: [ids.source],
    documentIds: [ids.document],
  });
  expect(sends).toHaveLength(1);
  expect(sends[0].message).toContain("Picker module");
  for (const item of [
    {
      card: "Plan my learning",
      category: "Roadmaps",
      checkbox: "Picker roadmap",
      key: "roadmapIds",
      id: ids.roadmap,
    },
    {
      card: "Prepare for an interview",
      category: "Jobs",
      checkbox: "Picker job",
      key: "jobIds",
      id: ids.job,
    },
  ]) {
    conversation = null;
    await page.goto(`${connection.origin}/agent`);
    await page.getByRole("button", { name: new RegExp(item.card) }).click();
    await dialog
      .getByRole("button", { name: item.category, exact: true })
      .click();
    await dialog
      .getByRole("checkbox", { name: new RegExp(item.checkbox) })
      .check();
    await page.setViewportSize({ width: 390, height: 844 });
    await expectNoHorizontalOverflow(page);
    await expect(
      dialog.getByRole("button", { name: "Start conversation" }),
    ).toBeInViewport();
    await capture(page, `test-results/agent-starter-${item.key}-mobile.png`);
    await dialog.getByRole("button", { name: "Start conversation" }).click();
    await page.waitForURL(/\/agent\/[^/]+$/);
    expect(creates.at(-1)?.[item.key]).toEqual([item.id]);
    await page.setViewportSize({ width: 1280, height: 900 });
  }
  expect(sends).toHaveLength(3);
  await page.goto(`${connection.origin}/resources`);
  await expect(
    page.getByRole("heading", { name: "Documents", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /Picker resume/ })).toBeVisible();
  await expect(page.getByText("Picker document", { exact: true })).toHaveCount(
    0,
  );
  await expect(page.locator("select:visible")).toHaveCount(0);
});

test("conversation composer switches agents and models without relabelling earlier replies", async ({
  page,
}) => {
  await page.goto(`${connection.origin}/connect?key=${connection.key}`);
  const initial = await (
    await page.request.get(`${connection.origin}/api/state`)
  ).json();
  if (!initial.preferences)
    await page.request.post(`${connection.origin}/api/action`, {
      headers: { origin: connection.origin },
      data: { op: "setup", name: "Synthetic switching", defaultAgent: "none" },
    });
  const created = await page.request.post(`${connection.origin}/api/action`, {
    headers: { origin: connection.origin },
    data: {
      op: "conversation.create",
      title: "Synthetic agent switching",
      provider: "codex",
      profile: "",
      model: "synthetic-code",
      moduleIds: [],
      sourceIds: [],
      jobIds: [],
    },
  });
  expect(created.ok()).toBe(true);
  const { id } = await created.json();
  let current = { provider: "codex", profile: "", model: "synthetic-code" };
  const turns: Record<string, unknown>[] = [
    {
      id: crypto.randomUUID(),
      conversation_id: id,
      message: "hi",
      status: "succeeded",
      response: "Original Codex explanation",
      actions: "[]",
      provider: "codex",
      profile: "",
      model: "synthetic-code",
    },
  ];
  const sends: Record<string, unknown>[] = [];
  await page.route("**/api/state", async (route) => {
    const response = await route.fetch();
    const state = await response.json();
    state.conversations = state.conversations.map((c: { id: string }) =>
      c.id === id ? { ...c, ...current } : c,
    );
    state.conversationTurns.push(...turns);
    await route.fulfill({ json: state });
  });
  await page.route("**/api/action", async (route) => {
    const data = route.request().postDataJSON();
    if (data.op === "conversation.models") {
      if (data.provider === "codex")
        await new Promise((resolve) => setTimeout(resolve, 250));
      await route.fulfill({
        json:
          data.provider === "claude"
            ? {
                source: "aliases",
                models: [
                  { id: "sonnet", label: "Sonnet" },
                  { id: "opus", label: "Opus" },
                ],
              }
            : data.provider === "antigravity"
              ? { source: "unavailable", models: [] }
              : {
                  source: "installed",
                  models: [{ id: "synthetic-code", label: "Synthetic Code" }],
                },
      });
    } else if (data.op === "conversation.send") {
      sends.push(data);
      if (data.revisesTurnId) {
        const original = turns.find((turn) => turn.id === data.revisesTurnId)!;
        const turn = {
          ...original,
          id: crypto.randomUUID(),
          original_turn_id: original.id,
          message: data.message,
          response:
            '### Retry strategy\n\n- Use **backoff**.\n- Track `attempts`.\n\n```ts\nconst attempts = 3;\n```\n\n[Details](https://example.com/docs) [Unsafe](javascript:alert%281%29)\n\n![Remote](https://example.com/preview.png)\n\n<iframe src="https://example.com"></iframe>',
        };
        turns.push(turn);
        await route.fulfill({ json: { id: turn.id } });
        return;
      }
      current = {
        provider: data.provider,
        profile: data.profile,
        model: data.model,
      };
      const turn = {
        id: crypto.randomUUID(),
        conversation_id: id,
        message: data.message,
        status: sends.length === 1 ? "running" : "succeeded",
        response: sends.length === 1 ? null : "Synthetic custom-model response",
        actions: "[]",
        ...current,
      };
      turns.push(turn);
      await route.fulfill({ json: { id: turn.id } });
    } else await route.continue();
  });
  const choose = async (label: string, option: string) => {
    await page.getByRole("combobox", { name: label, exact: true }).click();
    await page
      .getByRole("listbox", { name: label, exact: true })
      .getByRole("option", { name: option, exact: true })
      .click();
  };
  await page.goto(`${connection.origin}/agent/${id}`);
  await expect(
    page.getByText("Original Codex explanation", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByPlaceholder("Ask Kynetic", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("succeeded", { exact: true })).toHaveCount(0);
  const firstTurn = page.locator(".agent-turn").first();
  const bubble = await firstTurn.locator(".agent-user-message").boundingBox();
  expect(bubble!.width).toBeLessThan(65);
  expect(bubble!.height).toBeLessThan(50);
  await choose("Installed agent", "Claude Code");
  await choose("Model", "Sonnet");
  await expect(
    page.getByRole("combobox", { name: "Model", exact: true }),
  ).toContainText("Sonnet");
  await page
    .getByLabel("Message", { exact: true })
    .fill("Follow up with another agent");
  await page
    .getByRole("button", { name: "Send to Claude Code", exact: true })
    .click();
  await expect(page.locator(".agent-turn")).toHaveCount(2);
  await expect(
    page.getByRole("combobox", { name: "Installed agent" }),
  ).toBeDisabled();
  await expect(
    page.getByRole("combobox", { name: "Model", exact: true }),
  ).toBeDisabled();
  expect(sends[0]).toMatchObject({
    provider: "claude",
    model: "sonnet",
    profile: "",
    conversationId: id,
  });
  await expect(
    page.locator(".agent-turn").first().locator(".agent-response-heading"),
  ).toContainText("Codex");
  await expect(
    page.locator(".agent-turn").first().locator(".agent-turn-model"),
  ).toHaveText("synthetic-code");
  turns[1].status = "succeeded";
  turns[1].response = "Synthetic Sonnet follow-up";
  await page.reload();
  await expect(
    page.getByRole("combobox", { name: "Installed agent" }),
  ).toContainText("Claude Code");
  await expect(
    page.getByRole("combobox", { name: "Model", exact: true }),
  ).toContainText(/Sonnet|sonnet/);
  await expect(page.getByText("Synthetic Sonnet follow-up")).toBeVisible();
  await choose("Model", "Custom model…");
  await page
    .getByLabel("Custom model ID", { exact: true })
    .fill("vendor/custom-model");
  await choose("Installed agent", "Antigravity");
  await expect(
    page.getByRole("combobox", { name: "Model", exact: true }),
  ).toContainText("Agent default");
  await expect(
    page.getByText("Model list unavailable.", { exact: false }),
  ).toBeVisible();
  await choose("Installed agent", "Claude Code");
  await expect(page.getByLabel("Custom model ID", { exact: true })).toHaveValue(
    "vendor/custom-model",
  );
  await page
    .getByLabel("Message", { exact: true })
    .fill("Continue with my custom model");
  await page
    .getByRole("button", { name: "Send to Claude Code", exact: true })
    .click();
  await expect(page.locator(".agent-turn")).toHaveCount(3);
  expect(sends[1]).toMatchObject({
    provider: "claude",
    model: "vendor/custom-model",
    conversationId: id,
  });
  await expect(
    page.locator(".agent-turn").nth(1).locator(".agent-turn-model"),
  ).toHaveText("sonnet");
  await expect(
    page.locator(".agent-turn").last().locator(".agent-turn-model"),
  ).toHaveText("vendor/custom-model");
  await capture(page, "test-results/agent-models-desktop.png");
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoHorizontalOverflow(page);
  await choose("Model", "Agent default");
  await page.getByRole("combobox", { name: "Installed agent" }).click();
  await expect(
    page.getByRole("listbox", { name: "Installed agent" }),
  ).toBeVisible();
  await capture(page, "test-results/agent-models-mobile.png");
  await page.keyboard.press("Escape");
  const editButton = firstTurn.getByRole("button", { name: "Edit message" });
  await editButton.click();
  const editor = firstTurn.getByRole("textbox", { name: "Edit message" });
  await expect(editor).toBeFocused();
  await expect(editor).toHaveValue("hi");
  await expect(
    firstTurn.getByRole("button", { name: "Save and resend" }),
  ).toBeDisabled();
  await editor.fill("Unsaved draft");
  await editor.press("Escape");
  await expect(editButton).toBeFocused();
  await editButton.click();
  await expect(editor).toHaveValue("hi");
  await editor.fill("How do I handle retries with backoff?");
  await capture(page, "test-results/agent-edit-mobile.png");
  await firstTurn.getByRole("button", { name: "Save and resend" }).click();
  const revision = page.locator(".agent-turn").last();
  await expect(
    revision.getByRole("heading", { name: "Retry strategy" }),
  ).toBeVisible();
  await expect(page.getByText("Saved.", { exact: true })).toHaveCount(0);
  await expect(firstTurn.locator(".agent-user-message p")).toHaveText("hi");
  await expect(revision.locator(".agent-user-message")).toContainText("Edited");
  await expect(revision.locator(".agent-turn-model")).toHaveText(
    "synthetic-code",
  );
  await expect(revision.locator("li")).toHaveCount(2);
  await expect(revision.locator("pre code")).toContainText(
    "const attempts = 3;",
  );
  await expect(revision.getByRole("link", { name: "Details" })).toHaveAttribute(
    "href",
    "https://example.com/docs",
  );
  await expect(revision.getByRole("link", { name: "Unsafe" })).toHaveCount(0);
  await expect(revision.locator("img, iframe")).toHaveCount(0);
  expect(sends[2]).toMatchObject({
    conversationId: id,
    revisesTurnId: turns[0].id,
    message: "How do I handle retries with backoff?",
    executeRequested: false,
  });
  await expectNoHorizontalOverflow(page);
  await capture(page, "test-results/agent-edited-reply-mobile.png");
  await page.setViewportSize({ width: 1340, height: 890 });
  await capture(page, "test-results/agent-edited-reply-desktop.png");
});

test("Documents upload, automatic categories, filters, correction and clean empty states work", async ({
  page,
}) => {
  await page.goto(`${connection.origin}/connect?key=${connection.key}`);
  const base = await (
    await page.request.get(`${connection.origin}/api/state`)
  ).json();
  if (!base.preferences)
    await page.request.post(`${connection.origin}/api/action`, {
      headers: { origin: connection.origin },
      data: { op: "setup", name: "Synthetic documents", defaultAgent: "none" },
    });
  const savedMaterial = await page.request.post(
    `${connection.origin}/api/action`,
    {
      headers: { origin: connection.origin },
      data: {
        op: "resource.manual",
        url: "https://example.com/queues",
        locator: "https://example.com/queues#retries",
        title: "Agent-selected queue resource",
        excerpt: "A permitted synthetic passage about safe retries.",
        format: "documentation",
        language: "English",
        cost: "free",
        effort: "short",
      },
    },
  );
  expect(savedMaterial.ok()).toBeTruthy();
  await page.goto(`${connection.origin}/resources?view=discover`);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Find learning material", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", {
      name: "Open Agent-selected queue resource",
      exact: true,
    }),
  ).toHaveCount(0);
  const documentState = await (
    await page.request.get(`${connection.origin}/api/state`)
  ).json();
  expect(
    documentState.learningResources.some(
      (r: { title: string }) => r.title === "Agent-selected queue resource",
    ),
  ).toBe(true);
  await page.goto(`${connection.origin}/resources`);
  await expect(
    page.getByRole("link", { name: "Profile sources", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("tablist", { name: "Page sections" }),
  ).toHaveCount(0);
  await expect(page.locator(".documents-intro")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Add a document", exact: true })
    .first()
    .click();
  await capture(page, "test-results/document-upload-desktop.png");
  await page.getByLabel("Choose document").setInputFiles({
    name: "Synthetic specialist job description.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "Responsibilities: build reliable services. Requirements: Python and SQL.",
    ),
  });
  await page.getByRole("button", { name: "Add document", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const row = page
    .locator(".document-library-row")
    .filter({ hasText: "Synthetic specialist job description.txt" });
  await expect(row).toContainText("Job description");
  await chooseOption(
    page.getByRole("combobox", { name: "Document category", exact: true }),
    "resume",
  );
  await expect(row).toHaveCount(0);
  await chooseOption(
    page.getByRole("combobox", { name: "Document category", exact: true }),
    "job_description",
  );
  await expect(row).toBeVisible();
  await page
    .getByRole("link", {
      name: "Open Synthetic specialist job description.txt",
      exact: true,
    })
    .click();
  await chooseOption(
    page.getByRole("combobox", { name: "Document type", exact: true }),
    "other",
  );
  await page
    .getByRole("button", { name: "Save document settings", exact: true })
    .click();
  await page.reload();
  await expect(
    page.getByRole("combobox", { name: "Document type", exact: true }),
  ).toHaveText("Other");
  await page.getByRole("link", { name: "All documents", exact: true }).click();
  await page
    .getByLabel("Search documents")
    .fill("No synthetic file matches this search");
  await expect(
    page.getByRole("heading", { name: "No matching documents", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".documents-empty")).toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)",
  );
  await page
    .getByRole("button", { name: "Clear filters", exact: true })
    .click();
  for (const width of [1289, 390]) {
    await page.setViewportSize({ width, height: 1010 });
    await expectNoHorizontalOverflow(page);
    await capture(page, `test-results/documents-${width}.png`);
  }
  await page
    .getByRole("button", { name: "Add a document", exact: true })
    .first()
    .click();
  await page.getByLabel("Choose document").setInputFiles({
    name: "bad.exe",
    mimeType: "application/octet-stream",
    buffer: Buffer.from("invalid"),
  });
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "Choose a PDF",
  );
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Cancel", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Add a document", exact: true })
    .first()
    .click();
  const dropped = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.items.add(
      new File(
        ["Synthetic tutorial chapter about SQL"],
        "Dropped study notes.md",
        { type: "text/markdown" },
      ),
    );
    return transfer;
  });
  await page
    .locator(".document-dropzone")
    .dispatchEvent("drop", { dataTransfer: dropped });
  await expect(page.getByRole("dialog")).toContainText(
    "Dropped study notes.md",
  );
  await page.getByRole("button", { name: "Add document", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page
      .locator(".document-library-row")
      .filter({ hasText: "Dropped study notes.md" }),
  ).toContainText("Learning material");
});

test("Today empty state leads directly to goal creation with compact tabs", async ({
  page,
}) => {
  await page.goto(`${connection.origin}/connect?key=${connection.key}`);
  await page.request.post(`${connection.origin}/api/action`, {
    headers: { origin: connection.origin },
    data: { op: "setup", name: "Synthetic empty state", defaultAgent: "none" },
  });
  await page.route("**/api/state", async (route) => {
    const response = await route.fetch();
    const state = await response.json();
    await route.fulfill({
      response,
      json: {
        ...state,
        goals: [],
        roadmaps: [],
        roadmapVersions: [],
        tasks: [],
        taskPlanning: [],
        taskEvents: [],
      },
    });
  });
  await page.goto(`${connection.origin}/today`);
  await expect(
    page.getByRole("heading", { name: "Start with a goal", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Choose tasks", exact: true }),
  ).toHaveCount(0);
  for (const width of [1340, 768, 390]) {
    await page.setViewportSize({ width, height: 890 });
    await expectNoHorizontalOverflow(page);
    const list = page.getByRole("tab", { name: "List", exact: true });
    expect((await list.boundingBox())!.height).toBeLessThanOrEqual(36);
    expect(
      await page
        .locator(".today-task-tabs .tabs")
        .evaluate((el) => getComputedStyle(el).paddingBottom),
    ).toBe("0px");
    await capture(page, `test-results/today-goal-empty-${width}.png`);
  }
  await page.getByRole("link", { name: "Create a goal", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Add a goal", exact: true });
  await expect(dialog).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await dialog.getByRole("button", { name: /Close a skill gap/i }).click();
  await dialog.getByLabel("Add skill", { exact: true }).fill("queues");
  await dialog.getByRole("button", { name: "Add skill", exact: true }).click();
  await dialog.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(dialog.getByLabel("Goal title", { exact: true })).toHaveValue(
    /queues/i,
  );
  await dialog
    .getByLabel("Goal title", { exact: true })
    .fill("Learn dependable queues");
  await dialog
    .getByLabel("Concrete outcome")
    .fill("Explain retry safety and duplicate delivery.");
  await dialog
    .getByRole("button", { name: "+ Identify edge cases", exact: true })
    .click();
  await expect(dialog.getByLabel("Concrete outcome")).toHaveValue(
    /failure modes/i,
  );
  await dialog.getByRole("button", { name: "Continue", exact: true }).click();
  await dialog.getByRole("button", { name: "60 min", exact: true }).click();
  await dialog.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    dialog.getByLabel("Starter task 1 title", { exact: true }),
  ).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await page.setViewportSize({ width: 1280, height: 890 });
  await expectNoHorizontalOverflow(page);
  await page.unroute("**/api/state");
  await dialog
    .getByRole("button", { name: "Create goal & starter proposal", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Learn dependable queues", exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("New roadmap title")).toHaveCount(0);
  await expect(page.getByText("Revision 1: proposed")).toBeVisible();
  await page
    .getByRole("button", { name: "Adopt revision 1", exact: true })
    .click();
  await expect(
    page.getByText("0 / 3 required tasks complete", { exact: false }),
  ).toBeVisible();
});

test("unfamiliar module topics require review and stay ungraded without invented resources", async ({
  page,
}) => {
  const topicRoot = join(directory, "topic-project");
  mkdirSync(topicRoot);
  writeFileSync(
    join(topicRoot, "cache.ts"),
    "export const cache = new Map();\n",
  );
  await page.goto(`${connection.origin}/connect?key=${connection.key}`);
  async function action(data: Record<string, unknown>) {
    const response = await page.request.post(
      `${connection.origin}/api/action`,
      {
        headers: { origin: connection.origin },
        data,
      },
    );
    expect(response.ok()).toBe(true);
    return response.json();
  }
  await action({
    op: "setup",
    name: "Synthetic topic review",
    defaultAgent: "none",
  });
  const project = await action({
    op: "project.add",
    name: "Cache fixture",
    root: topicRoot,
    purpose: "Review stale reads",
  });
  const module = await action({
    op: "module.add",
    projectId: project.id,
    name: "Cache layer",
    purpose: "Invalidate stale cache entries",
    paths: ["cache.ts"],
  });
  await page.goto(
    `${connection.origin}/projects/${project.id}/modules/${module.id}`,
  );
  await page
    .getByRole("button", { name: "Choose topics", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Add a topic", { exact: true }).click();
  await dialog
    .getByLabel("Topic name", { exact: true })
    .fill("Cache invalidation");
  await dialog
    .getByLabel("Description and module relevance")
    .fill("Keep cached values consistent with writes in this module.");
  await dialog
    .getByLabel("What should you be able to explain?")
    .fill(
      "Explain when a stale read can happen and how this module invalidates it.",
    );
  await dialog
    .getByLabel("Other names (comma-separated, optional)")
    .fill("cache freshness");
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 950 });
    await expectNoHorizontalOverflow(page);
    await capture(page, `test-results/custom-topic-form-${width}.png`);
  }
  await dialog
    .getByRole("button", { name: "Propose selected topics for review" })
    .click();
  await expect(dialog).toHaveCount(0);
  const proposal = page
    .locator(".proposal")
    .filter({ hasText: "Cache invalidation" });
  await expect(proposal).toContainText("Ungraded explanation practice");
  await expect(proposal).toContainText("Explain when a stale read can happen");
  await capture(page, "test-results/custom-topic-proposal-mobile.png");
  await proposal.getByRole("button", { name: /Adopt/ }).focus();
  await page.keyboard.press("Enter");
  await expect(proposal).toHaveCount(0);
  await expect(
    page.getByRole("heading", {
      name: "Cache invalidation",
      exact: true,
      level: 3,
    }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Resources", exact: true }).click();
  await expect(
    page.getByText(/No reviewed resource is linked yet/),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Open resource", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Practise module topics" }),
  ).toBeEnabled();
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 950 });
    await expectNoHorizontalOverflow(page);
    await capture(page, `test-results/custom-topic-resource-${width}.png`);
  }
  await page.getByRole("button", { name: "Practise module topics" }).click();
  await expect(page).toHaveURL(/\/assessments\/[a-f0-9-]+$/);
  const session = { id: new URL(page.url()).pathname.split("/").at(-1)! };
  const state = await (
    await page.request.get(`${connection.origin}/api/state`)
  ).json();
  const question = state.sessions.find(
    (s: { id: string }) => s.id === session.id,
  ).questions[0];
  await action({
    op: "assessment.submit",
    sessionId: session.id,
    key: session.id,
    assistance: "none",
    answers: [
      {
        questionId: question.id,
        version: 1,
        value:
          "Cache entries need invalidation after a write. This explanation still needs review.",
      },
    ],
  });
  await page.goto(`${connection.origin}/assessments/${session.id}`);
  await expect(
    page.getByText(/No automatic conceptual grade has been awarded/).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Open selected section", exact: true }),
  ).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
  await capture(page, "test-results/custom-topic-feedback-mobile.png");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Your feedback", exact: true }),
  ).toBeVisible();
  await page.goto(`${connection.origin}/skills`);
  await page
    .getByRole("searchbox", { name: "Search skills" })
    .fill("Cache invalidation");
  const skill = page.locator(".skill-card").filter({
    has: page.getByRole("heading", {
      name: "Cache invalidation",
      exact: true,
    }),
  });
  await expect(skill).toContainText("Not assessed");
  await expectNoHorizontalOverflow(page);
  await capture(page, "test-results/custom-topic-skills-mobile.png");
  await skill.click();
  await expect(
    page.getByRole("link", { name: "Open module check" }),
  ).toHaveAttribute("href", `/projects/${project.id}/modules/${module.id}`);
  await expect(
    page.getByRole("region", { name: "Previous quizzes" }).getByRole("link"),
  ).toHaveAttribute("href", `/assessments/${session.id}`);
});

async function openPreparedWorkspace(page: Page) {
  await page.goto(`${connection.origin}/connect?key=${connection.key}`);
  const state = await (
    await page.request.get(`${connection.origin}/api/state`)
  ).json();
  if (state.preferences) return;
  const result = await page.request.post(`${connection.origin}/api/action`, {
    headers: { origin: connection.origin },
    data: { op: "setup", name: "Synthetic workflow", defaultAgent: "none" },
  });
  expect(result.ok()).toBe(true);
}

test("project import loads into module cards and Quiz starts one or all modules", async ({
  page,
}) => {
  await openPreparedWorkspace(page);
  await page.goto(`${connection.origin}/projects`);
  const source = join(directory, "synthetic-architecture");
  mkdirSync(join(source, "frontend"), { recursive: true });
  mkdirSync(join(source, "services", "notifications"), { recursive: true });
  writeFileSync(
    join(source, "frontend", "App.tsx"),
    "export const frontend = 'SYNTHETIC_PROJECT_QUIZ';",
  );
  writeFileSync(
    join(source, "services", "notifications", "index.ts"),
    "export const notifications = 'SYNTHETIC_PROJECT_QUIZ';",
  );
  await page.getByRole("button", { name: "Add project", exact: true }).click();
  await page.getByRole("button", { name: /Open local folder/ }).click();
  await page
    .getByLabel("Project name", { exact: true })
    .fill("Synthetic architecture");
  await page.getByLabel("Local folder", { exact: true }).fill(source);
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/state", async (route) => {
    await pending;
    await route.continue();
  });
  try {
    await page
      .getByRole("button", { name: "Open project", exact: true })
      .click();
    await expect(page).toHaveURL(/\/projects\/[a-f0-9-]+$/);
    await expect(
      page.getByText("Analyzing project…", { exact: true }),
    ).toBeVisible();
  } finally {
    release();
  }
  const cards = page.locator(".project-module-card");
  await expect(cards).toHaveText(["Frontend", "Notifications"]);
  await noProjectControls(page);
  await capture(page, "test-results/project-modules-desktop.png");
  await page.reload();
  await expect(cards).toHaveText(["Frontend", "Notifications"]);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoHorizontalOverflow(page);
  await capture(page, "test-results/project-modules-mobile.png");
  await page.setViewportSize({ width: 1280, height: 900 });

  const projectQuiz = page.getByRole("button", {
    name: "Synthetic architecture",
    exact: true,
  });
  const modal = page.getByRole("dialog", { name: "Start a project quiz" });
  await page.goto(`${connection.origin}/quiz`);
  await projectQuiz.click();
  await expect(modal.getByRole("combobox")).toHaveText("All modules");
  await capture(page, "test-results/project-quiz-desktop.png");
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoHorizontalOverflow(page);
  await capture(page, "test-results/project-quiz-mobile.png");
  await chooseOption(modal.getByRole("combobox"), { label: "Notifications" });
  await modal.getByRole("button", { name: "Start quiz" }).click();
  await expect(page).toHaveURL(/\/quiz\/[a-f0-9-]+$/);
  await expect(page.locator(".quiz-player").getByRole("heading")).toHaveText(
    "Which design would fit scenario 1 for Notifications?",
  );
  await expect(page.locator(".quiz-player").getByRole("radio")).toHaveCount(4);
  await capture(page, "test-results/project-quiz-player-mobile.png");

  await page.goto(`${connection.origin}/quiz`);
  await projectQuiz.click();
  await modal.getByRole("button", { name: "Start quiz" }).click();
  await expect(page.locator(".quiz-player").getByRole("heading")).toHaveText(
    "Which design would fit scenario 1 for Frontend?",
  );
  await page.setViewportSize({ width: 1280, height: 900 });
  await capture(page, "test-results/project-quiz-player-desktop.png");
  const currentQuizId = new URL(page.url()).pathname.split("/").at(-1);
  const state = await (
    await page.request.get(`${connection.origin}/api/state`)
  ).json();
  const session = state.adaptiveSessions.find(
    (item: { id: string }) => item.id === currentQuizId,
  );
  expect(session.context.modules).toHaveLength(2);
});

test("uploaded résumé aliases and technology logos appear in Skills and Quiz", async ({
  page,
}) => {
  await openPreparedWorkspace(page);
  await page.goto(`${connection.origin}/resources`);
  await page
    .getByRole("button", { name: "Add a document", exact: true })
    .first()
    .click();
  await page.getByLabel("Choose document").setInputFiles({
    name: "Synthetic Résumé.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "Technical skills: JavaScript/TS, C, C++, Python, NodeJS, PostgreSQL, MongoDB, React Native, Express.js, SDL2, JavaFX, Linux, Vim, Postman, Terraform, CI/CD\nExperience\nEvaluated another team's Rust proposal.",
    ),
  });
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Add document", exact: true })
    .click();
  await expect(
    page.getByRole("link", { name: "Open Synthetic Résumé.txt", exact: true }),
  ).toBeVisible();
  await page.goto(`${connection.origin}/skills`);
  await expect(
    page.getByRole("link", { name: "Terraform Not assessed", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "ci/cd Not assessed", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "ci/cd", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "ci/cd", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Back to Skills" }).click();
  await page.getByLabel("Search skills").fill("TS");
  await expect(
    page.getByRole("heading", { name: "TypeScript", exact: true }),
  ).toBeVisible();
  await page.goto(`${connection.origin}/quiz`);
  await expect(
    page.getByRole("heading", { name: "Quiz", exact: true }),
  ).toBeVisible();
  const checkLogo = async (label: string, path: string) => {
    const logo = page
      .getByRole("link", { name: `Set up ${label} quiz`, exact: true })
      .locator("img");
    await expect(logo).toHaveJSProperty("src", `${connection.origin}${path}`);
    await expect
      .poll(() =>
        logo.evaluate((image: HTMLImageElement) => image.naturalWidth),
      )
      .toBeGreaterThan(0);
  };
  await checkLogo("JavaScript", "/technology/javascript.svg");
  await checkLogo("TypeScript", "/technology/typescript.svg");
  await checkLogo("C", "/api/technology-logo/c.svg");
  await checkLogo("C++", "/technology/cplusplus.svg");
  await page.getByRole("button", { name: "More skills" }).click();
  for (const [label, logo] of [
    ["Node.js", "/technology/nodejs.svg"],
    ["PostgreSQL", "/technology/postgresql.svg"],
    ["MongoDB", "/api/technology-logo/mongodb.svg"],
    ["React Native", "/api/technology-logo/reactnative.svg"],
    ["Express", "/api/technology-logo/express.svg"],
    ["SDL2", "/api/technology-logo/sdl.svg"],
    ["JavaFX", "/technology/javafx.png"],
    ["Linux", "/api/technology-logo/linux.svg"],
    ["Vim", "/api/technology-logo/vim.svg"],
    ["Postman", "/api/technology-logo/postman.svg"],
    ["Terraform", "/api/technology-logo/terraform.svg"],
  ])
    await checkLogo(label, logo);
  const generic = page.getByRole("link", {
    name: "Set up ci/cd quiz",
    exact: true,
  });
  await expect(generic).toBeVisible();
  await expect(generic.locator("img")).toHaveCount(0);
});

test("skill deep link prefills guided goal wizard at Outcome step and Edit goal stays compact", async ({
  page,
}) => {
  await openPreparedWorkspace(page);
  const state = await (
    await page.request.get(`${connection.origin}/api/state`)
  ).json();
  if (
    !state.profileSkills.some((sk: { name: string }) => sk.name === "python")
  ) {
    const src = await (
      await page.request.post(`${connection.origin}/api/action`, {
        headers: { origin: connection.origin },
        data: {
          op: "source.import",
          kind: "manual",
          name: "Python notes",
          identity: "",
          content: "Python basics",
        },
      })
    ).json();
    await page.request.post(`${connection.origin}/api/action`, {
      headers: { origin: connection.origin },
      data: {
        op: "source.review",
        sourceId: src.id,
        revision: 0,
        included: true,
        claims: [
          {
            skill: "Python",
            start: 0,
            end: 6,
            stance: "claimed",
            note: "",
          },
        ],
      },
    });
  }
  await page.goto(`${connection.origin}/skills/python`);
  await expect(
    page.getByRole("heading", { name: "Python", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Plan goal", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Add a goal", exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/Skills: Python/i)).toBeVisible();
  await expect(dialog.getByLabel("Goal title", { exact: true })).toHaveValue(
    /Python/i,
  );
  await dialog.getByRole("button", { name: "Continue", exact: true }).click();
  await dialog.getByRole("button", { name: "Continue", exact: true }).click();
  await dialog
    .getByRole("button", { name: "Create goal & starter proposal", exact: true })
    .click();
  await expect(page.getByText("Revision 1: proposed")).toBeVisible();
  await page
    .getByRole("button", { name: "Adopt revision 1", exact: true })
    .click();
  await expect(
    page.getByRole("navigation", { name: "Pathway map" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("navigation", { name: "Pathway map" })
      .locator('[data-slot="rail-toc-plane"]'),
  ).toBeVisible();
  await page.getByRole("link", { name: "All goals", exact: true }).click();
  const goalMap = page.getByRole("navigation", { name: "Goal map" });
  await expect(goalMap).toBeVisible();
  await expect(
    goalMap.locator('[data-slot="rail-toc-plane"]'),
  ).toBeVisible();
  await expect(page.locator('[aria-label="Goals summary"]')).toHaveCount(0);
  await goalMap
    .getByRole("button", { name: /Build working fluency in Python/ })
    .click();
  await expect(
    goalMap.getByRole("button", { name: /Build working fluency in Python/ }),
  ).toHaveAttribute("aria-current", "location");
  await page
    .locator(".learning-card", { hasText: "Build working fluency in Python" })
    .getByRole("button", { name: "Edit goal" })
    .click();
  const editDialog = page.getByRole("dialog", {
    name: "Edit goal",
    exact: true,
  });
  await expect(editDialog).toBeVisible();
  await expect(editDialog.getByLabel("Goal creation steps")).toHaveCount(0);
  await editDialog
    .getByLabel("Goal title", { exact: true })
    .fill("Refined Python mastery");
  await editDialog
    .getByRole("button", { name: "Save goal", exact: true })
    .click();
  await expect(
    page.getByRole("link", { name: "Refined Python mastery", exact: true }),
  ).toBeVisible();
});
