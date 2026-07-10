import { configureStore, combineReducers } from '@reduxjs/toolkit';
import { terminalLoginApi } from 'renderer/screens/auth/auth.api';
import { cartReducer } from 'renderer/screens/cart/cart.slice';
import { addressApi } from 'renderer/screens/customer/address.api';
import { customerApi } from 'renderer/screens/customer/customer.api';
import { customerReducer } from 'renderer/screens/customer/customer.slice';
import { employeeApi } from 'renderer/screens/profile/employee.api';
import { menuApi } from 'renderer/screens/menu/menu.api';
import { menuReducer } from 'renderer/screens/menu/menu.slice';
import { orderReducer } from 'renderer/screens/order/order.slice';
import { storeApi } from 'renderer/screens/store/store.api';
import { storeReducer } from 'renderer/screens/store/store.slice';
import { employeeReducer } from 'renderer/screens/profile/employee.slice';
import { shiftReducer } from 'renderer/screens/shifts/shift.slice';
import { cartApi } from 'renderer/screens/cart/cart.api';
import { historyReducer } from 'renderer/screens/history/history.slice';

// master-slave
import { menuMasterSlaveApi } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';

import { orderMasterSlaveApi } from 'renderer/hooks/masterSlaveHooksSlices/order/order.api';
import { employeeMasterSlaveApi } from 'renderer/hooks/masterSlaveHooksSlices/employee/employee.api';
import { customerMasterSlaveApi } from 'renderer/hooks/masterSlaveHooksSlices/customer/customer.api';
import { printMasterSlaveApi } from 'renderer/hooks/masterSlaveHooksSlices/printer/printer.api';
import { reportsMasterSlaveApi } from 'renderer/hooks/masterSlaveHooksSlices/reports/reports.api';
import { discountMasterSlaveApi } from 'renderer/hooks/masterSlaveHooksSlices/discount/discount.api';
import { cashExpenseMasterSlaveApi } from 'renderer/hooks/masterSlaveHooksSlices/cashExpense/cashExpense.api';
import { loyaltyApi } from 'renderer/screens/loyalty/loyalty.api';
import { loyaltySettingMasterSlaveApi } from 'renderer/hooks/masterSlaveHooksSlices/loyaltySettings/loyaltySetting.api';
import { orderApi } from 'renderer/screens/order/order.api';
import { paymentTerminalApi } from 'renderer/hooks/masterSlaveHooksSlices/paymentTerminal/paymentTerminal.api';
import { paymentGatewayReducer } from 'renderer/screens/paymentGateway/paymentGateway.slice';

const combinedReducers = combineReducers({
  menu: menuReducer,
  store: storeReducer,
  cart: cartReducer,
  customer: customerReducer,
  order: orderReducer,
  employee: employeeReducer,
  shift: shiftReducer,
  history: historyReducer,
  [menuApi.reducerPath]: menuApi.reducer,
  [customerApi.reducerPath]: customerApi.reducer,
  [terminalLoginApi.reducerPath]: terminalLoginApi.reducer,
  [storeApi.reducerPath]: storeApi.reducer,
  [addressApi.reducerPath]: addressApi.reducer,
  [employeeApi.reducerPath]: employeeApi.reducer,
  [cartApi.reducerPath]: cartApi.reducer,
  [menuMasterSlaveApi.reducerPath]: menuMasterSlaveApi.reducer,
  [orderMasterSlaveApi.reducerPath]: orderMasterSlaveApi.reducer,
  [employeeMasterSlaveApi.reducerPath]: employeeMasterSlaveApi.reducer,
  [customerMasterSlaveApi.reducerPath]: customerMasterSlaveApi.reducer,
  [printMasterSlaveApi.reducerPath]: printMasterSlaveApi.reducer,
  [reportsMasterSlaveApi.reducerPath]: reportsMasterSlaveApi.reducer,
  [discountMasterSlaveApi.reducerPath]: discountMasterSlaveApi.reducer,

  [cashExpenseMasterSlaveApi.reducerPath]: cashExpenseMasterSlaveApi.reducer,
  [orderApi.reducerPath]: orderApi.reducer,
  [loyaltyApi.reducerPath]: loyaltyApi.reducer,
  [loyaltySettingMasterSlaveApi.reducerPath]:
    loyaltySettingMasterSlaveApi.reducer,
  [paymentTerminalApi.reducerPath]: paymentTerminalApi.reducer,
  paymentGateway: paymentGatewayReducer,
});

export const store = configureStore({
  reducer: combinedReducers,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {},
    }).concat([
      menuApi.middleware,
      customerApi.middleware,
      terminalLoginApi.middleware,
      storeApi.middleware,
      addressApi.middleware,
      employeeApi.middleware,
      cartApi.middleware,
      menuMasterSlaveApi.middleware,
      orderMasterSlaveApi.middleware,
      employeeMasterSlaveApi.middleware,
      customerMasterSlaveApi.middleware,
      printMasterSlaveApi.middleware,
      reportsMasterSlaveApi.middleware,
      discountMasterSlaveApi.middleware,
      orderApi.middleware,
      cashExpenseMasterSlaveApi.middleware,
      loyaltySettingMasterSlaveApi.middleware,
      loyaltyApi.middleware,
      paymentTerminalApi.middleware,
    ]),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export default store;
