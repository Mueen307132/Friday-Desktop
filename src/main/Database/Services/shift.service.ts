import moment from 'moment';
import { SQLiteDatabase } from '../types';
import { sqLiteClient } from '..';
import InsertInTransaction from '../Generics';
import { processBatchClose } from '../helper/gatewayPayment';
import { TERMINAL_CONFIG } from '../../../utils/types';

const startShift = async ({
  employeeId,
  openingBalance,
  isMaster,
}: {
  employeeId: string;
  openingBalance: number;
  isMaster?: boolean;
}) => {
  const shiftPayload = {
    actualAmount: 0,
    expectedAmount: 0,
    closingBalance: 0,
    orderCode: 1001,
    openingBalance,
    openingTime: moment().utc().format('HH:mm'),
    date: moment().utc().format('YYYY-MM-DD'),
    employeeId,
    isMaster: isMaster ? 1 : 0,
  };

  const dB = sqLiteClient.dB as SQLiteDatabase;
  const deleteOrders = `DELETE FROM Orders WHERE isSynced=1 AND date<=?`;
  const openingDateTime = moment
    .utc(
      `${moment().utc().format('YYYY-MM-DD')} ${moment().utc().format('HH:mm')}`,
    )
    .format();
  console.log(openingDateTime);

  const result = await dB.run(deleteOrders, [openingDateTime]);

  try {
    await InsertInTransaction(dB, shiftPayload, 'StoreShift');
  } catch (ex) {
    console.log(ex);
  }
};

export const updateOrderCode = async () => {
  try {
    const dB = sqLiteClient.dB as SQLiteDatabase;
    const query = 'SELECT * FROM StoreShift ORDER BY ID DESC;';
    const todaysShift = await dB.get(query);
    if (todaysShift) {
      const upadateQuery = `
    Update StoreShift
    SET
      orderCode=orderCode + 1
    WHERE id=?`;
      const result = await dB.run(upadateQuery, [todaysShift.id]);
      return result;
    }
  } catch (ex) {
    console.log(ex);
  }
};

export const closeShift = async (params: {
  expectedAmount: number;
  actualAmount: number;
  terminalConfigs?: TERMINAL_CONFIG[];
}): Promise<boolean> => {
  const dB = sqLiteClient.dB as SQLiteDatabase;

  try {
    const query = 'SELECT * FROM StoreShift ORDER BY ID DESC;';
    const checkTodayOpenShift = await dB.get(query);
    if (checkTodayOpenShift) {
      const upadateQuery = `
        Update StoreShift
        SET
          closingTime=?,
          closingBalance=?,
          actualAmount=?,
          expectedAmount=?
        WHERE id=?`;
      await dB.run(upadateQuery, [
        moment().utc().format('HH:mm'),
        params.actualAmount,
        params.actualAmount,
        params.expectedAmount,
        checkTodayOpenShift.id,
      ]);

      if (params.terminalConfigs?.length) {
        await Promise.all(
          params.terminalConfigs.map((terminalConfig) =>
            processBatchClose(terminalConfig).catch((ex) => {
              console.error(
                `Batch close failed for terminal ${terminalConfig.id}:`,
                ex,
              );
            }),
          ),
        );
      }

      return true;
    }
    return false;
  } catch (ex) {
    console.log(ex);
    return false;
  }
};

export const StoreShiftList = async (): Promise<boolean> => {
  const dB = sqLiteClient.dB as SQLiteDatabase;

  try {
    const query =
      'SELECT * FROM StoreShift WHERE closingTime IS NULL ORDER BY id DESC;';
    const allStoreShifts = await dB.get(query);

    return allStoreShifts;
  } catch (ex: any) {
    console.log(ex);
    throw new Error(ex?.message);
  }
};

export default startShift;
