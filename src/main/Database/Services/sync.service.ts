import { sqLiteClient } from '..';
import { syncCustomersByReservations } from '../helper/sync.helper';
import { SQLiteDatabase } from '../types';
import { fetchOrders } from './order.service';

export const syncStatusUpdate = async (orderIds: number[]) => {
  const query = `UPDATE Orders
    SET isSynced=1
    WHERE id IN (${orderIds.toString()})`;
  try {
    const dB = sqLiteClient.dB as SQLiteDatabase;
    await dB.run(query);
  } catch (ex) {
    console.error(ex);
  }
};

export const syncOrders = async (token: any) => {
  await syncCustomersByReservations(token, true);
  const ordersData = await fetchOrders({ isForSync: true });
  return ordersData;
};

export const syncRefundOrders = async () => {
  const ordersData = await fetchOrders({ isRefunded: true });
  return ordersData;
};

export const syncLogsListing = async () => {
  const query = `SELECT * FROM Logs WHERE isSynced=0`;

  try {
    const dB = sqLiteClient.dB as SQLiteDatabase;
    const logs = await dB.all(query);
    return logs || [];
  } catch (ex) {
    console.error(ex);
  }
};

export const syncLogsStatusUpdate = async (logIds: number[]) => {
  const query = `UPDATE Logs
    SET isSynced=1
    WHERE id IN (${logIds.toString()})`;
  try {
    const dB = sqLiteClient.dB as SQLiteDatabase;
    await dB.run(query);
  } catch (ex) {
    console.error(ex);
  }
};
