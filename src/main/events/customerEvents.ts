import { ipcMain } from 'electron';

import CHANNELS from '../../utils/Channels';
import seedCustomers, {
  getCustomers,
  searchCustomerByName,
  searchCustomerByPhone,
} from '../Database/Services/customer.service';

const initializeCustomerEvents = () => {
  ipcMain.handle(CHANNELS.SEED_CUSTOMERS, async (_event, req: any) => {
    return seedCustomers(req);
  });

  ipcMain.handle(
    CHANNELS.SEARCH_CUSTOMER_BY_NAME,
    async (_event, req: any): Promise<boolean> => {
      const response = await searchCustomerByName(req);
      return response;
    },
  );

  ipcMain.handle(
    CHANNELS.SEARCH_CUSTOMER_BY_PHONE,
    async (_event, phone: string) => {
      return searchCustomerByPhone(phone);
    },
  );

  ipcMain.handle(CHANNELS.GET_CUSTOMERS, async (_event): Promise<boolean> => {
    const response = await getCustomers();
    return response;
  });
};

export default initializeCustomerEvents;
