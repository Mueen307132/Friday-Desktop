import { ipcMain, dialog } from 'electron';
import {
  fetchOrdersCountbyPrepration,
  fetchOrdersByTypeAndPrep,
  updateOrderPreparationStatus,
  updateOrderArrayPreparationStatus,
} from '../Database/Services/orderStatus.service';
import CHANNELS from '../../utils/Channels';

const initializeOrderStatusEvents = (mainWindow: any) => {
  ipcMain.handle(
    CHANNELS.FETCH_ORDER_COUNT_BY_PREP_STATUS,
    async (_event, statusObj: { type: number; prepStatus: number }) => {
      return fetchOrdersCountbyPrepration(statusObj.type, statusObj.prepStatus);
    },
  );
  ipcMain.handle(
    CHANNELS.FETCH_ORDER_LISTING,
    async (_event, statusObj: { type: number; prepStatus: number }) => {
      return fetchOrdersByTypeAndPrep(statusObj.type, statusObj.prepStatus);
    },
  );
  ipcMain.handle(
    CHANNELS.UPDATE_ORDER_PREP_STATUS,
    async (_event, obj: { ids: number[]; prepStatus: number }) => {
      return updateOrderArrayPreparationStatus(obj.ids, obj.prepStatus);
    },
  );
  ipcMain.handle(CHANNELS.SHOW_ALERT, async (_event, message) => {
    await dialog.showMessageBox(mainWindow, {
      type: 'info',
      buttons: ['OK'],
      title: 'Alert',
      message: message,
    });
  });
};

export default initializeOrderStatusEvents;
