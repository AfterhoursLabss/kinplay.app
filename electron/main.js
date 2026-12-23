/**
 * The desktop app (Windows, macOS, Linux): one window showing the files in out/.
 * They are served from app://kinplay rather than file://, so absolute paths, localStorage and Firebase work.
 */
const { app, BrowserWindow, Menu, net, protocol, shell } = require("electron");
const { existsSync } = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const ORIGIN = "app://kinplay";
const ROOT = path.join(__dirname, "..", "out");

protocol.registerSchemesAsPrivileged([{ scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

/** The file behind an app:// address, or null when there is none (or it points outside out/). */
function fileFor(url) {
  let rel;
  try { rel = decodeURIComponent(new URL(url).pathname); } catch { return null; }
  if (!path.extname(rel)) rel = path.posix.join(rel, "index.html");
  const file = path.join(ROOT, rel);
  return file.startsWith(ROOT + path.sep) && existsSync(file) ? file : null;
}

async function serve(request) {
  const file = fileFor(request.url);
  if (file) return net.fetch(pathToFileURL(file).toString());
  const missing = await net.fetch(pathToFileURL(path.join(ROOT, "404.html")).toString());
  return new Response(missing.body, { status: 404, headers: { "content-type": "text/html" } });
}

/** Web and mail links open in the person's own browser or mail app, never inside Kinplay. */
const openOutside = (url) => { if (/^(https?|mailto):/.test(url)) void shell.openExternal(url); };

let win = null;
function openWindow() {
  win = new BrowserWindow({
    title: "Kinplay", width: 1180, height: 840, minWidth: 360, minHeight: 600,
    backgroundColor: "#FFF9F3", autoHideMenuBar: true, show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.once("ready-to-show", () => win.show());
  win.on("page-title-updated", (e) => e.preventDefault()); // keep "Kinplay" rather than each page's title
  win.on("closed", () => { win = null; });
  win.webContents.setWindowOpenHandler(({ url }) => { openOutside(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith(`${ORIGIN}/`)) { e.preventDefault(); openOutside(url); } });
  void win.loadURL(`${ORIGIN}/`);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    protocol.handle("app", serve);
    // macOS needs a menu for copy, paste and quit to work. Elsewhere the window is cleaner without one.
    if (process.platform !== "darwin") Menu.setApplicationMenu(null);
    openWindow();
    app.on("activate", () => { if (!win) openWindow(); });
  });
  app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
}
