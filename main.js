// Fix: VS Code (Electron-based) sets this env var which breaks require('electron')
delete process.env.ELECTRON_RUN_AS_NODE;

const { app, BrowserWindow, globalShortcut, desktopCapturer, ipcMain, screen } = require('electron');
const path = require('path');
require('dotenv').config();

let win = null;
let isGlassActive = false;
let isDrawMode = false;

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

  // Set always on top with a less aggressive level
  win.setAlwaysOnTop(true, 'floating');

  // Start in pass-through — glass is "up"
  win.setIgnoreMouseEvents(true, { forward: true });

  win.loadFile('renderer/index.html');

  win.webContents.on('did-finish-load', () => {
    console.log('Renderer loaded successfully');
  });

  win.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error('Failed to load:', errorCode, errorDescription);
  });

  win.webContents.on('render-process-gone', (event, details) => {
    console.error('Renderer process gone:', details.reason);
  });

  win.on('closed', () => {
    console.log('Window closed');
    win = null;
  });

}

app.whenReady().then(() => {
  console.log('App ready, creating window...');
  createWindow();

  // Cmd+G / Ctrl+G: Toggle glass visibility (always click-through, monkey catches its own clicks)
  globalShortcut.register('CommandOrControl+G', () => {
    if (!win) return;
    isGlassActive = !isGlassActive;
    isDrawMode = isGlassActive;
    console.log('Glass toggled:', isGlassActive);
    // Always pass through — renderer handles selective click capture via IPC
    win.setIgnoreMouseEvents(true, { forward: true });
    win.webContents.send('glass-toggle', { active: isGlassActive, drawMode: isDrawMode });
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Screen capture handler
ipcMain.handle('capture-screen', async () => {
  try {
    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width: 1920, height: 1080 }
    });

    if (sources.length > 0) {
      const screenshot = sources[0].thumbnail.toDataURL();
      const base64 = screenshot.replace(/^data:image\/\w+;base64,/, '');
      return { success: true, base64, dataUrl: screenshot };
    }
    return { success: false, error: 'No screen sources found' };
  } catch (err) {
    console.error('Screen capture error:', err.message);
    return { success: false, error: err.message };
  }
});

// Clean screen capture: hides overlay, captures, restores overlay
ipcMain.handle('capture-clean-screen', async () => {
  try {
    if (win) {
      win.hide();
      // Small delay to ensure the window is hidden before capture
      await new Promise(r => setTimeout(r, 150));
    }

    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width: 1920, height: 1080 }
    });

    if (win) {
      win.show();
      win.setAlwaysOnTop(true, 'floating');
      win.setIgnoreMouseEvents(true, { forward: true });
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
      win.setIgnoreMouseEvents(true, { forward: true });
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

// Web search via DuckDuckGo (no API key needed, runs in Node = no CORS)
ipcMain.handle('web-search', async (event, query) => {
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
    const resp = await fetch(url, { headers: { 'User-Agent': 'Hevrutah/1.0' } });
    const data = await resp.json();

    const results = [];
    if (data.AbstractText) {
      results.push({ title: data.AbstractSource || '', snippet: data.AbstractText, url: data.AbstractURL || '' });
    }
    if (data.RelatedTopics) {
      for (const topic of data.RelatedTopics.slice(0, 5)) {
        if (topic.Text && topic.FirstURL) {
          results.push({ title: '', snippet: topic.Text, url: topic.FirstURL });
        }
        // Handle subtopics
        if (topic.Topics) {
          for (const sub of topic.Topics.slice(0, 2)) {
            if (sub.Text && sub.FirstURL) {
              results.push({ title: '', snippet: sub.Text, url: sub.FirstURL });
            }
          }
        }
      }
    }
    return { success: true, results: results.slice(0, 8) };
  } catch (err) {
    console.error('Web search error:', err.message);
    return { success: false, results: [], error: err.message };
  }
});

// Open URL in default browser
ipcMain.handle('open-url', async (event, url) => {
  try {
    const { shell } = require('electron');
    await shell.openExternal(url);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// Dynamic click-through: renderer tells us when cursor is over interactive elements
ipcMain.handle('set-click-through', (event, passThrough) => {
  if (!win) return;
  if (passThrough) {
    win.setIgnoreMouseEvents(true, { forward: true });
  } else {
    win.setIgnoreMouseEvents(false);
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

// On macOS, don't quit when all windows close
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
