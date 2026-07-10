import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron';
import CHANNELS from 'utils/Channels';
import { Employee, ORDER, TERMINAL_CONFIG } from 'utils/types';
import { KITCHEN_PRINTER } from 'utils/types/KitchenPrinter';
import { INSERT_ORDER_MAIN } from './util';

export type Channels = (typeof CHANNELS)[keyof typeof CHANNELS];

const electronHandler = {
  ipcRenderer: {
    sendMessage(channel: Channels, ...args: unknown[]) {
      ipcRenderer.send(channel, ...args);
    },
    on(channel: Channels, func: (...args: unknown[]) => void) {
      const subscription = (_event: IpcRendererEvent, ...args: unknown[]) =>
        func(...args);
      ipcRenderer.on(channel, subscription);

      return () => {
        ipcRenderer.removeListener(channel, subscription);
      };
    },
    once(channel: Channels, func: (...args: unknown[]) => void) {
      ipcRenderer.once(channel, (_event, ...args) => func(...args));
    },
    removeAllListeners(channel: string) {
      ipcRenderer.removeAllListeners(channel);
    },
  },
  getAppVersion: () => ipcRenderer.invoke(CHANNELS.GET_APP_VERSION),
  setupDb: () => ipcRenderer.invoke(CHANNELS.SETUP_DB),
  quitApp: () => ipcRenderer.invoke(CHANNELS.QUIT_APP),
  insertMenu: (req: any) => ipcRenderer.invoke(CHANNELS.INSERT_MENU, req),
  insertProducts: (req: { products: any[]; clearFirst?: boolean }) =>
    ipcRenderer.invoke(CHANNELS.INSERT_PRODUCTS, req),
  insertModifiers: (req: any) =>
    ipcRenderer.invoke(CHANNELS.INSERT_MODIFIERS, req),
  insertVariantOptions: (req: any) =>
    ipcRenderer.invoke(CHANNELS.INSERT_VARIANT_OPTIONS, req),
  insertDiscounts: (req: any) =>
    ipcRenderer.invoke(CHANNELS.INSERT_DISCOUNTS, req),
  insertDeals: (req: any) => ipcRenderer.invoke(CHANNELS.INSERT_DEALS, req),
  insertLoyalty: (req: any) => ipcRenderer.invoke(CHANNELS.INSERT_LOYALTY, req),
  removeAllStorage: () => ipcRenderer.invoke(CHANNELS.REMOVE_STORAGE),
  getLocalURL: (req: any) => ipcRenderer.invoke(CHANNELS.GET_LOCAL_URL, req),
  getToneURL: (req: any) => ipcRenderer.invoke(CHANNELS.GET_TONE_URL, req),

  saveImage: (req: any) => ipcRenderer.invoke(CHANNELS.SAVE_IMAGE, req),
  getProductImageUrls: (productIds: number[]) =>
    ipcRenderer.invoke(CHANNELS.GET_PRODUCT_IMAGE_URLS, productIds),
  insertOrder: (req: INSERT_ORDER_MAIN) =>
    ipcRenderer.invoke(CHANNELS.INSERT_ORDER, req),
  insertEmployees: (req: Employee[]) =>
    ipcRenderer.invoke(CHANNELS.INSERT_EMPLOYEES, req),
  verifyEmployee: (pin: string) =>
    ipcRenderer.invoke(CHANNELS.VERIFY_EMPLOYEE, pin),
  executeCommand: (param: {
    sql: string;
    args: any[];
    type?: 'get' | 'all';
  }): Promise<any> => ipcRenderer.invoke(CHANNELS.EXECUTE_COMMAND, param),
  getMacAddress: () => ipcRenderer.invoke(CHANNELS.GET_MAC_ADDRESS),
  getIpAddress: () => ipcRenderer.invoke(CHANNELS.GET_IP),
  setIntoStorage: (req: { key: string; value: any }) =>
    ipcRenderer.invoke(CHANNELS.SET_INTO_STORAGE, req),
  getFromStorage: (key: string) =>
    ipcRenderer.invoke(CHANNELS.GET_FROM_STORAGE, key),
  getOrdesCountByPrepStatus: (statusObj: {
    type: number;
    prepStatus: number;
  }) =>
    ipcRenderer.invoke(CHANNELS.FETCH_ORDER_COUNT_BY_PREP_STATUS, statusObj),
  getOrderListing: (statusObj: { type: number; prepStatus: number }) =>
    ipcRenderer.invoke(CHANNELS.FETCH_ORDER_LISTING, statusObj),
  updateOrdersPrepStatus: (obj: { ids: number[]; prepStatus: number }) =>
    ipcRenderer.invoke(CHANNELS.UPDATE_ORDER_PREP_STATUS, obj),
  printComponent: async (url: string, callback: (res: any) => void) => {
    const response = await ipcRenderer.invoke(CHANNELS.PRINT_COMPONENT, url);
    callback(response);
  },

  printKitchen: async (
    url: string,
    deviceName: string,
    callback: (res: any) => void,
  ) => {
    const response = await ipcRenderer.invoke(CHANNELS.PRINT_KITCHEN, {
      url,
      deviceName,
    });
    callback(response);
  },
  getValidProductDiscount: async (prodId: number) =>
    ipcRenderer.invoke(CHANNELS.GET_VALID_PRODUCT_LEVEL_DISCOUNT, prodId),
  getValidOrderDiscount: async () =>
    ipcRenderer.invoke(CHANNELS.GET_VALID_ORDER_LEVEL_DISCOUNT),
  getValidVoucherDiscount: async () =>
    ipcRenderer.invoke(CHANNELS.GET_VALID_VOUCHER_LEVEL_DISCOUNTS),
  getValidPOSLimitDiscount: async (role: string) =>
    ipcRenderer.invoke(CHANNELS.GET_VALID_POS_LIMIT_DISCOUNTS, role),
  syncOrders: async () => ipcRenderer.invoke(CHANNELS.SYNC_ORDERS),
  shiftStart: async (req: { employeeId: string; openingBalance: number }) =>
    ipcRenderer.invoke(CHANNELS.SHIFT_START, req),
  shiftClose: async (req: {
    expectedAmount: number;
    actualAmount: number;
    terminalConfigs?: TERMINAL_CONFIG[];
  }) => ipcRenderer.invoke(CHANNELS.SHIFT_CLOSE, req),
  clockIn: async (employee: {
    empId: string;
    role: string;
    name: string;
    pin: string;
  }) => ipcRenderer.invoke(CHANNELS.CLOCK_IN, employee),
  clockOut: async (employee: { empId: string; pin: string }) =>
    ipcRenderer.invoke(CHANNELS.CLOCK_OUT, employee),
  employeeCount: async () => ipcRenderer.invoke(CHANNELS.EMPLOYEES_COUNT),
  fetchSingleOrder: async (id: number): Promise<ORDER> =>
    ipcRenderer.invoke(CHANNELS.FETCH_SINGLE_ORDER_BY_ID, id),
  fetchSingleRefundOrder: async (id: number): Promise<ORDER> =>
    ipcRenderer.invoke(CHANNELS.FETCH_SINGLE_REFUND_ORDER_BY_ID, id),
  deleteSingleOrder: async (id: number) =>
    ipcRenderer.invoke(CHANNELS.DELETE_SINGLE_ORDER_BY_ID, id),
  updateReprintCount: async (id: number) =>
    ipcRenderer.invoke(CHANNELS.UPDATE_REPRINT_COUNT, id),
  updatePayment: async (req: {
    orderId: number;
    paymentMethodId: number;
    paymentMethodName: string;
    paymentMethodType: number;
    changedAmount: number;
    paidAmount: number;
    terminalConfig?: TERMINAL_CONFIG;
    gatewayPaymentAmount?: number;
  }): Promise<void> =>
    ipcRenderer.invoke(CHANNELS.UPDATE_PAYMENT_FOR_UNPAID, req),
  updateOrderCode: () => {
    ipcRenderer.invoke(CHANNELS.UPDATE_ORDER_CODE_IN_SHIFT);
  },
  updateOrderRefundStatus: (req: { orderId: number; productIds: number[] }) =>
    ipcRenderer.invoke(CHANNELS.UPDATE_ORDER_REFUNDED_STATUS, req),
  updateParkOrderAsComplete: (orderId: number) =>
    ipcRenderer.invoke(CHANNELS.UPDATE_PARK_MARK_AS_COMPLETE, orderId),
  getPrintersList: () => ipcRenderer.invoke(CHANNELS.GET_PRINTERS_LISTING),
  testPrint: async (req: { url: string; printer: string }) =>
    ipcRenderer.invoke(CHANNELS.TEST_PRINT, req),
  insertKitchenPrinter: (kitchenPrintes: KITCHEN_PRINTER[]) =>
    ipcRenderer.invoke(CHANNELS.ADD_KITCHEN_PRINTERS, kitchenPrintes),
  updateKitchenPrinterConf: (req: {
    kitchenPrinterId: number;
    printer: {
      printerName: string;
      printerDisplayName: string;
      printerStatus: number;
      isDefault: number;
    };
  }) => ipcRenderer.invoke(CHANNELS.UPDATE_KITCHEN_PRINTER_CONF, req),
  kitchenPrintingByCategory: (req: {
    orderId: number;
    employee: { id: string; name: string };
  }) => ipcRenderer.invoke(CHANNELS.KITCHEN_PRINTING_BY_CATEGORY, req),
  createCDSScreen: () => ipcRenderer.invoke(CHANNELS.CREATE_CDS_SCREEN),
  closeCDSScreen: () => ipcRenderer.invoke(CHANNELS.CLOSE_CDS_SCREEN),
  emptyTables: () => ipcRenderer.invoke(CHANNELS.EMPTY_TABLES),
  stopServer: () => ipcRenderer.invoke(CHANNELS.STOP_SERVER),
  getPromotions: (): Promise<string[]> =>
    ipcRenderer.invoke(CHANNELS.GET_PROMOTIONS),

  openCashDrawer: () => ipcRenderer.invoke(CHANNELS.OPEN_CASH_DRAWER),
  enableKeyboard: () => ipcRenderer.invoke(CHANNELS.ENABLE_KEYBOARD),
  showAlert: (message: string) =>
    ipcRenderer.invoke(CHANNELS.SHOW_ALERT, message),
  setTaxInvoiceNumer: (req: { orderId: number; invoiceNumber: string }) =>
    ipcRenderer.invoke(CHANNELS.SET_TAX_INVOICE, req),
  seedCustomers: (req: any) => ipcRenderer.invoke(CHANNELS.SEED_CUSTOMERS, req),
  searchCustomerByName: (req: any) =>
    ipcRenderer.invoke(CHANNELS.SEARCH_CUSTOMER_BY_NAME, req),
  getCustomers: () => ipcRenderer.invoke(CHANNELS.GET_CUSTOMERS),
  getFullScreen: () =>
    ipcRenderer.invoke(CHANNELS.WINDOW_GET_FULL_SCREEN) as Promise<boolean>,
  toggleFullScreen: () =>
    ipcRenderer.invoke(CHANNELS.WINDOW_TOGGLE_FULL_SCREEN) as Promise<boolean>,
  onFullScreenChange: (callback: (isFullScreen: boolean) => void) => {
    const handler = (_event: IpcRendererEvent, flag: boolean) => {
      callback(flag);
    };
    ipcRenderer.on(CHANNELS.FULL_SCREEN_CHANGED as Channels, handler);
    return () => {
      ipcRenderer.removeListener(
        CHANNELS.FULL_SCREEN_CHANGED as Channels,
        handler,
      );
    };
  },

  // ── Payment Gateway ─────────────────────────────────────────────────────────
  pgGetTerminals: (storeId: number) =>
    ipcRenderer.invoke(CHANNELS.PG_GET_TERMINALS, storeId),
  // ───────────────────────────────────────────────────────────────────────────

  // ── Caller ID (AD101 hardware) ───────────────────────────────────────────────
  initCallerID: (): Promise<{ success: boolean; error?: string }> =>
    ipcRenderer.invoke(CHANNELS.CALLER_ID_INIT),

  getLastCallerId: (): Promise<string | null> =>
    ipcRenderer.invoke(CHANNELS.CALLER_ID_GET_LAST),

  onIncomingCall: (
    callback: (data: {
      callerId: string;
      callerName: string;
      callTime: string;
      line: number;
    }) => void,
  ) => {
    const handler = (_event: IpcRendererEvent, data: any) => callback(data);
    ipcRenderer.on(CHANNELS.CALLER_ID_INCOMING as Channels, handler);
    return () =>
      ipcRenderer.removeListener(
        CHANNELS.CALLER_ID_INCOMING as Channels,
        handler,
      );
  },

  searchCustomerByPhone: (phone: string): Promise<any> =>
    ipcRenderer.invoke(CHANNELS.SEARCH_CUSTOMER_BY_PHONE, phone),
  // ───────────────────────────────────────────────────────────────────────────
};
contextBridge.exposeInMainWorld('env', {
  taxInvoice: process.env.TAX_INVOICE,
  taxEntity: process.env.TAX_ENTITY,
  taxMode: process.env.TAX_MODE,
  posId: process.env.POS_ID_UNIQUE,
  ntn: process.env.NTN,
  token: process.env.TOKEN,
  language: process.env.LAN,
});

contextBridge.exposeInMainWorld('app', electronHandler);

export type ElectronHandler = typeof electronHandler;
