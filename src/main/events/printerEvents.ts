import { BrowserWindow, app, ipcMain } from 'electron';
import { KITCHEN_PRINTER } from '../../utils/types/KitchenPrinter';
import os from 'os';
import path from 'path';
import fs from 'fs';
import https from 'https';
import http from 'http';
import { getProductImageLocalUrls } from '../Database/helper/productImages.helper';
import insertPrinters, {
  getURLForImage,
  kitchenPrintingByCategory,
  printComponent,
  ringToneForOrder,
  updateKitchenPrinterConnection,
  getToneURL,
} from '../Database/Services/printer.service';
import CHANNELS from '../../utils/Channels';
import { exec } from 'child_process';

function getDefaultPrinterPort() {
  return new Promise((resolve, reject) => {
    // First, get the name of the default printer
    exec(
      'wmic printer where "Default=True" get Name',
      (error, stdout, stderr) => {
        if (error) {
          reject(`Error getting default printer name: ${stderr}`);
          return;
        }

        const printerName = stdout.split('\n')[1].trim();
        if (!printerName) {
          reject('Could not find the default printer name');
          return;
        }

        resolve(printerName);
      },
    );
  });
}

async function openCashDrawer(printerName: any) {
  const hostname = os.hostname();
  const drawerFilePath = app.isPackaged
    ? path.join(process.resourcesPath, 'assets', 'icons', 'drawer.txt')
    : path.join(__dirname, '../../../assets', 'icons', 'drawer.txt');
  return new Promise((resolve, reject) => {
    try {
      const setUpPrinter = `cscript "C:\\Windows\\System32\\Printing_Admin_Scripts\\en-US\\prncnfg.vbs" -t  -p  "${printerName}" -h "POSPrinter" +shared`;
      const deleteMappingCommand = 'net use lpt4 /delete';
      const powershellCommand = `net use lpt4 \\\\${hostname}\\POSPrinter`;
      exec(setUpPrinter, (createError, createStdout, createStderr) => {
        if (createError) {
          console.log('ERROR', createError);
        } else {
          exec(deleteMappingCommand);
          exec(powershellCommand, (createError, createStdout, createStderr) => {
            if (createError) {
              console.log('ERROR', createError);
            }
            exec(
              `Copy /b "${drawerFilePath}" lpt4`,
              (error, stdout, stderr) => {
                if (error) {
                  reject(`Error: ${stderr}`);
                } else {
                  resolve('Cash drawer opened successfully');
                }
              },
            );
          });
        }
      });
    } catch (err) {
      console.log('Err', err);
    }
  });
}

