import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import CHANNELS from '../../utils/Channels';

// ─── MCU event constants ───────────────────────────────────────────────────────
// Verify these values against AD101Device.h that ships with the SDK.
const MCU_BACKCID  = 0x04; // caller ID received  ← most important
const MCU_BACKTALK = 0x07; // talk-time update (iParam = seconds)
// ──────────────────────────────────────────────────────────────────────────────

let ad101: any = null;
let keepAliveCallback: any = null;
let lastCallerId: string | null = null;

const getDllPath = (): string => {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'assets', 'AD101Device.dll')
    : path.join(__dirname, '../../../assets', 'AD101Device.dll');
};

/**
 * In a packaged Electron app, require() resolves to the asar archive which
 * cannot dlopen native .node binaries. We must load from app.asar.unpacked
 * where electron-builder places the asarUnpack files.
 */
const nativeRequire = (moduleName: string) => {
  if (app.isPackaged) {
    const unpackedBase = path.join(
      process.resourcesPath,
      'app.asar.unpacked',
      'node_modules',
    );
    // eslint-disable-next-line import/no-dynamic-require
    return require(path.join(unpackedBase, moduleName));
  }
  // eslint-disable-next-line import/no-dynamic-require
  return require(moduleName);
};

const loadDll = (ffi: any) => {
  return ffi.Library(getDllPath(), {
    AD101_InitDevice:          ['bool',  ['pointer']],
    AD101_GetDevice:           ['int',   []],
    AD101_FreeDevice:          ['void',  []],
    AD101_SetEventCallbackFun: ['void',  ['pointer']],
    AD101_GetCallerID:         ['int',   ['uint32', 'pointer', 'pointer', 'pointer']],
    AD101_GetState:            ['int',   ['uint32']],
    AD101_GetRingIndex:        ['int',   ['uint32']],
    AD101_GetTalkTime:         ['int',   ['uint32']],
  });
};

const initializeCallerEvents = (getWindow: () => BrowserWindow | null) => {
  ipcMain.handle(CHANNELS.CALLER_ID_GET_LAST, () => lastCallerId);

  ipcMain.handle(CHANNELS.CALLER_ID_INIT, async () => {
    try {
      const ffi = nativeRequire('ffi-napi');
      const ref = nativeRequire('ref-napi');

      ad101 = loadDll(ffi);

      keepAliveCallback = ffi.Callback(
        'void',
        ['int', 'int', 'int'],
        (iLine: number, iEvent: number, iParam: number) => {
          if (iEvent === MCU_BACKCID) {
            const callerIdBuf = Buffer.alloc(128);
            const nameBuf     = Buffer.alloc(128);
            const timeBuf     = Buffer.alloc(128);

            ad101.AD101_GetCallerID(iLine, callerIdBuf, nameBuf, timeBuf);

            const callerId   = callerIdBuf.toString('ascii').replace(/\0/g, '').trim();
            const callerName = nameBuf.toString('ascii').replace(/\0/g, '').trim();
            const callTime   = timeBuf.toString('ascii').replace(/\0/g, '').trim();

            if (callerId) lastCallerId = callerId;

            const win = getWindow();
            if (win && !win.isDestroyed()) {
              win.webContents.send(CHANNELS.CALLER_ID_INCOMING, {
                callerId,
                callerName,
                callTime,
                line: iLine,
              });
            }
          }

          if (iEvent === MCU_BACKTALK) {
            const win = getWindow();
            if (win && !win.isDestroyed()) {
              win.webContents.send('caller-id-talk-time', {
                line: iLine,
                seconds: iParam,
              });
            }
          }
        },
      );

      ad101.AD101_SetEventCallbackFun(keepAliveCallback);

      // Pass NULL as HWND — SDK uses callback mode when hWnd is 0
      const ok: boolean = ad101.AD101_InitDevice(ref.NULL);
      if (ok) {
        ad101.AD101_GetDevice();
      }

      return { success: ok };
    } catch (err: any) {
      console.error('[CallerID] Failed to initialize AD101 device:', err.message);
      return { success: false, error: err.message };
    }
  });

  app.on('before-quit', () => {
    if (ad101) {
      try { ad101.AD101_FreeDevice(); } catch (_) {}
      ad101 = null;
    }
  });
};

export default initializeCallerEvents;
