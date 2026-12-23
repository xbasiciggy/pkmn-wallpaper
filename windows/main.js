// PKMN Wallpaper for Windows: one borderless window per display, kept at the bottom of the stack, running the same page as the Mac app.
const { app, BrowserWindow, Menu, Tray, nativeImage, screen, powerMonitor } = require('electron');
const fs = require('fs');
const path = require('path');

const WATERS = [['reef', 'Reef'], ['deep', 'Deep sea'], ['lagoon', 'Sunset lagoon'], ['kelp', 'Kelp forest'], ['arctic', 'Arctic'], ['volcano', 'Volcano'], ['xmas', 'Christmas'], ['village', 'Christmas village'], ['magma', 'Magma Valley'], ['newyear', "Times Square"], ['wreck', 'Shipwreck'], ['route', 'Route'], ['lavender', 'Lavender Town']];
const DEFAULTS = { water: 'reef', clock: true, count: 30, fps: 60, react: true, batteryPause: true, paused: false };
const file = () => path.join(app.getPath('userData'), 'settings.json');
let settings = { ...DEFAULTS };
try { settings = { ...DEFAULTS, ...JSON.parse(fs.readFileSync(file(), 'utf8')) }; } catch (e) {}
const save = () => { try { fs.writeFileSync(file(), JSON.stringify(settings)); } catch (e) {} };

if (!app.requestSingleInstanceLock()) app.quit();
const windows = new Map();   // display id -> window
let tray = null;

function makeWindow(display) {
  const b = display.bounds;
  const win = new BrowserWindow({
    x: b.x, y: b.y, width: b.width, height: b.height, show: false, frame: false, resizable: false, movable: false,
    minimizable: false, maximizable: false, skipTaskbar: true, focusable: false, hasShadow: false, backgroundColor: '#000000',
    webPreferences: { backgroundThrottling: false }
  });
  win.setIgnoreMouseEvents(true);
  win.loadFile(path.join(__dirname, 'index.html'));
  win.webContents.on('did-finish-load', () => { win.showInactive(); win.moveBottom(); apply(); });
  win.webContents.on('render-process-gone', () => win.reload());
  return win;
}

function syncWindows() {
  const ids = new Set(screen.getAllDisplays().map(d => d.id));
  for (const [id, win] of windows) if (!ids.has(id)) { win.destroy(); windows.delete(id); }
  for (const d of screen.getAllDisplays()) {
    const win = windows.get(d.id);
    if (win) win.setBounds(d.bounds); else windows.set(d.id, makeWindow(d));
  }
}

function stopped() { return settings.paused || (settings.batteryPause && powerMonitor.isOnBatteryPower()); }

function apply() {
  const js = `window.setTank && setTank(${JSON.stringify(settings.water)}, ${settings.clock}, ${settings.count}, ${stopped()}, ${settings.fps})`;
  for (const win of windows.values()) if (!win.isDestroyed()) win.webContents.executeJavaScript(js).catch(() => {});
}

function menu() {
  const item = (label, click, checked) => ({ label, click, type: checked === undefined ? 'normal' : 'checkbox', checked });
  const set = (key, value) => () => { settings[key] = value; save(); rebuildMenu(); apply(); };
  const toggle = key => () => { settings[key] = !settings[key]; save(); rebuildMenu(); apply(); };
  return Menu.buildFromTemplate([
    ...WATERS.map(([id, name]) => item(name, set('water', id), settings.water === id)),
    { type: 'separator' },
    ...[['A few creatures', 16], ['Some creatures', 30], ['Lots of creatures', 50]].map(([n, v]) => item(n, set('count', v), settings.count === v)),
    { type: 'separator' },
    ...[30, 60, 120].map(n => item(n + ' FPS', set('fps', n), settings.fps === n)),
    { type: 'separator' },
    item('Show clock', toggle('clock'), settings.clock),
    item('React to the mouse', toggle('react'), settings.react),
    item('Pause on battery', toggle('batteryPause'), settings.batteryPause),
    item('Pause', toggle('paused'), settings.paused),
    item('Open at login', () => { app.setLoginItemSettings({ openAtLogin: !app.getLoginItemSettings().openAtLogin }); rebuildMenu(); }, app.getLoginItemSettings().openAtLogin),
    { type: 'separator' },
    { label: 'Quit PKMN Wallpaper', click: () => app.quit() }
  ]);
}
function rebuildMenu() { if (tray) tray.setContextMenu(menu()); }

app.whenReady().then(() => {
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'tray.png')));
  tray.setToolTip('PKMN Wallpaper');
  rebuildMenu();
  syncWindows();
  for (const e of ['display-added', 'display-removed', 'display-metrics-changed']) screen.on(e, () => setTimeout(syncWindows, 800));
  // The mouse is only watched, never clicked: the window ignores input so the desktop stays usable.
  setInterval(() => {
    if (stopped() || !settings.react) return;
    const p = screen.getCursorScreenPoint(), d = screen.getDisplayNearestPoint(p), win = windows.get(d.id);
    for (const w of windows.values()) {
      if (w.isDestroyed()) continue;
      const here = w === win, x = here ? p.x - d.bounds.x : -1, y = here ? p.y - d.bounds.y : -1;
      w.webContents.executeJavaScript(`window.setMac && setMac(${x}, ${y}, false)`).catch(() => {});
    }
  }, 100);
  setInterval(() => { for (const w of windows.values()) if (!w.isDestroyed()) w.moveBottom(); apply(); }, 3000);
  powerMonitor.on('on-ac', apply); powerMonitor.on('on-battery', apply);
});
app.on('window-all-closed', e => e.preventDefault());
