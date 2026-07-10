import { ipcMain } from 'electron';
import CHANNELS from '../../utils/Channels';
import {
  syncAttendanceMethod,
  syncOrdersMethod,
} from '../Database/helper/sync.helper';

const initializeSyncEvents = () => {
  ipcMain.handle(CHANNELS.SYNC_ORDERS, async () => {
    let test = true; // Assume success by default

    try {
      await syncOrdersMethod({ type: 'all', isRefunded: false });
      await syncOrdersMethod({ type: 'all', isRefunded: true });
      await syncAttendanceMethod();
    } catch (error) {
      console.log('Error occurred:', error);
      test = false; // Set test to false if an error occurs
    }

    return test;
  });
};

export default initializeSyncEvents;
