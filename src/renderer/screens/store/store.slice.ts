import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { PAYMENT_METHOD, STORE, TAX } from 'utils/types';
import { EmptyStoreState } from './store.helper';

/** Cart panel layout in ordering (Quick Access + cart UI). */
export type CartViewMode = 'expanded' | 'singleLine';

export interface IState {
  store: STORE;
  paymentMethods: PAYMENT_METHOD[];
  taxes: TAX[];
  tenantId: string;
  orderId: number;
  parkedId: number;
  noOfReprints: number;
  token: string | null;
  currency: string;
  employee: {
    name: string;
    id: string;
    role: string;
  };
  terminal: {
    id: number;
    name: string;
    code: string;
    isMaster: boolean;
  };
  internalSetting: {
    kickCashDrawer: boolean;
    defaultPrinter: boolean;
    autoPrintReceipt: boolean;
    kitchenPrinterPark: boolean;
    kitchenPrinterOrder: boolean;
    useKitchenPrinter: boolean;
    externalDelivery: boolean;
    defaultOrder: boolean;
    splitBill: boolean;
    customerDisplay: boolean;
    kitchenDisplay: boolean;
    virtualkeyBoard: boolean;
    customerLabelState: boolean;
    defaultPrints: number;
    enableLoyalty: boolean;
    labelPrint: boolean;
    adminAuthentication: boolean;
    byPassKitchenStatus: boolean;
    sendAdvanceOrderToKitchenAuto: boolean;
    /**
     * When enabled, advance-order bell repeats more often as the scheduled slot approaches
     * (pairs with advance orders / auto kitchen workflow).
     */
    advanceOrderBellUrgentRepeat: boolean;
    /** Within this many minutes of the slot, use urgent bell pattern (default 1). */
    advanceOrderBellUrgentWithinMinutes: number;
    /** Base bell plays per minute tick in the urgent window (scaled up as time runs out). */
    advanceOrderBellUrgentChimeCount: number;
    /** Cart list layout: expanded rows vs compact single-line rows. */
    cartView: CartViewMode;
    /** Use category/deal images as card backgrounds instead of theme colors. */
    useImagesForCategory: boolean;
    /** Enable payment gateway integration for card payments. Requires admin PIN to toggle. */
    usePaymentGateway: boolean;
  };
}

const initialState: IState = {
  store: EmptyStoreState,
  paymentMethods: [],
  taxes: [],
  tenantId: '',
  orderId: 1001,
  parkedId: 0,
  noOfReprints: 0,
  token: null,
  currency: '',
  employee: {
    name: '',
    id: '',
    role: '',
  },
  terminal: {
    id: 0,
    name: '',
    code: '',
    isMaster: false,
  },
  internalSetting: {
    kickCashDrawer: true,
    defaultPrinter: true,
    autoPrintReceipt: true,
    kitchenPrinterPark: true,
    kitchenPrinterOrder: true,
    useKitchenPrinter: true,
    externalDelivery: true,
    defaultOrder: true,
    splitBill: true,
    customerDisplay: false,
    kitchenDisplay: true,
    virtualkeyBoard: false,
    customerLabelState: false,
    defaultPrints: 1,
    enableLoyalty: false,
    labelPrint: false,
    adminAuthentication: true,
    byPassKitchenStatus: false,
    sendAdvanceOrderToKitchenAuto: false,
    advanceOrderBellUrgentRepeat: false,
    advanceOrderBellUrgentWithinMinutes: 1,
    advanceOrderBellUrgentChimeCount: 3,
    cartView: 'expanded',
    useImagesForCategory: true,
    usePaymentGateway: false,
  },
};

const storeSlice = createSlice({
  name: 'storeReducer',
  initialState,
  reducers: {
    setStore: (state: IState, action) => {
      state.store = action.payload;
    },
    setTenant: (state: IState, action) => {
      state.tenantId = action.payload;
    },
    setPaymentMethods: (state: IState, action) => {
      state.paymentMethods = action.payload;
    },
    setTaxes: (state: IState, action) => {
      state.taxes = action.payload;
    },
    setToken: (state: IState, action) => {
      state.token = action.payload;
    },
    setTerminal: (state: IState, action) => {
      state.terminal = action.payload;
    },
    setEmployee: (state: IState, action) => {
      state.employee = action.payload;
    },
    setOrderId: (state: IState, action) => {
      state.orderId = action.payload;
    },
    setParkedOrderId: (state: IState, action) => {
      state.parkedId = action.payload;
    },
    setNoOfReprints: (state: IState, action) => {
      state.noOfReprints = action.payload;
    },
    setInternalSettings: (state: IState, action) => {
      state.internalSetting = {
        ...state.internalSetting,
        [action.payload]:
          !state.internalSetting[
            action.payload as keyof typeof state.internalSetting
          ],
      };
    },
    setDefaultPrints: (state: IState, action) => {
      state.internalSetting.defaultPrints = action.payload || 1;
    },
    setCartView: (state: IState, action: PayloadAction<CartViewMode>) => {
      state.internalSetting.cartView = action.payload;
    },
    setInternalSettingPartial: (
      state: IState,
      action: PayloadAction<Partial<IState['internalSetting']>>,
    ) => {
      state.internalSetting = {
        ...state.internalSetting,
        ...action.payload,
      };
    },
    seedInternalSettings: (state: IState, action) => {
      state.internalSetting = {
        ...initialState.internalSetting,
        ...action.payload,
      };
    },
    setCurrency: (state: IState, action) => {
      state.currency = action.payload;
    },
    resetStore: (state: IState) => {
      state.store = EmptyStoreState;
      state.paymentMethods = [];
      state.taxes = [];
      state.tenantId = '';
      state.token = null;
      state.employee = {
        name: '',
        id: '',
        role: '',
      };
    },
  },
});

export const {
  setStore,
  setPaymentMethods,
  setTaxes,
  setTenant,
  setToken,
  resetStore,
  setTerminal,
  setEmployee,
  setOrderId,
  setParkedOrderId,
  setInternalSettings,
  seedInternalSettings,
  setCartView,
  setDefaultPrints,
  setCurrency,
  setNoOfReprints,
  setInternalSettingPartial,
} = storeSlice.actions;
export const storeReducer = storeSlice.reducer;