const openVirtualkeyBoard = async () => {
  return new Promise((resolve, reject) => {
    exec(`C:\\Windows\\System32\\osk.exe`, (error, stdout, stderr) => {
      if (error) {
        reject(`Error: ${stderr}`);
      } else {
        resolve('On-Screen Keyboard opened successfully');
      }
    });
  });
};
const printOptions = {
  silent: true,
  printBackground: true,
  color: true,
  margin: {
    marginType: 'printableArea',
  },
  copies: 1,
};
const initializePrinterEvents = () => {
  ipcMain.handle(
    CHANNELS.ADD_KITCHEN_PRINTERS,
    async (_event, kitchenPrintes: KITCHEN_PRINTER[]): Promise<any> => {
      const result = await insertPrinters(kitchenPrintes);
      return result;
    },
  );
  ipcMain.handle(CHANNELS.PRINT_COMPONENT, async (_event, url) => {
    try {
      const win = new BrowserWindow({ show: false, autoHideMenuBar: true });
      win.loadURL(url);
      win.webContents.on('did-finish-load', () => {
        win.webContents.print(printOptions, (success, failureReason) => {
          if (!success) console.log(failureReason);
          return failureReason;
        });
      });
    } catch (ex) {
      console.log(ex);
    }
    return 'done in main';
  });

  ipcMain.handle(
    CHANNELS.PRINT_KITCHEN,
    async (_event, { url, deviceName }) => {
      try {
        const win = new BrowserWindow({ show: false, autoHideMenuBar: true });

        win.loadURL(url);
        await win.webContents.getPrintersAsync();
        win.webContents.on('did-finish-load', () => {
          win.webContents.print(
            { ...printOptions, deviceName: deviceName },
            (success, failureReason) => {
              if (!success) console.log(failureReason);
              return failureReason;
            },
          );
        });
      } catch (ex) {
        console.log(ex);
      }
      return 'done in main';
    },
  );
  ipcMain.handle(CHANNELS.GET_PRINTERS_LISTING, async () => {
    try {
      const win = new BrowserWindow({ show: false, autoHideMenuBar: true });
      const printersListing = await win.webContents.getPrintersAsync();
      return printersListing;
    } catch (ex) {
      console.log(ex);
    }

    return 'done in main';
  });
  ipcMain.handle(
    CHANNELS.TEST_PRINT,
    async (_event, { url, printer }: { url: string; printer: string }) => {
      try {
        await printComponent(url, printer);
      } catch (ex) {
        console.log(ex);
      }

      return 'done in main';
    },
  );
  ipcMain.handle(
    CHANNELS.UPDATE_KITCHEN_PRINTER_CONF,
    async (
      _event,
      req: {
        kitchenPrinterId: number;
        printer: {
          printerName: string;
          printerDisplayName: string;
          printerStatus: number;
          isDefault: number;
        };
      },
    ) => {
      await updateKitchenPrinterConnection(req);
    },
  );
  ipcMain.handle(
    CHANNELS.KITCHEN_PRINTING_BY_CATEGORY,
    async (
      _event,
      req: {
        orderId: number;
        employee: { id: string; name: string };
      },
    ) => {
      await kitchenPrintingByCategory(req);
    },
  );

  ipcMain.handle(CHANNELS.OPEN_CASH_DRAWER, async (event) => {
    const printerName = await getDefaultPrinterPort();

    if (printerName) {
      await openCashDrawer(printerName);
    }
  });

  ipcMain.handle(CHANNELS.ENABLE_KEYBOARD, async (event) => {
    const printerName = await openVirtualkeyBoard();
    return printerName;
  });
  ipcMain.handle(CHANNELS.SAVE_IMAGE, async (event, req: { imageUrl: any }) => {
    if (!req.imageUrl || !req.imageUrl.includes('FileName=')) {
      return 'skipped';
    }
    const fileNameMatch = req.imageUrl.match(/FileName=([^&]+)/);
    if (!fileNameMatch?.[1] || fileNameMatch[1] === '') {
      return 'skipped';
    }

    const RESOURCES_PATH = app.isPackaged
      ? path.join(process.resourcesPath, 'assets', 'storeLogo.png')
      : path.join(
          __dirname.split('src')[0].replace(/[\\\/]+$/, ''),
          'assets',
          'storeLogo.png',
        );
    return new Promise((resolve, reject) => {
      const protocol = req.imageUrl?.startsWith('https') ? https : http;

      protocol
        .get(req.imageUrl, (response) => {
          if (response.statusCode !== 200) {
            reject(`Failed to get '${req.imageUrl}' (${response.statusCode})`);
            return;
          }
          const file = fs.createWriteStream(RESOURCES_PATH);
          response.pipe(file);

          file.on('finish', () => {
            file.close();
            resolve('success');
          });
        })
        .on('error', (err) => {
          reject(err.message);
        });
    });
  });
  ipcMain.handle(CHANNELS.GET_LOCAL_URL, async (event, req) => {
    const url = await getURLForImage(req);
    return url;
  });
  ipcMain.handle(CHANNELS.GET_TONE_URL, async (event, req) => {
    const url = await getToneURL(req);
    return url;
  });
  ipcMain.handle(
    CHANNELS.GET_PRODUCT_IMAGE_URLS,
    async (_event, productIds: number[]) => {
      return getProductImageLocalUrls(productIds);
    },
  );
};

export default initializePrinterEvents;
