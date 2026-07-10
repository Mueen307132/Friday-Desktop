import {
  KITCHEN_PRINTER,
  KITCHEN_PRINTER_CATEGORY,
} from 'utils/types/KitchenPrinter';
import { app, BrowserWindow } from 'electron';
import {
  ORDER,
  ORDER_ENTITY,
  ORDER_PREPARATION_STATUS,
  ORDER_TPYE_INTERNAL,
  OrderProduct,
  OrderProductModifier,
} from '../../../utils/types';
import { sqLiteClient } from '..';
import { SQLiteDatabase } from '../types';
import InsertInTransaction from '../Generics';
import { fetchSingleOrder } from './order.service';
import getKitchenPrintTemplate from '../helper/kitchenPrint';
import path from 'path';
import fs from 'fs';
import sound from 'sound-play';

type PRODUCT_TYPE = OrderProduct & {
  totalCount: number;
  modifiers: OrderProductModifier[];
  name: string;
  id: number;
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

export async function printComponent(url: string, printer: string) {
  const win = new BrowserWindow({ show: false, autoHideMenuBar: true });

  win.loadURL(url);
  await win.webContents.getPrintersAsync();
  win.webContents.on('did-finish-load', () => {
    win.webContents.print(
      { ...printOptions, deviceName: printer },
      (success, failureReason) => {
        if (!success) console.log(failureReason);
        return failureReason;
      },
    );
  });
}

function segregateDataByCategory(data: PRODUCT_TYPE[]) {
  return data.reduce(
    (acc: { [key: string]: PRODUCT_TYPE[] }, obj: PRODUCT_TYPE) => {
      const { category, totalCount } = obj;

      if (totalCount !== 0) {
        if (!acc[category.id]) {
          acc[category.id] = [];
        }
        acc[category.id].push(obj);
      }
      return acc;
    },
    {},
  );
}

const insertPrinters = async (printers: KITCHEN_PRINTER[]): Promise<any> => {
  try {
    const db = sqLiteClient.dB as SQLiteDatabase;

    // Fetch existing printers
    const existingPrinters = await db?.all<KITCHEN_PRINTER[]>(
      `SELECT * FROM KitchenPrinter`,
    );

    // Identify printers to delete
    const printerIds = printers.map((printer) => printer.id);
    const printersToDelete = existingPrinters.filter(
      (printer) => !printerIds.includes(printer.id),
    );

    // Delete old printers and their categories
    for (const printer of printersToDelete) {
      await db?.run(
        `DELETE FROM KitchenPrinterCategory WHERE kitchenPrinterId = ?`,
        [printer.id],
      );
      await db?.run(`DELETE FROM KitchenPrinter WHERE id = ?`, [printer.id]);
    }

    // Insert or update printers and categories
    for (const printer of printers) {
      const existingPrinter = existingPrinters.find((p) => p.id === printer.id);

      if (existingPrinter) {
        // Update existing printer
        await db?.run(
          `UPDATE KitchenPrinter SET name = ?, description = ? WHERE id = ?`,
          [printer.name, printer.description, printer.id],
        );
      } else {
        // Insert new printer
        await InsertInTransaction(
          db,
          {
            id: printer.id,
            name: printer.name,
            description: printer.description,
          },
          'KitchenPrinter',
        );
      }

      // Fetch existing categories for this printer
      const existingCategories = await db?.all<KITCHEN_PRINTER_CATEGORY[]>(
        `SELECT * FROM KitchenPrinterCategory WHERE kitchenPrinterId = ?`,
        [printer.id],
      );

      const categoryIds = printer.categories.map((cat) => cat.id);
      const categoriesToDelete = existingCategories.filter(
        (cat) => !categoryIds.includes(cat.id),
      );

      // Delete old categories
      for (const category of categoriesToDelete) {
        await db?.run(`DELETE FROM KitchenPrinterCategory WHERE id = ?`, [
          category.id,
        ]);
      }

      // Insert new categories
      for (const category of printer.categories) {
        const existingCategory = existingCategories.find(
          (cat) => cat.id === category.id,
        );

        if (!existingCategory) {
          await InsertInTransaction(db, category, 'KitchenPrinterCategory');
        }
      }
    }

    // Commit Transaction
    return true;
  } catch (ex) {
    throw new Error(`SQLiteClient: ${ex}`);
  }
};

export const updateKitchenPrinterConnection = async ({
  kitchenPrinterId,
  printer,
}: {
  kitchenPrinterId: number;
  printer: {
    printerName: string;
    printerDisplayName: string;
    printerStatus: number;
    isDefault: number;
  };
}): Promise<any> => {
  try {
    const db = sqLiteClient.dB as SQLiteDatabase;

    const upadateQuery = `
      UPDATE KitchenPrinter
      SET
        printerName=?,
        printerDisplayName=?,
        printerStatus=?,
        isDefault=?
      WHERE id=?`;

    await db.run(upadateQuery, [...Object.values(printer), kitchenPrinterId]);

    // Commit Transaction
    return true;
  } catch (ex) {
    throw new Error(`SQLiteClient: ${ex}`);
  }
};

export const kitchenPrintingByCategory = async ({
  orderId,
  employee,
  parkItems = [],
  customer,
}: {
  orderId: number;
  employee: {
    id: string;
    name: string;
  };
  parkItems?: any;
  customer?: any;
  kitchenPrintersList?: any[];
  order?: any;
}) => {
  const order = (await fetchSingleOrder({ orderId: orderId })) as ORDER;

  const orderEntity: ORDER_ENTITY = {
    orderId: '',
    source: order.source,
    code: order.code,
    type: order.type,
    pickupTime: order.pickupTime,
    storeId: order.storeId,
    storeName: '',
    date: order.date,
    notes: order.notes,
    customerPhone: order.customerPhone,
    chargesValue: order.chargesValue,
    chargesRate: order.chargesRate,
    totalCharges: order.totalCharges,
    guestUserOrder: 0,
    isSplitOrder: order.isSplitOrder ? 1 : 0,
    isTaxAuthority: order.isTaxAuthority ? 1 : 0,
    noOfRePrints: order.noOfRePrints,
    isRefunded: order.isRefunded ? 1 : 0,
    refundedAmount: order.refundedAmount,
    shiftId: order.shiftId,
    terminalId: order.terminalId,
    terminalName: order.terminalName,
    employeeId: order.employeeId,
    employeeName: order.employeeName,
    tenantId: order.tenantId,
    orderPreparationStatus: ORDER_PREPARATION_STATUS.NEW_ORDER,
    status: ORDER_TPYE_INTERNAL.confirmOrder,
    isSynced: 0,
    isPaid: 0,
    externalId: order.externalId,
    salesOrderId: '',
    reason: '',
    isOrderRefunded: 0,
    parkOrderAsComplete: 0,
    orderSourceId: order.orderSourceId,
    orderSourceName: order.orderSourceName,
  };

  const products = order?.orderProducts.map((prod: any) => {
    const internalId = prod.internalId;
    const parkedItem = parkItems.find(
      (parked: any) => parked.internalId === internalId,
    );
    const totalCount = prod.quantity - (parkedItem ? parkedItem.quantity : 0);
    return {
      ...prod,
      totalCount,
      modifiers: prod.orderProductModifiers,
      name: prod?.productName,
      id: prod?.productId,
    };
  });
  parkItems.forEach((parkedItem: any) => {
    const existsInOrder = order?.orderProducts.some(
      (prod: any) => prod.internalId === parkedItem.internalId,
    );

    if (!existsInOrder) {
      products.push({
        ...parkedItem,
        totalCount: -parkedItem.quantity,
        id: parkedItem.productId,
        productVariantName: parkedItem.variant?.name || '',
        categoryName: parkedItem.category.name,
      });
    }
  });
  const productsByCategories = segregateDataByCategory(products);
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const kitchenPrintersList = await dB.all(
    'Select *, KitchenPrinter.id as printerId from KitchenPrinter LEFT JOIN KitchenPrinterCategory ON KitchenPrinter.id=KitchenPrinterCategory.kitchenPrinterId WHERE KitchenPrinter.printerName!=?',
    [''],
  );

  if (kitchenPrintersList?.length) {
    // Group products by printer
    const productsByPrinter: Record<string, any[]> = {};

    Object.keys(productsByCategories).forEach((category) => {
      const printersForCategory = kitchenPrintersList?.filter(
        (printer: any) => printer.categoryId.toString() === category,
      );

      printersForCategory.forEach((printer: any) => {
        if (!productsByPrinter[printer.printerName]) {
          productsByPrinter[printer.printerName] = [];
        }
        productsByPrinter[printer.printerName].push(
          ...productsByCategories[category],
        );
      });
    });
    // Iterate over printers and print
    for (const [printerName, products] of Object.entries(productsByPrinter)) {
      const template = getKitchenPrintTemplate({
        products,
        order: {
          ...orderEntity,
          id: orderId,
          customerName: customer?.firstName
            ? customer?.firstName + ' ' + customer?.lastName
            : '',
        } as ORDER_ENTITY & {
          id: number;
          customerName: string;
        },
        employee,
      });

      const url = `data:text/html;UTF-8,${Buffer.from(template).toString('utf8')}`;
      await printComponent(url, printerName);
    }
  }
};

const PRODUCT_IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'gif'] as const;
const PRODUCT_IMAGE_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
};

