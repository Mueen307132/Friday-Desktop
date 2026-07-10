import { app, ipcMain } from 'electron';
import path from 'path';
import fs from 'fs';
import getMAC from 'getmac';
import { networkInterfaces } from 'os';
import { createSocket } from 'dgram';

import { INSERT_ORDER_MAIN } from 'main/util';
import CHANNELS from '../../utils/Channels';
import syncMenuMethod, {
  syncLoyaltySettings,
  syncProductsMethod,
  syncModifiersMethod,
  syncVariantOptionsMethod,
  syncStoreLimitDiscountsMethod,
  syncStoreDealsMethod,
} from '../Database/helper/menu.helper';
import { downloadProductImages } from '../Database/helper/productImages.helper';
import { SQLiteDatabase } from '../Database/types';
import { sqLiteClient } from '../Database';
import setup from '../Database/dbSetup';
import {
  insertOrder,
  updateReprintCount,
} from '../Database/Services/order.service';
import { OrderService } from '../../main/MasterSlaveServer/services';
import startServer, { stopServer } from '../MasterSlaveServer/server';
import { pgGetTerminals } from '../Database/helper/paymentGateway.helper';

const initializeEvents = () => {
  ipcMain.handle(CHANNELS.SETUP_DB, async () => {
    const DB_FILE_PATH = app.isPackaged
      ? path.join(process.resourcesPath, `frirdayPos.db`)
      : path.join(__dirname, `../../fridayPos.db`);

    return setup(DB_FILE_PATH);
  });
  ipcMain.handle(CHANNELS.GET_APP_VERSION, async () => {
    return app.getVersion();
  });
  ipcMain.handle(CHANNELS.QUIT_APP, async () => {
    app.quit();
  });
  ipcMain.handle(
    CHANNELS.INSERT_MENU,
    async (_event, data): Promise<boolean> => {
      const value = await syncMenuMethod(data);
      downloadProductImages(data?.products ?? []).catch(() => {});
      return value;
    },
  );
  ipcMain.handle(
    CHANNELS.INSERT_PRODUCTS,
    async (
      _event,
      data: { products: any[]; clearFirst?: boolean },
    ): Promise<boolean> => {
      const value = await syncProductsMethod(
        { products: data.products },
        { clearFirst: data.clearFirst !== false },
      );
      downloadProductImages(data.products ?? []).catch(() => {});
      return value;
    },
  );
  ipcMain.handle(
    CHANNELS.INSERT_MODIFIERS,
    async (_event, data: any): Promise<boolean> => {
      const value = await syncModifiersMethod(data);
      return value;
    },
  );
  ipcMain.handle(
    CHANNELS.INSERT_VARIANT_OPTIONS,
    async (_event, data: any): Promise<boolean> => {
      const value = await syncVariantOptionsMethod(data);
      return value;
    },
  );
  ipcMain.handle(
    CHANNELS.INSERT_DISCOUNTS,
    async (_event, data: any): Promise<boolean> => {
      const value = await syncStoreLimitDiscountsMethod(data);
      return value;
    },
  );
  ipcMain.handle(
    CHANNELS.INSERT_DEALS,
    async (_event, data: any): Promise<boolean> => {
      const value = await syncStoreDealsMethod(data);
      return value;
    },
  );
  ipcMain.handle(
    CHANNELS.EXECUTE_COMMAND,
    async (
      _event,
      {
        sql,
        args = [],
        type = 'all',
      }: { sql: string; args: any[]; type?: 'get' | 'all' },
    ): Promise<any> => {
      const db = sqLiteClient.dB as SQLiteDatabase;

      if (type === 'all') {
        const result = await db.all(sql, args);
        return result;
      }
      const result = await db.get(sql, args);
      return result;
    },
  );
  ipcMain.handle(
    CHANNELS.INSERT_ORDER,
    async (
      _event,
      {
        order,
        orderPayment,
        orderProducts,
        orderCustomer = null,
      }: INSERT_ORDER_MAIN,
    ): Promise<any> => {
      const result = await OrderService.createOrderCaller(
        order,
        orderPayment,
        orderProducts,
        orderCustomer,
      );
      return result;
    },
  );
  ipcMain.handle(CHANNELS.GET_MAC_ADDRESS, async () => {
    const MAC_ADDRESS = getMAC();
    return MAC_ADDRESS;
  });
  ipcMain.handle(CHANNELS.STOP_SERVER, async () => {
    stopServer();
  });

  ipcMain.handle(CHANNELS.GET_IP, async () => {
    // Connect a UDP socket to an external address — no data is sent, but the OS
    // routing table picks the active interface, giving us the correct local IP.
    const activeIP = await new Promise<string>((resolve) => {
      const socket = createSocket('udp4');
      socket.connect(80, '8.8.8.8', () => {
        const { address } = socket.address() as { address: string };
        socket.close();
        resolve(address);
      });
      socket.on('error', () => {
        socket.close();
        resolve('');
      });
    });

    // Fall back to collecting all non-internal IPv4s if the socket trick fails.
    if (activeIP) return [activeIP];
    const nets = networkInterfaces();
    const results: string[] = [];
    for (const name of Object.keys(nets)) {
      for (const net of nets[name]) {
        const familyV4Value = typeof net.family === 'string' ? 'IPv4' : 4;
        if (net.family === familyV4Value && !net.internal) {
          results.push(net.address);
        }
      }
    }
    return results;
  });

  ipcMain.handle(CHANNELS.GET_PROMOTIONS, async () => {
    const RESOURCES_PATH = app.isPackaged
      ? path.join(process.resourcesPath, 'assets')
      : path.join(app.getAppPath(), '/assets');
    const promotionsPath = path.join(RESOURCES_PATH, 'promotions');

    if (!fs.existsSync(promotionsPath)) return [];
    const imageExts = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'];
    return fs
      .readdirSync(promotionsPath)
      .filter((f) => imageExts.includes(path.extname(f).toLowerCase()))
      .map((f) => {
        const buf = fs.readFileSync(path.join(promotionsPath, f));
        const ext = path.extname(f).toLowerCase().replace('.', '');
        const mime = ext === 'jpg' ? 'jpeg' : ext;
        return `data:image/${mime};base64,${buf.toString('base64')}`;
      });
  });

  ipcMain.on(CHANNELS.REFRESH, async (event, data) => {
    event.reply(CHANNELS.REFRESH, data);
  });
  ipcMain.handle(CHANNELS.UPDATE_REPRINT_COUNT, async (_event, data) => {
    updateReprintCount(data);
  });
  ipcMain.handle(
    CHANNELS.INSERT_LOYALTY,
    async (_event, data): Promise<boolean> => {
      const value = await syncLoyaltySettings(data);
      return value;
    },
  );

  // ── Payment Gateway ─────────────────────────────────────────────────────────
  ipcMain.handle(CHANNELS.PG_GET_TERMINALS, async (_event, storeId: number) => {
    return pgGetTerminals(storeId);
  });
  // ───────────────────────────────────────────────────────────────────────────
};

export default initializeEvents;
