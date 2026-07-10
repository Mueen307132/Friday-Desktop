/* eslint global-require: off, no-console: off, promise/always-return: off */

/**
 * This module executes inside of electron's main process. You can start
 * electron renderer process from here and communicate with the other processes
 * through IPC.
 *
 * When running `npm run build` or `npm run build:main`, this file is compiled to
 * `./src/main.js` using webpack. This gives us some performance wins.
 */

import { initializeEnv } from './bootstrap/env';
// Env config
// Load early so all subsequent imports can read process.env
initializeEnv();

// Node / Electron imports
import { app, BrowserWindow, ipcMain, shell, screen } from 'electron';
import { autoUpdater } from 'electron-updater';
import log from 'electron-log';

// Internal imports

import MenuBuilder from './menu';
import { discoverServer, resolveHtmlPath } from './util';
import CHANNELS from '../utils/Channels';

import startServer from './MasterSlaveServer/server';
import { getAssetPath, getPreloadPath } from './bootstrap/path.helpers';

import {
  initializeSocketServer,
  shutdownSocketServer,
} from './bootstrap/socketServer';

import { initializeSchedulers } from './bootstrap/schedulers';
import { initializeAppEvents } from './bootstrap/events';

// Debug / source maps (dev only)
if (process.env.NODE_ENV === 'production') {
  const sourceMapSupport = require('source-map-support');
  sourceMapSupport.install();
}

const isDebug =
  process.env.NODE_ENV === 'development' || process.env.DEBUG_PROD === 'true';

if (isDebug) {
  require('electron-debug')();
}

// Window references
let mainWindow: BrowserWindow | null = null;
let newWindow: BrowserWindow | null = null;

// Request single instance lock FIRST, before any initialization
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
  process.exit(0);
}

// Handle second instance - focus existing window
app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

// Dev tools installer
const installExtensions = async () => {
  const installer = require('electron-devtools-installer');
  const forceDownload = !!process.env.UPGRADE_EXTENSIONS;
  const extensions = ['REACT_DEVELOPER_TOOLS'];

  return installer
    .default(
      extensions.map((name) => installer[name]),
      forceDownload,
    )
    .catch((err: unknown) => log.warn('DevTools install failed', err));
};

// Main window
const createWindow = async () => {
  // Prevent creating multiple windows
  if (mainWindow !== null) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
    return;
  }

  if (isDebug) {
    await installExtensions();
  }

  mainWindow = new BrowserWindow({
    show: false,
    width: 1024,
    height: 728,
    icon: getAssetPath('icon.png'),
    webPreferences: {
      webSecurity: false,
      preload: getPreloadPath(),
    },
  });

  app.commandLine.appendSwitch('ignore-certificate-errors');

  app.on(
    'certificate-error',
    (event, _webContents, _url, _error, _certificate, callback) => {
      event.preventDefault();
      callback(true);
    },
  );

  mainWindow.loadURL(resolveHtmlPath('index.html'));

  mainWindow.on('ready-to-show', () => {
    if (!mainWindow) {
      throw new Error('"mainWindow" is not defined');
    }
    if (process.env.START_MINIMIZED) {
      mainWindow.minimize();
    } else {
      mainWindow.show();
    }
  });

  // ─── App lifecycle

  app.on('before-quit', () => {
    log.info('Closing socket server...');
    shutdownSocketServer();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    app.quit();
  });
  const menuBuilder = new MenuBuilder(mainWindow);
  menuBuilder.buildMenu();

  discoverServer();
  // Open urls in the user's browser
  mainWindow.webContents.setWindowOpenHandler((edata) => {
    shell.openExternal(edata.url);
    return { action: 'deny' };
  });

  mainWindow.maximize();

  const notifyFullScreen = () => {
    if (!mainWindow) return;
    mainWindow.webContents.send(
      CHANNELS.FULL_SCREEN_CHANGED,
      mainWindow.isFullScreen(),
    );
  };
  mainWindow.on('enter-full-screen', notifyFullScreen);
  mainWindow.on('leave-full-screen', notifyFullScreen);

  // Remove this if your app does not use auto updates
  // eslint-disable-next-line
  // new AppUpdater();
};

// CDS (Customer Display Screen)

ipcMain.handle(CHANNELS.CREATE_CDS_SCREEN, async (_event, data) => {
  if (newWindow === null) {
    const primaryDisplay = screen.getPrimaryDisplay();
    const externalDisplay =
      screen.getAllDisplays().find((d) => d.id !== primaryDisplay.id) ?? null;
    newWindow = new BrowserWindow({
      show: false,
      width: 1024,
      height: 728,
      icon: getAssetPath('icon.png'),
      webPreferences: {
        preload: getPreloadPath(),
      },
    });
    if (externalDisplay) {
      newWindow.setBounds({
        x: externalDisplay.bounds.x,
        y: externalDisplay.bounds.y,
        width: 1024,
        height: 728,
      });
    }
    newWindow.loadURL(resolveHtmlPath('cds.html'));

    newWindow.on('ready-to-show', () => {
      if (!newWindow) {
        throw new Error('"newWindow" is not defined');
      }
      if (process.env.START_MINIMIZED) {
        newWindow.minimize();
      } else {
        newWindow.maximize();
        newWindow.show();
      }
    });
    newWindow?.on('closed', () => {
      newWindow = null;
    });
  }
});

ipcMain.handle(CHANNELS.CLOSE_CDS_SCREEN, async (_event, data) => {
  newWindow?.close();
  newWindow = null;
});

ipcMain.handle(CHANNELS.WINDOW_GET_FULL_SCREEN, async () => {
  return mainWindow?.isFullScreen() ?? false;
});

ipcMain.handle(CHANNELS.WINDOW_TOGGLE_FULL_SCREEN, async () => {
  if (!mainWindow) return false;
  const next = !mainWindow.isFullScreen();
  mainWindow.setFullScreen(next);
  return mainWindow.isFullScreen();
});

/**
 * Add event listeners...
 */

app.on('window-all-closed', () => {
  // Respect the OSX convention of having the application in memory even
  // after all windows have been closed
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app
  .whenReady()
  .then(() => {
    createWindow();

    startServer();

    initializeSocketServer();

    // INTIALIZING EVENTS

    initializeAppEvents(() => mainWindow);

    // SCHEDULE EVENTS
    initializeSchedulers();

    app.on('activate', () => {
      // On macOS it's common to re-create a window in the app when the
      // dock icon is clicked and there are no other windows open.
      if (mainWindow === null) createWindow();
    });
  })
  .catch((err) => log.error('App failed to initialize', err));

class AppUpdater {
  constructor() {
    log.transports.file.level = 'info';
    autoUpdater.logger = log;
    autoUpdater.checkForUpdatesAndNotify();
  }
}
