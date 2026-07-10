import { ipcMain } from 'electron';
import { emptyTables } from '../Database/Services/menu.service';
import CHANNELS from '../../utils/Channels';

const Store = require('electron-store');

export const store = new Store({ token: '' });

const initializeStorageEvents = () => {
  ipcMain.handle(
    CHANNELS.SET_INTO_STORAGE,
    async (
      _event,
      data: {
        key: string;
        value: any;
      },
    ) => {
      const { key, value } = data;
      const result = await store.set(key, value);
      return result;
    },
  );

  ipcMain.handle(CHANNELS.GET_FROM_STORAGE, async (_event, key: string) => {
    const result = store.get(key);
    return result;
  });

  ipcMain.handle(CHANNELS.REMOVE_STORAGE, async () => {
    const result = await store.clear();
    return result;
  });
  ipcMain.handle(CHANNELS.EMPTY_TABLES, async () => {
    const result = await emptyTables();

    return result;
  });
};

export default initializeStorageEvents;
