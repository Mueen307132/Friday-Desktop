import { ipcMain } from 'electron';
import {
  addTaxInvoiceNumber,
  deleteOrderById,
  fetchSingleOrder,
  updateParkOrderAsComplete,
  updatePaymentForUnpaid,
  updateRefundedStatus,
} from '../Database/Services/order.service';
import CHANNELS from '../../utils/Channels';
import { TERMINAL_CONFIG } from '../../utils/types';

const initializeOrderEvents = () => {
  ipcMain.handle(
    CHANNELS.FETCH_SINGLE_ORDER_BY_ID,
    async (_event, id: number) => {
      return fetchSingleOrder({ orderId: id });
    },
  );
  ipcMain.handle(
    CHANNELS.FETCH_SINGLE_REFUND_ORDER_BY_ID,
    async (_event, id: number) => {
      return fetchSingleOrder({ orderId: id, type: 'refund' });
    },
  );
  ipcMain.handle(
    CHANNELS.DELETE_SINGLE_ORDER_BY_ID,
    async (_event, id: number) => {
      return deleteOrderById(id);
    },
  );
  ipcMain.handle(
    CHANNELS.UPDATE_PAYMENT_FOR_UNPAID,
    async (
      _event,
      req: {
        orderId: number;
        paymentMethodId: number;
        paymentMethodName: string;
        paymentMethodType: number;
        changedAmount: number;
        paidAmount: number;
        terminalConfig?: TERMINAL_CONFIG;
        gatewayPaymentAmount?: number;
      },
    ) => {
      return updatePaymentForUnpaid(req);
    },
  );
  ipcMain.handle(
    CHANNELS.UPDATE_ORDER_REFUNDED_STATUS,
    async (
      _event,
      req: {
        orderId: number;
        productIds: number[];
      },
    ) => {
      return updateRefundedStatus(req);
    },
  );
  ipcMain.handle(
    CHANNELS.UPDATE_PARK_MARK_AS_COMPLETE,
    async (_event, req: number) => {
      return updateParkOrderAsComplete(req);
    },
  );
  ipcMain.handle(
    CHANNELS.SET_TAX_INVOICE,
    async (_event, req: { orderId: number; invoiceNumber: string }) => {
      return addTaxInvoiceNumber(req);
    },
  );
};

export default initializeOrderEvents;
