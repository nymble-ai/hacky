// Fix: VS Code (Electron-based) sets this env var which breaks require('electron')
delete process.env.ELECTRON_RUN_AS_NODE;

const { app, BrowserWindow, globalShortcut, desktopCapturer, ipcMain, screen } = require('electron');
const path = require('path');
require('dotenv').config();

let win = null;
let isGlassActive = false;

function createWindow() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.size;

  console.log(`Creating window: ${width}x${height}`);

  win = new BrowserWindow({
    width,
    height,
    x: 0,
    y: 0,
    transparent: true,
    frame: false,
    hasShadow: false,
    resizable: false,
    backgroundColor: '#00000000',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  win.setAlwaysOnTop(true, 'floating');

  // Start hidden — glass is "up", nothing visible
  win.setIgnoreMouseEvents(true, { forward: true });

  win.loadFile('renderer/index.html');

  win.webContents.on('did-finish-load', () => {
    console.log('Renderer loaded successfully');
  });

  win.on('closed', () => {
    console.log('Window closed');
    win = null;
  });

  // Open DevTools for debugging
  win.webContents.openDevTools({ mode: 'detach' });
}

app.whenReady().then(() => {
  console.log('App ready, creating window...');
  createWindow();

  // Cmd+G: Toggle glass on/off
  // ON: hide window → capture screenshot → show window with screenshot as background
  // OFF: clear everything, go transparent again
  globalShortcut.register('CommandOrControl+G', async () => {
    if (!win) return;
    isGlassActive = !isGlassActive;
    console.log('Glass toggled:', isGlassActive);

    if (isGlassActive) {
      // Step 1: Hide overlay so it's not in the screenshot
      win.hide();
      await new Promise(r => setTimeout(r, 200));

      // Step 2: Capture the clean desktop
      let screenshotDataUrl = null;
      try {
        const sources = await desktopCapturer.getSources({
          types: ['screen'],
          thumbnailSize: { width: 1920, height: 1080 }
        });
        if (sources.length > 0) {
          screenshotDataUrl = sources[0].thumbnail.toDataURL();
        }
      } catch (err) {
        console.error('Screenshot capture failed:', err.message);
      }

      // Step 3: Show overlay and send screenshot to renderer
      win.show();
      win.setAlwaysOnTop(true, 'floating');
      win.setIgnoreMouseEvents(false); // Capture all clicks — we own the screen now
      win.webContents.send('glass-activate', { screenshot: screenshotDataUrl });
    } else {
      // Deactivate: go transparent, pass clicks through
      win.setIgnoreMouseEvents(true, { forward: true });
      win.webContents.send('glass-deactivate');
    }
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Screen capture handler (still available for re-capture)
ipcMain.handle('capture-clean-screen', async () => {
  try {
    if (win) {
      win.hide();
      await new Promise(r => setTimeout(r, 150));
    }

    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width: 1920, height: 1080 }
    });

    if (win) {
      win.show();
      win.setAlwaysOnTop(true, 'floating');
      win.setIgnoreMouseEvents(false);
    }

    if (sources.length > 0) {
      const screenshot = sources[0].thumbnail.toDataURL();
      const base64 = screenshot.replace(/^data:image\/\w+;base64,/, '');
      return { success: true, base64, dataUrl: screenshot };
    }
    return { success: false, error: 'No screen sources found' };
  } catch (err) {
    console.error('Clean screen capture error:', err.message);
    if (win) {
      win.show();
      win.setAlwaysOnTop(true, 'floating');
    }
    return { success: false, error: err.message };
  }
});

// Get screen dimensions
ipcMain.handle('get-screen-size', () => {
  const display = screen.getPrimaryDisplay();
  return { width: display.size.width, height: display.size.height };
});

// Get API key
ipcMain.handle('get-api-key', () => {
  return process.env.ANTHROPIC_API_KEY || '';
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
