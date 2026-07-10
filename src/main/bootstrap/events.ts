import initializeEvents from '../events';
import initializeStorageEvents from '../events/storageEvents';
import initializeEmployeeEvents from '../events/employeeEvent';
import initializeOrderStatusEvents from '../events/orderStatusEvents';
import initializeDiscountEvents from '../events/discountEvents';
import initializeSyncEvents from '../events/syncEvents';
import initializeShiftEvents from '../events/shiftEvents';
import initializeOrderEvents from '../events/orderEvents';
import initializePrinterEvents from '../events/printerEvents';
import initializeCustomerEvents from '../events/customerEvents';
import initializeCallerEvents from '../events/callerEvents';

import { BrowserWindow } from 'electron';

export function initializeAppEvents(getMainWindow: () => BrowserWindow | null) {
  initializeEvents();
  initializeStorageEvents();
  initializeEmployeeEvents();
  initializeOrderStatusEvents(getMainWindow);
  initializeDiscountEvents();
  initializeSyncEvents();
  initializeShiftEvents();
  initializeOrderEvents();
  initializePrinterEvents();
  initializeCustomerEvents();
  initializeCallerEvents(getMainWindow);
}