export const getURLForImage = async (req: any) => {
  try {
    const assetsRoot = app.isPackaged
      ? path.join(process.resourcesPath, 'assets')
      : path.join(__dirname.split('src')[0].replace(/[\\\/]+$/, ''), 'assets');

    if (req.type === 'product') {
      const productId = req.id;
      const dir = path.join(assetsRoot, 'productImages');
      for (const ext of PRODUCT_IMAGE_EXTS) {
        const filePath = path.join(dir, `${productId}.${ext}`);
        if (fs.existsSync(filePath)) {
          const base64Image = fs.readFileSync(filePath).toString('base64');
          return `data:${PRODUCT_IMAGE_MIME[ext]};base64,${base64Image}`;
        }
      }
      return '';
    }

    let filename = '';
    switch (req.type) {
      case 'PRA':
        filename = 'PRA.webp';
        break;
      case 'SRB':
        filename = 'SRB.png';
        break;
      case 'AJK':
        filename = 'AJK.jpeg';
        break;
      case 'FBR':
        filename = 'FBR.png';
        break;
      case 'logo':
        filename = 'storeLogo.png';
        break;
      default:
        throw new Error('Unsupported type');
    }

    const imageData = fs.readFileSync(path.join(assetsRoot, filename));
    const base64Image = imageData.toString('base64');
    return `data:image/png;base64,${base64Image}`;
  } catch (error) {
    console.error('Error getting image URL:', error);
    return '';
  }
};
export const getToneURL = async (req: any) => {
  try {
    const RESOURCES_PATH = app.isPackaged
      ? path.join(process.resourcesPath, 'assets', 'tone.wav')
      : path.join(
          __dirname.split('src')[0].replace(/[\\\/]+$/, ''),
          'assets',
          'tone.wav',
        );

    return RESOURCES_PATH;
  } catch (error) {
    console.error('Error getting image URL:', error);
    return '';
  }
};

export const ringToneForOrder = () => {
  const songFilePath = app.isPackaged
    ? path.join(process.resourcesPath, 'assets', 'bell.mp3')
    : path.join(__dirname, '../../../../assets', 'bell.mp3');
  sound.play(songFilePath);
};
export default insertPrinters;
