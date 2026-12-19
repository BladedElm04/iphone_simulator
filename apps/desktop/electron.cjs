const { app, BrowserWindow, ipcMain, shell, session } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const { execFile, execFileSync } = require("node:child_process");
const { promisify } = require("node:util");
const execFileAsync = promisify(execFile);
const { createWebKitRuntime } = require("./webkit-runtime.cjs");

let mainWindow = null;

function sendToMainWindow(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send(channel, payload);
}

const webkitRuntime = createWebKitRuntime({
  onFrame: (frame) => sendToMainWindow("webkit:frame", frame),
  onState: (state) => sendToMainWindow("webkit:state", state)
});

// Every handler answers `{ ok: true, ... }` or `{ ok: false, error }` and only
// accepts calls coming from the application window.
function handle(channel, action) {
  ipcMain.handle(channel, async (event, payload) => {
    if (!mainWindow || event.sender !== mainWindow.webContents) {
      return { ok: false, error: "Untrusted sender." };
    }
    try {
      return { ok: true, ...(await action(payload)) };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  });
}

handle("webkit:start", (options) => webkitRuntime.start(options || {}));
handle("webkit:stop", () => webkitRuntime.stop());
handle("webkit:navigate", (url) => webkitRuntime.navigate(url));
handle("webkit:back", () => webkitRuntime.goBack());
handle("webkit:forward", () => webkitRuntime.goForward());
handle("webkit:reload", () => webkitRuntime.reload());
handle("webkit:resize", (size) => webkitRuntime.resize(size || {}));
handle("webkit:input", (event) => webkitRuntime.input(event));

function resolveX86SimBinary() {
  const configured = process.env.X86SIM_BIN;
  if (configured && fs.existsSync(configured)) return configured;
  try {
    const resolved = execFileSync("bash", ["-lc", "command -v x86sim"], {
      encoding: "utf8",
      timeout: 5000
    }).trim();
    if (resolved) return resolved;
  } catch {
    // x86Sim is optional; return a setup hint when it is not installed.
  }
  throw new Error("x86Sim was not found. Install its Linux x86_64 AppImage inside WSL and add the x86sim command to PATH, or set X86SIM_BIN to the AppImage path.");
}

async function waitForX86SimHub(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
      if (response.ok) return;
    } catch {
      // The background server may need a few seconds to start.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("x86Sim was started, but its hub did not respond at http://127.0.0.1:7380 within 30 seconds.");
}

async function openX86SimHub() {
  if (process.platform !== "linux") {
    throw new Error("Launch this desktop client from the WSL 2 Linux environment. x86Sim is a Linux runtime and cannot be started by the native Windows build.");
  }
  const binary = resolveX86SimBinary();
  await execFileAsync(binary, ["serve", "--bg"], { timeout: 30000 });
  const url = "http://127.0.0.1:7380";
  await waitForX86SimHub(url);
  const isWsl = process.platform === "linux" && (
    Boolean(process.env.WSL_DISTRO_NAME) ||
    (fs.existsSync("/proc/version") && /microsoft/i.test(fs.readFileSync("/proc/version", "utf8")))
  );
  if (isWsl) {
    try {
      await execFileAsync("cmd.exe", ["/c", "start", "", url], { timeout: 10000, windowsHide: true });
    } catch {
      await shell.openExternal(url);
    }
  } else {
    await shell.openExternal(url);
  }
  return { url };
}

handle("x86sim:open-hub", () => openX86SimHub());

function createWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 1050,
    minHeight: 720,
    backgroundColor: "#08090d",
    title: "iPhone Simulator",
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: true,
      preload: path.join(__dirname, "preload.cjs")
    }
  });
  mainWindow = window;
  window.on("closed", () => {
    if (mainWindow === window) mainWindow = null;
  });

  if (app.isPackaged) {
    window.loadFile(path.join(__dirname, "../../dist/index.html"));
  } else {
    window.loadURL(process.env.VITE_DEV_SERVER_URL || "http://localhost:5174");
    window.webContents.openDevTools({ mode: "detach" });
  }

  window.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });
}

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const isMainWindow = mainWindow && !mainWindow.isDestroyed() && webContents === mainWindow.webContents;
    const isCameraRequest = permission === "media" && details && Array.isArray(details.mediaTypes) && details.mediaTypes.includes("video");
    callback(Boolean(isMainWindow && isCameraRequest));
  });
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  void webkitRuntime.stop();
  if (process.platform !== "darwin") app.quit();
});
