import { _electron, expect, type ElectronApplication } from "@playwright/test";
import { mkdtemp, mkdir, writeFile, access, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const directory = await mkdtemp(join(tmpdir(), "kynetic-picker-smoke-")),
  project = join(directory, "synthetic-project"),
  data = join(directory, "data");
let application: ElectronApplication | undefined;
try {
  await mkdir(project);
  await writeFile(join(project, "example.ts"), "export const synthetic=true;");
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    KYNETIC_DATA_DIR: data,
    XDG_CONFIG_HOME: join(directory, "desktop-config"),
  };
  delete env.ELECTRON_RUN_AS_NODE;
  application = await _electron.launch({
    executablePath: join(process.cwd(), "release/Kynetic-linux-x64/Kynetic"),
    env: Object.fromEntries(
      Object.entries(env).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      ),
    ),
    timeout: 25000,
  });
  // Replace only the OS dialog in this synthetic test; exercise the real authenticated IPC round trip.
  await application.evaluate(({ dialog }, path) => {
    dialog.showOpenDialog = async () => ({
      canceled: false,
      filePaths: [path],
    });
  }, project);
  const page = await application.firstWindow();
  await expect(
    page.getByRole("heading", {
      name: "Your learning, on this device",
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Skip for now", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Start with your experience" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Finish setup", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Projects", exact: true }),
  ).toBeVisible();
  if (
    (await page.evaluate(
      () => typeof (globalThis as unknown as { require?: unknown }).require,
    )) !== "undefined"
  )
    throw new Error("Renderer Node access is enabled.");
  await page.getByRole("link", { name: "Projects", exact: true }).click();
  await page
    .getByRole("button", { name: "Add project", exact: true })
    .first()
    .click();
  await page
    .getByRole("button", { name: "Open local folder", exact: false })
    .click();
  await expect(page.getByLabel("Local folder", { exact: true })).toHaveValue(
    project,
  );
  await page
    .getByLabel("Project name", { exact: true })
    .fill("Native picker fixture");
  await page.getByRole("button", { name: "Open project", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Native picker fixture", exact: true }),
  ).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
    window.scrollTo(0, 0);
  });
  if (!(await page.evaluate(() => document.fonts.check("16px Inter"))))
    throw new Error("Packaged interface font did not load.");
  await page.screenshot({
    path: "test-results/desktop-project.png",
    fullPage: true,
  });
  await application.close();
  application = undefined;
  await access(join(data, "kynetic.sqlite"));
  let runtime = false;
  try {
    await access(join(data, "runtime.json"));
    runtime = true;
  } catch {}
  if (runtime) throw new Error("Local service did not shut down.");
  console.log(
    "Packaged project open through native picker IPC, renderer isolation, and shutdown: passed. OS dialog selection is stubbed with a synthetic path.",
  );
} finally {
  await application?.close();
  await rm(directory, { recursive: true, force: true });
}
