import { ipcMain } from 'electron';
import CHANNELS from '../../utils/Channels';
import {
  getValidOrderDiscount,
  getValidPOSLimitDiscount,
  getValidProductDiscount,
  getValidVoucherDiscount,
} from '../Database/Services/discount.service';

const initializeDiscountEvents = () => {
  ipcMain.handle(
    CHANNELS.GET_VALID_PRODUCT_LEVEL_DISCOUNT,
    async (_event, prodId: number) => {
      return getValidProductDiscount(prodId);
    },
  );
  ipcMain.handle(CHANNELS.GET_VALID_ORDER_LEVEL_DISCOUNT, async () => {
    return getValidOrderDiscount();
  });
  ipcMain.handle(CHANNELS.GET_VALID_VOUCHER_LEVEL_DISCOUNTS, async () => {
    return getValidVoucherDiscount();
  });
  ipcMain.handle(
    CHANNELS.GET_VALID_POS_LIMIT_DISCOUNTS,
    async (_event, role: string) => {
      return getValidPOSLimitDiscount(role);
    },
  );
};

export default initializeDiscountEvents;
