const {
  app,
  BrowserWindow,
  utilityProcess,
  shell,
  dialog,
} = require("electron");
const path = require("node:path");
let worker, window, origin;
app.setName("Kynetic");
if (!app.requestSingleInstanceLock()) app.quit();
app.on("second-instance", () => window?.focus());
app.whenReady().then(() => {
  const root = app.isPackaged ? app.getAppPath() : path.join(__dirname, "..");
  worker = utilityProcess.fork(path.join(root, "dist/server.cjs"), [], {
    cwd: root,
    env: { ...process.env, NODE_ENV: "production" },
    stdio: "pipe",
  });
  worker.on("message", async (message) => {
    if (message.type === "choose-directory") {
      const choice = await dialog.showOpenDialog(window, {
        title: "Choose a local folder",
        properties: ["openDirectory"],
      });
      worker.postMessage({
        type: "directory-selected",
        id: message.id,
        path: choice.canceled ? null : choice.filePaths[0] || null,
      });
      return;
    }
    if (message.type !== "ready") return;
    origin = new URL(message.url).origin;
    window = new BrowserWindow({
      width: 1180,
      height: 850,
      minWidth: 360,
      minHeight: 500,
      show: false,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        devTools: !app.isPackaged,
      },
    });
    window.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https:\/\//.test(url)) void shell.openExternal(url);
      return { action: "deny" };
    });
    window.webContents.on("will-navigate", (event, url) => {
      if (new URL(url).origin !== origin) event.preventDefault();
    });
    await window.loadURL(message.url);
    window.show();
    if (process.env.KYNETIC_DESKTOP_SMOKE === "1") {
      const result = await window.webContents.executeJavaScript(
        "({node:typeof require, title:document.title})",
      );
      console.log(
        JSON.stringify({
          desktopSmoke: true,
          ...result,
          runtime: process.versions.node,
          electron: process.versions.electron,
        }),
      );
      setTimeout(() => app.quit(), 1500);
    }
  });
  worker.on("exit", (code) => {
    if (code && !app.isQuitting) {
      dialog.showErrorBox(
        "Kynetic could not start",
        "Check that this data directory is not already open. Your saved data is preserved.",
      );
      app.quit();
    }
  });
  // Never forward subprocess output: native agents may include private diagnostics.
  worker.stdout?.resume();
  worker.stderr?.resume();
});
app.on("window-all-closed", () => app.quit());
app.on("before-quit", (event) => {
  if (app.isQuitting) return;
  event.preventDefault();
  app.isQuitting = true;
  if (worker) {
    worker.once("exit", () => app.exit(0));
    worker.postMessage({ type: "shutdown" });
    setTimeout(() => {
      worker.kill();
      app.exit(1);
    }, 10000).unref();
  } else app.exit(0);
});
