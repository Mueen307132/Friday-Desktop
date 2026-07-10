import moment from 'moment';

import executeFetchCommand from './servicesHelper';
import {
  ORDER_PREPARATION_STATUS,
  ORDER_SOURCE,
  ORDER_TPYE_INTERNAL,
  ORDER_TYPE,
} from '../../../../src/utils/types';

import {
  ConvertUTCDateToLocal,
  ConvertUTCTimeToLocal,
  getStorageData,
  StoreDataMapper,
} from '../../../shared/serverHelpers';
import { store } from '../../../main/events/storageEvents';

const executeQuery = async (query: any, args: any) => {
  // Your logic to execute the query (e.g., using SQLite, pg, etc.)
  return executeFetchCommand({
    sql: query,
    args: args,
    type: 'get',
  });
};

/** Rows replaced by paid modify (linked via modifiedOrderId) are excluded from reports. */
const excludeModifiedOrderSql = (alias: 'Orders' | 'o' = 'Orders') =>
  ` AND (${alias}.modifiedOrderId IS NULL OR TRIM(${alias}.modifiedOrderId) = '')`;

/** General sales “normal” slice: `Orders.date` in shift and no scheduled advance time on the row. */
const normalNoAdvanceOrderTimeSql = (alias: 'Orders' | 'o' = 'Orders') =>
  ` AND (${alias}.advanceOrderTime IS NULL OR TRIM(COALESCE(${alias}.advanceOrderTime, '')) = '')`;

/**
 * Advance report slice (same rules as takeAwaySalesA): no modified row, scheduled time in shift.
 * Replaces older `advanceConfirmBackfillSql` / `advanceOrderScheduledInShiftSql`.
 */
const advanceReportSliceSql = (alias: 'Orders' | 'o' | 'n' = 'Orders') =>
  ` AND ${alias}.modifiedOrderId IS NULL AND ${alias}.advanceOrderTime IS NOT NULL AND TRIM(${alias}.advanceOrderTime) != '' AND ${alias}.advanceOrderTime >= ? AND ${alias}.advanceOrderTime <= ?`;

/** Minutes before its scheduled time that a paid advance order becomes "in preparation". */
const ADVANCE_ORDER_PREPARATION_BUFFER_MIN = 45;

/** Args for `advanceReportSliceSql`: shift start, shift end + 45 min buffer (UTC).
 *  The +45 min means any advance order scheduled up to 45 min after shift end
 *  (i.e. already being prepared) is included in the report. */
const advanceReportSliceArgs = (
  shiftStartUtc: string,
  shiftEndUtc: string,
): [string, string] => [
  shiftStartUtc,
  moment
    .utc(shiftEndUtc)
    .add(ADVANCE_ORDER_PREPARATION_BUFFER_MIN, 'minutes')
    .format(),
];

const mergeCountSale = (normal: any, advance: any) => ({
  sale: (Number(normal?.sale) || 0) + (Number(advance?.sale) || 0),
  count: (Number(normal?.count) || 0) + (Number(advance?.count) || 0),
});

const mergeSumObject = (normal: any, advance: any, keys: string[]) => {
  const out: any = { ...(normal || {}) };
  for (const k of keys) {
    out[k] = (Number(normal?.[k]) || 0) + (Number(advance?.[k]) || 0);
  }
  return out;
};

const mergeGroupedRows = <T extends Record<string, any>>(
  rowsA: T[] | undefined,
  rowsB: T[] | undefined,
  keyFn: (r: T) => string,
  fieldsToSum: (keyof T)[],
): T[] => {
  const m = new Map<string, T>();
  for (const r of [...(rowsA || []), ...(rowsB || [])]) {
    const k = keyFn(r);
    const prev = m.get(k);
    if (!prev) {
      m.set(k, { ...r });
    } else {
      const merged = { ...prev } as T;
      for (const f of fieldsToSum) {
        (merged as any)[f] = (Number(prev[f]) || 0) + (Number(r[f]) || 0);
      }
      m.set(k, merged);
    }
  }
  return [...m.values()];
};

const OrderByTypeSalesPromise = async (
  orderType: (typeof ORDER_TYPE)[keyof typeof ORDER_TYPE],
  openingDate: string,
  shiftEndUtc: string,
): Promise<any> => {
  const normalSql = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS totalSale
  FROM Orders
  INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
  WHERE Orders.isPaid=? AND Orders.type=? AND Orders.status NOT IN (?, ?)
  AND Orders.date >= ?
  ${normalNoAdvanceOrderTimeSql()}`;
  const advanceSql = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS totalSale
  FROM Orders
  INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
  WHERE Orders.isPaid=? AND Orders.type=? AND Orders.status NOT IN (?, ?)
  ${advanceReportSliceSql()}`;
  const baseArgs = [
    1,
    orderType,
    ORDER_TPYE_INTERNAL.voidOrder,
    ORDER_TPYE_INTERNAL.refundedOrder,
  ];
  const advWin = advanceReportSliceArgs(openingDate, shiftEndUtc);
  const [n, a] = await Promise.all([
    executeQuery(normalSql, [...baseArgs, openingDate]),
    executeQuery(advanceSql, [...baseArgs, ...advWin]),
  ]);
  return {
    totalSale: (Number(n?.totalSale) || 0) + (Number(a?.totalSale) || 0),
  };
};

const initialState: any = {
  completedSales: 0,
  cashSales: {
    sale: 0,
    count: 0,
  },
  digitalSales: {
    sale: 0,
    count: 0,
  },
  refundedOrders: {
    sale: 0,
    count: 0,
  },
};
// Helper function to process the database response
const getDataFromDbObject = (data: any) => {
  return {
    sale: data?.sale === null ? 0 : data?.sale,
    count: data?.count ? data?.count : 0,
  };
};

class ReportsService {
  static async fetchGeneralSales(opening: any) {
    try {
      const shiftEndUtc = moment.utc().format();
      const openingDateTime = moment
        .utc(`${opening?.date} ${opening?.openingTime}`)
        .format();

      const deliverySalesN = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.type=? AND Orders.status=? AND Orders.date>=? AND Orders.isPaid=?${normalNoAdvanceOrderTimeSql()}`;
      const deliverySalesA = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.type=? AND Orders.status=? AND Orders.isPaid=?${advanceReportSliceSql()}`;
      const cancelledSalesN = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.type in (?, ?,?) AND Orders.orderPreparationStatus=? AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
      const cancelledSalesA = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.type in (?, ?,?) AND Orders.orderPreparationStatus=? ${advanceReportSliceSql()}`;
      const dineInSalesN = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.type in (?) AND Orders.status=? AND Orders.orderPreparationStatus!=? AND Orders.isPaid=? AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
      const dineInSalesA = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.type in (?) AND Orders.status=? AND Orders.orderPreparationStatus!=? AND Orders.isPaid=?${advanceReportSliceSql()}`;
      const takeAwaySalesN = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.type in (?) AND Orders.status=? AND Orders.orderPreparationStatus!=? AND Orders.isPaid=? AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
      const takeAwaySalesA = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.type in (?) AND Orders.status=? AND Orders.orderPreparationStatus!=? AND Orders.isPaid=?${advanceReportSliceSql()}`;
      const onlineSalesN = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.source=? AND Orders.status=? AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
      const onlineSalesA = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.source=? AND Orders.status=?${advanceReportSliceSql()}`;
      const voidedSalesN = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.status=? AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
      const voidedSalesA = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.status=?${advanceReportSliceSql()}`;

      try {
        const advWin = advanceReportSliceArgs(openingDateTime, shiftEndUtc);
        const [
          deliveryResult,
          deliveryAdv,
          cancelledResult,
          cancelledAdv,
          dineInSalesResult,
          dineInAdv,
          takeAwaySalesResult,
          takeAwayAdv,
          voidedResult,
          voidedAdv,
          onlineResult,
          onlineAdv,
        ] = await Promise.all([
          executeQuery(deliverySalesN, [
            ORDER_TYPE.Delivery,
            ORDER_TPYE_INTERNAL.confirmOrder,
            openingDateTime,
            1,
          ]),
          executeQuery(deliverySalesA, [
            ORDER_TYPE.Delivery,
            ORDER_TPYE_INTERNAL.confirmOrder,
            1,
            ...advWin,
          ]),
          executeQuery(cancelledSalesN, [
            ORDER_TYPE.Dining,
            ORDER_TYPE.Collection,
            ORDER_TYPE.Delivery,
            ORDER_PREPARATION_STATUS.CANCELLED,
            openingDateTime,
          ]),
          executeQuery(cancelledSalesA, [
            ORDER_TYPE.Dining,
            ORDER_TYPE.Collection,
            ORDER_TYPE.Delivery,
            ORDER_PREPARATION_STATUS.CANCELLED,
            ...advWin,
          ]),
          executeQuery(dineInSalesN, [
            ORDER_TYPE.Dining,
            ORDER_TPYE_INTERNAL.confirmOrder,
            ORDER_PREPARATION_STATUS.CANCELLED,
            1,
            openingDateTime,
          ]),
          executeQuery(dineInSalesA, [
            ORDER_TYPE.Dining,
            ORDER_TPYE_INTERNAL.confirmOrder,
            ORDER_PREPARATION_STATUS.CANCELLED,
            1,
            ...advWin,
          ]),
          executeQuery(takeAwaySalesN, [
            ORDER_TYPE.Collection,
            ORDER_TPYE_INTERNAL.confirmOrder,
            ORDER_PREPARATION_STATUS.CANCELLED,
            1,
            openingDateTime,
          ]),
          executeQuery(takeAwaySalesA, [
            ORDER_TYPE.Collection,
            ORDER_TPYE_INTERNAL.confirmOrder,
            ORDER_PREPARATION_STATUS.CANCELLED,
            1,
            ...advWin,
          ]),
          executeQuery(voidedSalesN, [
            ORDER_TPYE_INTERNAL.voidOrder,
            openingDateTime,
          ]),
          executeQuery(voidedSalesA, [
            ORDER_TPYE_INTERNAL.voidOrder,
            ...advWin,
          ]),
          executeQuery(onlineSalesN, [
            ORDER_SOURCE.ONLINE,
            ORDER_TPYE_INTERNAL.confirmOrder,
            openingDateTime,
          ]),
          executeQuery(onlineSalesA, [
            ORDER_SOURCE.ONLINE,
            ORDER_TPYE_INTERNAL.confirmOrder,
            ...advWin,
          ]),
        ]);
 

        const reportData = {
          deliverySales: getDataFromDbObject(
            mergeCountSale(deliveryResult, deliveryAdv),
          ),
          onlineSales: getDataFromDbObject(
            mergeCountSale(onlineResult, onlineAdv),
          ),
          voidedOrders: getDataFromDbObject(
            mergeCountSale(voidedResult, voidedAdv),
          ),
          failedTakeAway: getDataFromDbObject(
            mergeCountSale(cancelledResult, cancelledAdv),
          ),
          dineInSales: getDataFromDbObject(
            mergeCountSale(dineInSalesResult, dineInAdv),
          ),
          takeAwaySales: getDataFromDbObject(
            mergeCountSale(takeAwaySalesResult, takeAwayAdv),
          ),
        };

        // Send the response back
        return reportData;
      } catch (ex: any) {
        console.error(ex);
        return {
          isLoading: false,
          isError: true,
          isSuccess: false,
          error: ex?.message,
          data: {
            deliverySales: { count: 0, sale: 0 },
            onlineSales: { count: 0, sale: 0 },
            voidedOrders: { count: 0, sale: 0 },
            failedTakeAway: { count: 0, sale: 0 },
            dineInSales: { count: 0, sale: 0 },
          },
        };
      }
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async fetchAdjustmentSales(opening: any) {
    try {
      const shiftEndUtc = moment.utc().format();
      const openingDateTime = moment
        .utc(`${opening?.date} ${opening?.openingTime}`)
        .format();
      const digitalN = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE OrderPayments.paymentMethodType!=? AND Orders.status=? AND Orders.isPaid=? AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
      const digitalA = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE OrderPayments.paymentMethodType!=? AND Orders.status NOT IN (?,?) AND Orders.isPaid=? AND Orders.modifiedOrderId IS NULL${advanceReportSliceSql()}`;
      const cashN = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE OrderPayments.paymentMethodType=? AND Orders.status=?  AND Orders.isPaid=?  AND Orders.refundedOrderId IS NULL AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
      const cashA = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE OrderPayments.paymentMethodType=? AND Orders.status NOT IN (?,?)  AND Orders.isPaid=?  AND Orders.modifiedOrderId IS NULL${advanceReportSliceSql()}`;
      const completedN = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.status=? AND Orders.isPaid=? AND Orders.refundedOrderId IS NULL AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
      const completedA = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.status NOT IN (?,?) AND Orders.isPaid=? AND Orders.modifiedOrderId IS NULL${advanceReportSliceSql()}`;
      const refundedN = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.status=? AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
      const refundedA = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.status=?${advanceReportSliceSql()}`;
      const cashRefundedN = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.status=? AND OrderPayments.paymentMethodType=? AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
      const cashRefundedA = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.status=? AND OrderPayments.paymentMethodType=?${advanceReportSliceSql()}`;
      const cardRefundedN = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.status=? AND OrderPayments.paymentMethodType!=? AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
      const cardRefundedA = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.status=? AND OrderPayments.paymentMethodType!=?${advanceReportSliceSql()}`;

      const advWin = advanceReportSliceArgs(openingDateTime, shiftEndUtc);
      const [
        completedResult,
        completedAdv,
        digitalResult,
        digitalAdv,
        cashResult,
        cashAdv,
        refundedResult,
        refundedAdv,
        cashRefundedResult,
        cashRefundedAdv,
        cardRefundedResult,
        cardRefundedAdv,
      ] = await Promise.all([
        executeQuery(completedN, [
          ORDER_TPYE_INTERNAL.confirmOrder,
          1,
          openingDateTime,
        ]),
        executeQuery(completedA, [
          ORDER_TPYE_INTERNAL.voidOrder,
          ORDER_TPYE_INTERNAL.refundedOrder,
          1,
          ...advWin,
        ]),
        executeQuery(digitalN, [
          1,
          ORDER_TPYE_INTERNAL.confirmOrder,
          1,
          openingDateTime,
        ]),
        executeQuery(digitalA, [
          1,
          ORDER_TPYE_INTERNAL.voidOrder,
          ORDER_TPYE_INTERNAL.refundedOrder,
          1,
          ...advWin,
        ]),
        executeQuery(cashN, [
          1,
          ORDER_TPYE_INTERNAL.confirmOrder,
          1,
          openingDateTime,
        ]),
        executeQuery(cashA, [
          1,
          ORDER_TPYE_INTERNAL.voidOrder,
          ORDER_TPYE_INTERNAL.refundedOrder,
          1,
          ...advWin,
        ]),
        executeQuery(refundedN, [
          ORDER_TPYE_INTERNAL.refundedOrder,
          openingDateTime,
        ]),
        executeQuery(refundedA, [ORDER_TPYE_INTERNAL.refundedOrder, ...advWin]),
        executeQuery(cashRefundedN, [ORDER_TPYE_INTERNAL.refundedOrder, 1, openingDateTime]),
        executeQuery(cashRefundedA, [ORDER_TPYE_INTERNAL.refundedOrder, 1, ...advWin]),
        executeQuery(cardRefundedN, [ORDER_TPYE_INTERNAL.refundedOrder, 1, openingDateTime]),
        executeQuery(cardRefundedA, [ORDER_TPYE_INTERNAL.refundedOrder, 1, ...advWin]),
      ]);

      const mergedCompleted = mergeCountSale(completedResult, completedAdv);
      const mergedRefunded = mergeCountSale(refundedResult, refundedAdv);
      const mergedCashRefunded = mergeCountSale(cashRefundedResult, cashRefundedAdv);
      const mergedCardRefunded = mergeCountSale(cardRefundedResult, cardRefundedAdv);

      return {
        completedSales: mergedCompleted.sale - mergedRefunded.sale,
        digitalSales: getDataFromDbObject(
          mergeCountSale(digitalResult, digitalAdv),
        ),
        cashSales: getDataFromDbObject(mergeCountSale(cashResult, cashAdv)),
        refundedOrders: getDataFromDbObject(mergedRefunded),
        cashRefundedOrders: getDataFromDbObject(mergedCashRefunded),
        digitalRefundedOrders: getDataFromDbObject(mergedCardRefunded),
      };
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
  static async fetchTotalSales(opening: any) {
    const totalState: any = {
      opening: {
        sale: 0,
        count: 0,
      },
      completed: {
        sale: 0,
        count: 0,
      },
      cashTracking: {
        sale: 0,
        count: 0,
      },
      customerServed: 0,
    };
    try {
      const shiftEndUtc = moment.utc().format();
      const openingDateTime = moment
        .utc(`${opening?.date} ${opening?.openingTime}`)
        .format();
      const coustomerServedN = `SELECT Count(*) AS count FROM Orders WHERE isPaid=? AND status NOT IN (?,?) AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
      const coustomerServedA = `SELECT Count(*) AS count FROM Orders WHERE isPaid=? AND status NOT IN (?,?) AND Orders.modifiedOrderId IS NULL ${advanceReportSliceSql()}`;
      const completedSalesN = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE  Orders.isPaid=? AND OrderPayments.paymentMethodType=? AND Orders.refundedOrderId IS NULL AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
      const completedSalesA = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE  Orders.isPaid=? AND OrderPayments.paymentMethodType=? AND Orders.modifiedOrderId IS NULL${advanceReportSliceSql()}`;
      const refundedSalesN = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.status=? AND OrderPayments.paymentMethodType=? AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
      const refundedSalesA = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.status=? AND OrderPayments.paymentMethodType=?${advanceReportSliceSql()}`;
      const expensesSales = `SELECT SUM(CashExpenses.value) AS expenses FROM CashExpenses where date >= ?`;

      try {
        const advWin = advanceReportSliceArgs(openingDateTime, shiftEndUtc);
        const [
          customerServedResult,
          customerServedAdv,
          completedSalesResult,
          completedSalesAdv,
          refundedSalesResult,
          refundedSalesAdv,
        ] = await Promise.all([
          executeQuery(coustomerServedN, [
            1,
            ORDER_TPYE_INTERNAL.voidOrder,
            ORDER_TPYE_INTERNAL.refundedOrder,
            openingDateTime,
          ]),
          executeQuery(coustomerServedA, [
            1,
            ORDER_TPYE_INTERNAL.voidOrder,
            ORDER_TPYE_INTERNAL.refundedOrder,
            ...advWin,
          ]),
          executeQuery(completedSalesN, [1, 1, openingDateTime]),
          executeQuery(completedSalesA, [1, 1, ...advWin]),
          executeQuery(refundedSalesN, [
            ORDER_TPYE_INTERNAL.refundedOrder,
            1,
            openingDateTime,
          ]),
          executeQuery(refundedSalesA, [
            ORDER_TPYE_INTERNAL.refundedOrder,
            1,
            ...advWin,
          ]),
        ]);
        const mergedCustomerServed = mergeCountSale(
          customerServedResult,
          customerServedAdv,
        );
        const mergedCompleted = mergeCountSale(
          completedSalesResult,
          completedSalesAdv,
        );
        const mergedRefunded = mergeCountSale(
          refundedSalesResult,
          refundedSalesAdv,
        );
        const expenseResult = await executeFetchCommand({
          sql: expensesSales,
          args: [openingDateTime],
          type: 'get',
        });

        const refundedAmount =
          mergedRefunded?.sale === null ? 0 : mergedRefunded?.sale;
        const expectedAmount =
          (mergedCompleted?.sale as number) +
          Number(opening?.openingBalance ?? 0) -
          refundedAmount -
          expenseResult.expenses;

        const reportData: any = {
          opening: { sale: opening?.openingBalance, count: 0 },
          customerServed: mergedCustomerServed?.count,
          cashTracking: {
            sale:
              Number(getDataFromDbObject(mergedCompleted)?.sale ?? 0) -
              refundedAmount,
            count: getDataFromDbObject(mergedCompleted)?.count ?? 0,
          },
          completed: { sale: expectedAmount, count: 0 },
        };
        return reportData;
      } catch (error: any) {
        console.error(error);
        return {
          isLoading: false,
          isError: true,
          isSuccess: false,
          error: error.message,
          data: totalState,
        };
      }
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
  static async onDrawerCloseValidateZReport() {
    try {
      // Define queries
      const parkOrderCountQuery = `SELECT count(*) as count FROM Orders WHERE status=? AND (modifiedOrderId IS NULL OR TRIM(modifiedOrderId) = '') AND advanceOrderTime <=?`;
      const orderCountQuery = `SELECT count(*) as count FROM Orders WHERE status=? AND orderPreparationStatus !=? AND isPaid=? AND refundedOrderId IS NULL AND (modifiedOrderId IS NULL OR TRIM(modifiedOrderId) = '')`;
      const shiftEndUtc = moment.utc().format();
      // Execute queries
      const [resultParkOrder, resultUnPaidOrder] = await Promise.all([
        executeQuery(parkOrderCountQuery, [
          ORDER_TPYE_INTERNAL.parkOrder,
          shiftEndUtc,
        ]),
        executeQuery(orderCountQuery, [
          ORDER_TPYE_INTERNAL.confirmOrder,
          ORDER_PREPARATION_STATUS.CANCELLED,
          0,
        ]),
      ]);

      const parkOrderCount = resultParkOrder?.count || 0;
      const unPaidOrderCount = resultUnPaidOrder?.count || 0;

      if (parkOrderCount > 0 || unPaidOrderCount > 0) {
        const totalPendingOrders = parkOrderCount + unPaidOrderCount;
        const errorStr = `Z Report cannot be created\n${totalPendingOrders} pending orders found!`;
        return { isValid: false, error: errorStr };
      }

      // If no pending orders, validation is successful
      return { isValid: true, error: null };
    } catch (error: any) {
      console.error(error);
      return {
        isValid: false,
        error: 'An error occurred while validating Z Report.',
      };
    }
  }
  static async getRefundedProducts({
    date,
    openingTime,
    isDeal,
  }: {
    date: string;
    openingTime: string;
    isDeal?: boolean;
  }) {
    try {
      const shiftEndUtc = moment.utc().format();
      const shiftStartUtc = openingTime
        ? moment.utc(`${date} ${openingTime}`).format()
        : moment.utc(`${date}`).format();
      const dealClause = isDeal ? 'NOT NULL' : 'NULL';
      const groupBy = isDeal ? 'op.dealId' : 'op.productName, op.categoryName';
      const productQueryN = `SELECT
        op.refundedProdId AS refundedProdId,
        op.dealId AS dealId,
        SUM(op.quantity) AS count,
        SUM(op.quantity * op.price) AS price,
        SUM(op.quantity * op.discount) AS discount,
        SUM(op.quantity * op.customQty) AS customQty
      FROM orderProducts op
      JOIN orders o ON op.orderId = o.id
      WHERE o.isPaid = ? AND op.refundedProdId IS NOT NULL AND op.dealId IS ${dealClause}
        AND o.date >= ?${normalNoAdvanceOrderTimeSql('o')}
      GROUP BY ${groupBy}`;
      const productQueryA = `SELECT
        op.refundedProdId AS refundedProdId,
        op.dealId AS dealId,
        SUM(op.quantity) AS count,
        SUM(op.quantity * op.price) AS price,
        SUM(op.quantity * op.discount) AS discount,
        SUM(op.quantity * op.customQty) AS customQty
      FROM orderProducts op
      JOIN orders o ON op.orderId = o.id
      WHERE o.isPaid = ? AND op.refundedProdId IS NOT NULL AND op.dealId IS ${dealClause}
        ${advanceReportSliceSql('o')}
      GROUP BY ${groupBy}`;
      const advWin = advanceReportSliceArgs(shiftStartUtc, shiftEndUtc);
      const [rowsN, rowsA] = await Promise.all([
        executeFetchCommand({
          sql: productQueryN,
          args: [1, shiftStartUtc],
        }),
        executeFetchCommand({
          sql: productQueryA,
          args: [1, ...advWin],
        }),
      ]);
      return mergeGroupedRows(
        rowsN,
        rowsA,
        (r) => `${r.refundedProdId}-${r.dealId}`,
        ['count', 'price', 'discount', 'customQty'],
      );
    } catch (error: any) {
      console.error('Error fetching refunded products:', error);
      throw new Error('Failed to fetch refunded products');
    }
  }

  static async getProductsByCategories(opening?: {
    date: string;
    openingTime: string;
  }) {
    try {
      const shiftEndUtc = moment.utc().format();
      const shiftStartUtc = moment
        .utc(`${opening?.date} ${opening?.openingTime}`)
        .format();
      const productQueryN = `SELECT
        op.id AS id,
        op.productName AS name,
        op.categoryName AS categoryName,
        op.unitOfMeasure AS unitOfMeasure,
        SUM(op.quantity) AS count,
        SUM(op.quantity * op.price) AS price,
        SUM(op.quantity * op.discount) AS discount,
        SUM(op.quantity * op.customQty) AS customQty
      FROM orderProducts op
      JOIN orders o ON op.orderId = o.id
      WHERE o.isPaid = ? AND op.dealId IS NULL AND op.refundedProdId IS NULL
        AND o.date >= ?${normalNoAdvanceOrderTimeSql('o')}
      GROUP BY op.productName, op.categoryName`;
      const productQueryA = `SELECT
        op.id AS id,
        op.productName AS name,
        op.categoryName AS categoryName,
        op.unitOfMeasure AS unitOfMeasure,
        SUM(op.quantity) AS count,
        SUM(op.quantity * op.price) AS price,
        SUM(op.quantity * op.discount) AS discount,
        SUM(op.quantity * op.customQty) AS customQty
      FROM orderProducts op
      JOIN orders o ON op.orderId = o.id
      WHERE o.isPaid = ? AND op.dealId IS NULL AND op.refundedProdId IS NULL
        ${advanceReportSliceSql('o')}
      GROUP BY op.productName, op.categoryName`;
      const advWin = advanceReportSliceArgs(shiftStartUtc, shiftEndUtc);
      const [rowsN, rowsA] = await Promise.all([
        executeFetchCommand({
          sql: productQueryN,
          args: [1, shiftStartUtc],
        }),
        executeFetchCommand({
          sql: productQueryA,
          args: [1, ...advWin],
        }),
      ]);
      const productsWithCount = mergeGroupedRows(
        rowsN,
        rowsA,
        (r) => `${r.name}|${r.categoryName}`,
        ['count', 'price', 'discount', 'customQty'],
      );

      const refundProducts = await ReportsService.getRefundedProducts({
        openingTime: opening?.openingTime,
        date: opening?.date,
      } as any);

      const groupedItems: Record<
        string,
        {
          name: string;
          count: number;
          id: number;
          customQty?: number;
          categoryName: string;
          price: number;
        }[]
      > = {};

      productsWithCount?.forEach(
        (item: {
          categoryName: string;
          name: string;
          customQty?: number;
          count: number;
          id: number;
          price: number;
        }) => {
          const { categoryName } = item;

          if (!groupedItems[categoryName]) {
            groupedItems[categoryName] = [];
          }

          const filterRefundedProd = refundProducts?.find(
            (prod: { refundedProdId: number }) =>
              prod.refundedProdId === item.id,
          );


          groupedItems[categoryName].push({
            ...item,
            count: item.count - (filterRefundedProd?.count || 0),
            customQty:
              (item?.customQty || 0) - (filterRefundedProd?.customQty || 0),
            price:
              item.price -
              (filterRefundedProd?.count
                ? (item.price / item.count) * filterRefundedProd?.count
                : 0) +
              (filterRefundedProd?.discount || 0),
          });
        },
      );

      const productByCategories = Object.keys(groupedItems).map(
        (categoryName) => ({
          categoryName,
          count: groupedItems[categoryName].reduce(
            (accumulator, currentProd) =>
              accumulator + (currentProd.count || 0),
            0,
          ),
          items: groupedItems[categoryName],
        }),
      );

      return productByCategories;
    } catch (error: any) {
      console.error('Error fetching products by categories:', error);
      throw new Error('Failed to fetch products by categories');
    }
  }

  static async getDealsProducts({
    date,
    openingTime,
  }: {
    date: string;
    openingTime: string;
  }) {
    try {
      const shiftEndUtc = moment.utc().format();
      const shiftStartUtc = moment.utc(`${date} ${openingTime}`).format();

      // Main query for deal sales (without joining DealProduct to avoid duplication)
      const dealsQueryN = `SELECT
        SUM(op.quantity) AS count,
        SUM(op.price * op.quantity) AS totalRevenue,
        op.dealId AS id,
        d.name AS name,
        'deal' AS categoryName
      FROM orderProducts op
        JOIN Deal d ON op.dealId = d.id
        JOIN orders o ON op.orderId = o.id
      WHERE o.isPaid = ? 
        AND op.refundedProdId IS NULL 
        ${excludeModifiedOrderSql('o')}
        AND op.dealId IS NOT NULL
        AND o.date >= ? 
        ${normalNoAdvanceOrderTimeSql('o')}
      GROUP BY op.dealId, d.name`;

      const dealsQueryA = `SELECT
        SUM(op.quantity) AS count,
        SUM(op.price * op.quantity) AS totalRevenue,
        op.dealId AS id,
        d.name AS name,
        'deal' AS categoryName
      FROM orderProducts op
        JOIN Deal d ON op.dealId = d.id
        JOIN orders o ON op.orderId = o.id
      WHERE o.isPaid = ? 
        AND op.refundedProdId IS NULL 
        ${excludeModifiedOrderSql('o')}
        AND op.dealId IS NOT NULL
        ${advanceReportSliceSql('o')}
      GROUP BY op.dealId, d.name`;

      // Refund query
      const refundQueryN = `SELECT
        op.dealId AS dealId,
        SUM(op.quantity) AS count
      FROM orderProducts op
        JOIN orders o ON op.orderId = o.id
      WHERE o.isPaid = ? 
        AND op.refundedProdId IS NOT NULL 
        AND op.dealId IS NOT NULL
        AND o.date >= ? 
        ${normalNoAdvanceOrderTimeSql('o')}
      GROUP BY op.dealId`;

      const refundQueryA = `SELECT
        op.dealId AS dealId,
        SUM(op.quantity) AS count
      FROM orderProducts op
        JOIN orders o ON op.orderId = o.id
      WHERE o.isPaid = ? 
        AND op.refundedProdId IS NOT NULL 
        AND op.dealId IS NOT NULL
        ${advanceReportSliceSql('o')}
      GROUP BY op.dealId`;

      // Separate query to get required quantities per deal
      const requiredQuantitiesQuery = `SELECT 
        dealId, 
        SUM(requiredQuantity) as totalRequired
      FROM (
        SELECT DISTINCT dealId, optionKey, requiredQuantity
        FROM DealProduct
      ) AS uniqueOptions
      GROUP BY dealId`;

      const advWin = advanceReportSliceArgs(shiftStartUtc, shiftEndUtc);
      const [
        dealRowsN,
        dealRowsA,
        refundRowsN,
        refundRowsA,
        requiredQuantities,
      ] = await Promise.all([
        executeFetchCommand({ sql: dealsQueryN, args: [1, shiftStartUtc] }),
        executeFetchCommand({ sql: dealsQueryA, args: [1, ...advWin] }),
        executeFetchCommand({ sql: refundQueryN, args: [1, shiftStartUtc] }),
        executeFetchCommand({ sql: refundQueryA, args: [1, ...advWin] }),
        executeFetchCommand({ sql: requiredQuantitiesQuery, args: [] }),
      ]);

      type DealRow = {
        id: number;
        name: string;
        count: number;
        totalRevenue: number;
        categoryName: string;
      };

      type RefundRow = {
        dealId: number;
        count: number;
      };

      type RequiredQtyRow = {
        dealId: number;
        totalRequired: number;
      };

      // Create a map of dealId -> requiredQuantity
      const requiredQtyMap = new Map<number, number>();
      requiredQuantities.forEach((row: RequiredQtyRow) => {
        requiredQtyMap.set(row.dealId, row.totalRequired);
      });

      const dealProdsWithCount = mergeGroupedRows<DealRow>(
        dealRowsN as DealRow[],
        dealRowsA as DealRow[],
        (r) => `${r.id}`,
        ['count', 'totalRevenue'],
      );

      const refundProducts = mergeGroupedRows<RefundRow>(
        refundRowsN as RefundRow[],
        refundRowsA as RefundRow[],
        (r) => `${r.dealId}`,
        ['count'],
      );

      if (dealProdsWithCount?.length > 0) {
        return dealProdsWithCount.map((item: DealRow) => {
          const requiredQuantity = requiredQtyMap.get(item.id) || 1;

          const refundEntry = refundProducts?.find(
            (r: RefundRow) => r.dealId === item.id,
          );
          const refundedCount = refundEntry?.count || 0;

          const adjustedCount = item.count - refundedCount;
          const quantity = adjustedCount / requiredQuantity;
          // Price: total revenue adjusted proportionally for any refunds
          const price =
            item.count > 0
              ? (item.totalRevenue / item.count) * adjustedCount
              : 0;

          return {
            id: item.id,
            name: item.name,
            count: item.count,
            totalRevenue: item.totalRevenue,
            categoryName: item.categoryName,
            requiredQuantity: requiredQuantity,
            quantity: quantity,
            price: price,
          };
        });
      }
      return [];
    } catch (error: any) {
      console.error('Error fetching deals products:', error);
      throw new Error('Failed to fetch deals products');
    }
  }

  static async FetchXZReport(payload: {
    openingBalance: number;
    expectedAmount: number;
    openingDate: string;
  }) {
    const shiftEndUtc = moment.utc().format();
    const od = payload.openingDate;
    const advWin = advanceReportSliceArgs(od, shiftEndUtc);

    const coustomerServedN = `SELECT Count(*) AS count FROM Orders WHERE isPaid=? AND refundedOrderId IS NULL${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const coustomerServedA = `SELECT Count(*) AS count FROM Orders WHERE isPaid=? AND refundedOrderId IS NULL${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;
    const coustomerNotServedN = `SELECT Count(*) AS count FROM Orders WHERE isPaid!=?${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const coustomerNotServedA = `SELECT Count(*) AS count FROM Orders WHERE isPaid!=?${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;

    const salesN = `SELECT SUM(OrderPayments.subTotal) AS netSale,
                  SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS totalSale,
                  SUM(OrderPayments.tax) AS tax,
                  SUM(OrderPayments.discount) AS discount,
                  SUM(OrderPayments.customDeliveryCharges) AS delivery,
                  SUM(OrderPayments.deliveryCharges) AS deliveryCharges
                  FROM Orders
                  INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
                  WHERE Orders.isPaid=? AND Orders.refundedOrderId IS NULL${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const salesA = `SELECT SUM(OrderPayments.subTotal) AS netSale,
                  SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS totalSale,
                  SUM(OrderPayments.tax) AS tax,
                  SUM(OrderPayments.discount) AS discount,
                  SUM(OrderPayments.customDeliveryCharges) AS delivery,
                  SUM(OrderPayments.deliveryCharges) AS deliveryCharges
                  FROM Orders
                  INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
                  WHERE Orders.isPaid=? AND Orders.refundedOrderId IS NULL${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;

    const cashSalesN = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS totalSale,
                        SUM(OrderPayments.tax) AS tax
                        FROM Orders
                        INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
                        WHERE Orders.status=? AND OrderPayments.paymentMethodType=? AND Orders.isPaid=1 AND Orders.refundedOrderId IS NULL${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const cashSalesA = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS totalSale,
                        SUM(OrderPayments.tax) AS tax
                        FROM Orders
                        INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
                        WHERE Orders.status=? AND OrderPayments.paymentMethodType=? AND Orders.isPaid=1 AND Orders.refundedOrderId IS NULL${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;

    const voidSalesN = `SELECT SUM(OrderPayments.totalAmount) AS totalSale,
                        SUM(OrderPayments.tax) AS tax
                        FROM Orders
                        INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
                        WHERE Orders.status=?${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const voidSalesA = `SELECT SUM(OrderPayments.totalAmount) AS totalSale,
                        SUM(OrderPayments.tax) AS tax
                        FROM Orders
                        INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
                        WHERE Orders.status=?${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;

    const cancelledSalesN = `SELECT SUM(OrderPayments.totalAmount) AS totalSale,
                        SUM(OrderPayments.tax) AS tax
                        FROM Orders
                        INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
                        WHERE Orders.orderPreparationStatus=? AND Orders.status!=?${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const cancelledSalesA = `SELECT SUM(OrderPayments.totalAmount) AS totalSale,
                        SUM(OrderPayments.tax) AS tax
                        FROM Orders
                        INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
                        WHERE Orders.orderPreparationStatus=? AND Orders.status!=?${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;

    const cardSalesN = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS totalSale,
                        SUM(OrderPayments.tax) AS tax
                        FROM Orders
                        INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
                        WHERE Orders.status=? AND OrderPayments.paymentMethodType!=? AND Orders.isPaid=1${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const cardSalesA = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS totalSale,
                        SUM(OrderPayments.tax) AS tax
                        FROM Orders
                        INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
                        WHERE Orders.status=? AND OrderPayments.paymentMethodType!=? AND Orders.isPaid=1${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;

    const refundedSalesN = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS totalSale,
                        SUM(OrderPayments.tax) AS totalTax,
                        SUM(OrderPayments.subTotal) AS subTotal,
                        SUM(OrderPayments.discount) AS discount,
                        SUM(OrderPayments.customDeliveryCharges) AS delivery
                        FROM Orders
                        INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
                        WHERE Orders.status=? AND Orders.isPaid=1${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const refundedSalesA = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS totalSale,
                        SUM(OrderPayments.tax) AS totalTax,
                        SUM(OrderPayments.subTotal) AS subTotal,
                        SUM(OrderPayments.discount) AS discount,
                        SUM(OrderPayments.customDeliveryCharges) AS delivery
                        FROM Orders
                        INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
                        WHERE Orders.status=? AND Orders.isPaid=1${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;
    const cashRefundedSalesN = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS totalSale
                        FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
                        WHERE Orders.status=? AND OrderPayments.paymentMethodType=? AND Orders.isPaid=1${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const cashRefundedSalesA = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS totalSale
                        FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
                        WHERE Orders.status=? AND OrderPayments.paymentMethodType=? AND Orders.isPaid=1${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;
    const cardRefundedSalesN = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS totalSale
                        FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
                        WHERE Orders.status=? AND OrderPayments.paymentMethodType!=? AND Orders.isPaid=1${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const cardRefundedSalesA = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS totalSale
                        FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
                        WHERE Orders.status=? AND OrderPayments.paymentMethodType!=? AND Orders.isPaid=1${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;

    try {
      const [
        refundedN,
        refundedA,
        cashRefundedN,
        cashRefundedA,
        cardRefundedN,
        cardRefundedA,
        customerServerdN,
        customerServerdA,
        customerNotServedN,
        customerNotServedA,
        salesNRes,
        salesARes,
        cashSalesNRes,
        cashSalesARes,
        voidSalesNRes,
        voidSalesARes,
        cancelledSalesNRes,
        cancelledSalesARes,
        cardSalesNRes,
        cardSalesARes,
        collectionSales,
        deliverySales,
        diningSales,
      ] = await Promise.all([
        executeQuery(refundedSalesN, [ORDER_TPYE_INTERNAL.refundedOrder, od]),
        executeQuery(refundedSalesA, [
          ORDER_TPYE_INTERNAL.refundedOrder,
          ...advWin,
        ]),
        executeQuery(cashRefundedSalesN, [ORDER_TPYE_INTERNAL.refundedOrder, 1, od]),
        executeQuery(cashRefundedSalesA, [ORDER_TPYE_INTERNAL.refundedOrder, 1, ...advWin]),
        executeQuery(cardRefundedSalesN, [ORDER_TPYE_INTERNAL.refundedOrder, 1, od]),
        executeQuery(cardRefundedSalesA, [ORDER_TPYE_INTERNAL.refundedOrder, 1, ...advWin]),
        executeQuery(coustomerServedN, [1, od]),
        executeQuery(coustomerServedA, [1, ...advWin]),
        executeQuery(coustomerNotServedN, [1, od]),
        executeQuery(coustomerNotServedA, [1, ...advWin]),
        executeQuery(salesN, [1, od]),
        executeQuery(salesA, [1, ...advWin]),
        executeQuery(cashSalesN, [ORDER_TPYE_INTERNAL.confirmOrder, 1, od]),
        executeQuery(cashSalesA, [
          ORDER_TPYE_INTERNAL.confirmOrder,
          1,
          ...advWin,
        ]),
        executeQuery(voidSalesN, [ORDER_TPYE_INTERNAL.voidOrder, od]),
        executeQuery(voidSalesA, [ORDER_TPYE_INTERNAL.voidOrder, ...advWin]),
        executeQuery(cancelledSalesN, [
          ORDER_PREPARATION_STATUS.CANCELLED,
          ORDER_TPYE_INTERNAL.voidOrder,
          od,
        ]),
        executeQuery(cancelledSalesA, [
          ORDER_PREPARATION_STATUS.CANCELLED,
          ORDER_TPYE_INTERNAL.voidOrder,
          ...advWin,
        ]),
        executeQuery(cardSalesN, [ORDER_TPYE_INTERNAL.confirmOrder, 1, od]),
        executeQuery(cardSalesA, [
          ORDER_TPYE_INTERNAL.confirmOrder,
          1,
          ...advWin,
        ]),
        OrderByTypeSalesPromise(
          ORDER_TYPE.Collection,
          payload.openingDate,
          shiftEndUtc,
        ),
        OrderByTypeSalesPromise(
          ORDER_TYPE.Delivery,
          payload.openingDate,
          shiftEndUtc,
        ),
        OrderByTypeSalesPromise(
          ORDER_TYPE.Dining,
          payload.openingDate,
          shiftEndUtc,
        ),
      ]);

      const refundedResult = mergeSumObject(refundedN, refundedA, [
        'totalSale',
        'totalTax',
        'subTotal',
        'discount',
        'delivery',
      ]);
      const cashRefundedResult = mergeSumObject(cashRefundedN, cashRefundedA, ['totalSale']);
      const cardRefundedResult = mergeSumObject(cardRefundedN, cardRefundedA, ['totalSale']);
      const customerServerd = mergeCountSale(
        customerServerdN,
        customerServerdA,
      );
      const customerNotServed = mergeCountSale(
        customerNotServedN,
        customerNotServedA,
      );
      const salesData = mergeSumObject(salesNRes, salesARes, [
        'netSale',
        'totalSale',
        'tax',
        'discount',
        'delivery',
        'deliveryCharges',
      ]);
      const cashSalesData = mergeSumObject(cashSalesNRes, cashSalesARes, [
        'totalSale',
        'tax',
      ]);
      const voidSalesData = mergeSumObject(voidSalesNRes, voidSalesARes, [
        'totalSale',
        'tax',
      ]);
      const cancelledSalesData = mergeSumObject(
        cancelledSalesNRes,
        cancelledSalesARes,
        ['totalSale', 'tax'],
      );
      const cardSalesData = mergeSumObject(cardSalesNRes, cardSalesARes, [
        'totalSale',
        'tax',
      ]);

      const reportData: any = {
        openingBalance: payload.openingBalance,
        grossSales: salesData.totalSale - (refundedResult.totalSale || 0),
        netSales:
          salesData.totalSale -
          (refundedResult.totalSale || 0) -
          (cashSalesData.tax +
            cardSalesData.tax -
            (refundedResult?.totalTax || 0)),
        deliveryCharges: salesData.delivery - (refundedResult.delivery || 0),
        totalDiscounts: salesData.discount - (refundedResult.discount || 0),
        totalTax: salesData.tax,
        cashSales: cashSalesData.totalSale,
        cardSales: cardSalesData.totalSale,
        cashRefunds: cashRefundedResult.totalSale || 0,
        cardRefunds: cardRefundedResult.totalSale || 0,
        cashTax: cashSalesData.tax,
        cardTax: cardSalesData.tax,
        collectionSales: collectionSales.totalSale,
        dinningSales: diningSales.totalSale,
        deliverySales: deliverySales.totalSale,
        voidSalesData: voidSalesData.totalSale,
        cancelledSalesData: cancelledSalesData.totalSale,
        totalRefunds: refundedResult.totalSale || 0,
        totalRefundedTax: refundedResult.totalTax || 0,
        expenses: 0,
        expectedCash: payload.expectedAmount,
        customerNotServed: customerNotServed.count,
        customerServerd: customerServerd.count,
      };

      return reportData;
    } catch (ex) {
      console.error('Error generating XZ report:', ex);
      throw ex;
    }
  }

  static async generateXZReport({
    isXReport,
    actualAmount,
    openingBalance: openingBalanceValue,
    date,
    openingTime: openingTimeValue,
    terminalName,
    employeeName,
    cashTrackingSale,
  }: {
    openingBalance: any;
    date: any;
    openingTime: any;
    isXReport: string;
    actualAmount: number;
    opening?: any;
    terminalName?: any;
    employeeName?: any;
    cashTrackingSale?: any;
  }) {
    const storeData: any = await getStorageData('store-config');
    const store = StoreDataMapper(JSON.parse(storeData));

    const shiftEndUtcGen = moment.utc().format();
    const shiftStartUtcGen = moment.utc(`${date} ${openingTimeValue}`).format();

    const reprintN = `SELECT id, code, noOfRePrints as count FROM Orders WHERE noOfRePrints > ?${excludeModifiedOrderSql()} AND Orders.date >= ?${normalNoAdvanceOrderTimeSql()}`;
    const reprintA = `SELECT id, code, noOfRePrints as count FROM Orders WHERE noOfRePrints > ?${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;
    const orderSourceN = `SELECT
        SUM(OrderPayments.totalAmount) as total,
        count(*) as count,
        Orders.orderSourceName
      FROM Orders
        INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
      WHERE Orders.isPaid = ?
        AND Orders.orderSourceId != ?
        ${excludeModifiedOrderSql()}
        AND Orders.date >= ?
        ${normalNoAdvanceOrderTimeSql()}
      GROUP BY Orders.orderSourceName`;
    const orderSourceA = `SELECT
        SUM(OrderPayments.totalAmount) as total,
        count(*) as count,
        Orders.orderSourceName
      FROM Orders
        INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
      WHERE Orders.isPaid = ?
        AND Orders.orderSourceId != ?
        ${excludeModifiedOrderSql()}
        ${advanceReportSliceSql()}
      GROUP BY Orders.orderSourceName`;
    const expensesSales = `SELECT SUM(CashExpenses.value) AS expenses FROM CashExpenses where date >= ?`;

    const ExpenseResult = await executeFetchCommand({
      sql: expensesSales,
      args: [moment.utc(`${date} ${openingTimeValue}`).format()],
      type: 'get',
    });
    try {
      // Fetch X/Z Report Data
      const reportData = await ReportsService.FetchXZReport({
        openingBalance: openingBalanceValue,
        expectedAmount:
          parseFloat(cashTrackingSale) +
          parseFloat(openingBalanceValue) -
          ExpenseResult.expenses,
        openingDate: moment.utc(`${date} ${openingTimeValue}`).format(),
      });

      const advWinGen = advanceReportSliceArgs(
        shiftStartUtcGen,
        shiftEndUtcGen,
      );
      const [reprintNRows, reprintARows] = await Promise.all([
        executeFetchCommand({
          sql: reprintN,
          args: [1, shiftStartUtcGen],
        }),
        executeFetchCommand({
          sql: reprintA,
          args: [1, ...advWinGen],
        }),
      ]);
      const reprintCountOrders = mergeGroupedRows(
        reprintNRows,
        reprintARows,
        (r: { id: number }) => String(r.id),
        ['count'],
      );
      const [orderSourceNRows, orderSourceARows] = await Promise.all([
        executeFetchCommand({
          sql: orderSourceN,
          args: [1, 0, shiftStartUtcGen],
        }),
        executeFetchCommand({
          sql: orderSourceA,
          args: [1, 0, ...advWinGen],
        }),
      ]);
      const salesByOrderSoruces = mergeGroupedRows(
        orderSourceNRows,
        orderSourceARows,
        (r: { orderSourceName: string }) => r.orderSourceName,
        ['total', 'count'],
      );

      // Fetch products and deals
      const productByCategories = await ReportsService.getProductsByCategories({
        date,
        openingTime: openingTimeValue,
      });
      const dealsProducts = await ReportsService.getDealsProducts({
        date,
        openingTime: openingTimeValue,
      });

      // Convert opening and closing times
      const openingDate = ConvertUTCDateToLocal(date);
      const openingTime = ConvertUTCTimeToLocal(openingTimeValue);
      const closingDateTime = moment().format('MM-DD-YYYY LT');

      // Create payload
      const payload = {
        openingTime: `${openingDate} ${openingTime}`,
        closingTime: closingDateTime,
        store,
        terminal: terminalName,
        reportLabel: isXReport === 'false' ? 'Z Read' : 'X Read',
        reportData,
        expenses: ExpenseResult.expenses,
        employee: employeeName,
        productByCateogries: productByCategories,
        dealsProducts,
        actualAmount,
        reprintCountOrders: reprintCountOrders ?? [],
        salesByOrderSoruces,
      } as any;

      return { payload };
    } catch (error) {
      console.error('Error generating report:', error);
      throw new Error('Failed to generate X/Z report');
    }
  }
  static async getSalesSummary(opening: any) {
    const initialState: any = {
      cashIn: 0,
      tips: 0,
      onlineReciepts: 0,
      expenses: 0,
      taxOnCash: 0,
      deliveryCharges: 0,
      expectedAmount: 0,
      cardTotal: 0,
      taxOnCard: 0,
      discount: 0,
      cusomterServed: 0,
      cusomterNotServed: 0,
    };

    const modifiedSales = (value: any) => {
      return value === null ? 0 : value;
    };

    const shiftEndUtc = moment.utc().format();
    const openingDateTime = moment
      .utc(`${opening?.date} ${opening?.openingTime}`)
      .format();
    const advWin = advanceReportSliceArgs(openingDateTime, shiftEndUtc);

    const InSalesOnCashN = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sales, SUM(OrderPayments.tax) AS tax, SUM(OrderPayments.deliveryCharges) AS deliveryCharges FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE OrderPayments.paymentMethodType=? AND Orders.isPaid=? AND Orders.refundedOrderId IS NULL${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const InSalesOnCashA = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sales, SUM(OrderPayments.tax) AS tax, SUM(OrderPayments.deliveryCharges) AS deliveryCharges FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE OrderPayments.paymentMethodType=? AND Orders.isPaid=? AND Orders.refundedOrderId IS NULL${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;
    const InSalesOnCardN = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sales, SUM(OrderPayments.tax) AS tax, SUM(OrderPayments.deliveryCharges) AS deliveryCharges FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE OrderPayments.paymentMethodType!=? AND Orders.isPaid=?${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const InSalesOnCardA = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sales, SUM(OrderPayments.tax) AS tax, SUM(OrderPayments.deliveryCharges) AS deliveryCharges FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE OrderPayments.paymentMethodType!=? AND Orders.isPaid=?${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;
    const OnlineSalesN = `SELECT SUM(OrderPayments.totalAmount) AS sales FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.source!=?${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const OnlineSalesA = `SELECT SUM(OrderPayments.totalAmount) AS sales FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.source!=?${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;
    const DiscountsSalesN = `SELECT SUM(OrderPayments.discount) AS sales FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.isPaid=? AND Orders.refundedOrderId IS NULL${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const DiscountsSalesA = `SELECT SUM(OrderPayments.discount) AS sales FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.isPaid=? AND Orders.refundedOrderId IS NULL${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;
    const DeliveryChargesN = `SELECT SUM(OrderPayments.customDeliveryCharges) AS sales FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.type=? AND Orders.isPaid=? AND Orders.refundedOrderId IS NULL${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const DeliveryChargesA = `SELECT SUM(OrderPayments.customDeliveryCharges) AS sales FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.type=? AND Orders.isPaid=? AND Orders.refundedOrderId IS NULL${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;
    const CustomerServedSalesN = `SELECT Count(*) AS count FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.orderPreparationStatus=? AND Orders.isPaid=?${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const CustomerServedSalesA = `SELECT Count(*) AS count FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.orderPreparationStatus=? AND Orders.isPaid=?${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;
    const NotCompletedSalesN = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount) AS sales FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.orderPreparationStatus NOT IN (?,?) AND Orders.status=? AND Orders.isPaid=?${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const NotCompletedSalesA = `SELECT Count(*) AS count, SUM(OrderPayments.totalAmount) AS sales FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.orderPreparationStatus NOT IN (?,?) AND Orders.status=? AND Orders.isPaid=?${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;
    const RefundedSalesN = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale, SUM(OrderPayments.discount) AS discount, SUM(OrderPayments.customDeliveryCharges) AS delivery FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.status=?${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const RefundedSalesA = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale, SUM(OrderPayments.discount) AS discount, SUM(OrderPayments.customDeliveryCharges) AS delivery FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.status=?${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;
    const RefundedCashSalesN = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.status=? AND OrderPayments.paymentMethodType=?${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const RefundedCashSalesA = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.status=? AND OrderPayments.paymentMethodType=?${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;
    const RefundedCardSalesN = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.status=? AND OrderPayments.paymentMethodType!=?${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const RefundedCardSalesA = `SELECT SUM(OrderPayments.totalAmount + COALESCE(OrderPayments.customDeliveryCharges, 0)) AS sale FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.status=? AND OrderPayments.paymentMethodType!=?${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;
    const TipsSalesN = `SELECT SUM(OrderPayments.tips) AS tips FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.isPaid=? AND Orders.refundedOrderId IS NULL${excludeModifiedOrderSql()} AND Orders.date>=?${normalNoAdvanceOrderTimeSql()}`;
    const TipsSalesA = `SELECT SUM(OrderPayments.tips) AS tips FROM Orders INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId WHERE Orders.isPaid=? AND Orders.refundedOrderId IS NULL${excludeModifiedOrderSql()}${advanceReportSliceSql()}`;
    const expensesSales = `SELECT SUM(CashExpenses.value) AS expense FROM CashExpenses where date >= ?`;
    try {
      const ExpenseResult = await executeFetchCommand({
        sql: expensesSales,
        args: [openingDateTime],
        type: 'get',
      });
      const [
        RefundedN,
        RefundedA,
        RefundedCashN,
        RefundedCashA,
        RefundedCardN,
        RefundedCardA,
        SalesOnCashN,
        SalesOnCashA,
        SalesOnCardN,
        SalesOnCardA,
        OnlineSalesNRes,
        OnlineSalesARes,
        DiscountsSalesNRes,
        DiscountsSalesARes,
        DeliverySalesNRes,
        DeliverySalesARes,
        CompletedServedN,
        CompletedServedA,
        NotCompletedN,
        NotCompletedA,
        tipsN,
        tipsA,
      ] = await Promise.all([
        executeFetchCommand({
          sql: RefundedSalesN,
          args: [ORDER_TPYE_INTERNAL.refundedOrder, openingDateTime],
          type: 'get',
        }),
        executeFetchCommand({
          sql: RefundedSalesA,
          args: [ORDER_TPYE_INTERNAL.refundedOrder, ...advWin],
          type: 'get',
        }),
        executeFetchCommand({
          sql: RefundedCashSalesN,
          args: [ORDER_TPYE_INTERNAL.refundedOrder, 1, openingDateTime],
          type: 'get',
        }),
        executeFetchCommand({
          sql: RefundedCashSalesA,
          args: [ORDER_TPYE_INTERNAL.refundedOrder, 1, ...advWin],
          type: 'get',
        }),
        executeFetchCommand({
          sql: RefundedCardSalesN,
          args: [ORDER_TPYE_INTERNAL.refundedOrder, 1, openingDateTime],
          type: 'get',
        }),
        executeFetchCommand({
          sql: RefundedCardSalesA,
          args: [ORDER_TPYE_INTERNAL.refundedOrder, 1, ...advWin],
          type: 'get',
        }),
        executeFetchCommand({
          sql: InSalesOnCashN,
          args: [1, 1, openingDateTime],
          type: 'get',
        }),
        executeFetchCommand({
          sql: InSalesOnCashA,
          args: [1, 1, ...advWin],
          type: 'get',
        }),
        executeFetchCommand({
          sql: InSalesOnCardN,
          args: [1, 1, openingDateTime],
          type: 'get',
        }),
        executeFetchCommand({
          sql: InSalesOnCardA,
          args: [1, 1, ...advWin],
          type: 'get',
        }),
        executeFetchCommand({
          sql: OnlineSalesN,
          args: [ORDER_SOURCE.POS, openingDateTime],
          type: 'get',
        }),
        executeFetchCommand({
          sql: OnlineSalesA,
          args: [ORDER_SOURCE.POS, ...advWin],
          type: 'get',
        }),
        executeFetchCommand({
          sql: DiscountsSalesN,
          args: [1, openingDateTime],
          type: 'get',
        }),
        executeFetchCommand({
          sql: DiscountsSalesA,
          args: [1, ...advWin],
          type: 'get',
        }),
        executeFetchCommand({
          sql: DeliveryChargesN,
          args: [ORDER_TYPE.Delivery, 1, openingDateTime],
          type: 'get',
        }),
        executeFetchCommand({
          sql: DeliveryChargesA,
          args: [ORDER_TYPE.Delivery, 1, ...advWin],
          type: 'get',
        }),
        executeFetchCommand({
          sql: CustomerServedSalesN,
          args: [ORDER_PREPARATION_STATUS.COMPLETED, 1, openingDateTime],
          type: 'get',
        }),
        executeFetchCommand({
          sql: CustomerServedSalesA,
          args: [ORDER_PREPARATION_STATUS.COMPLETED, 1, ...advWin],
          type: 'get',
        }),
        executeFetchCommand({
          sql: NotCompletedSalesN,
          args: [
            ORDER_PREPARATION_STATUS.COMPLETED,
            ORDER_PREPARATION_STATUS.CANCELLED,
            ORDER_TPYE_INTERNAL.confirmOrder,
            0,
            openingDateTime,
          ],
          type: 'get',
        }),
        executeFetchCommand({
          sql: NotCompletedSalesA,
          args: [
            ORDER_PREPARATION_STATUS.COMPLETED,
            ORDER_PREPARATION_STATUS.CANCELLED,
            ORDER_TPYE_INTERNAL.confirmOrder,
            0,
            ...advWin,
          ],
          type: 'get',
        }),
        executeFetchCommand({
          sql: TipsSalesN,
          args: [1, openingDateTime],
          type: 'get',
        }),
        executeFetchCommand({
          sql: TipsSalesA,
          args: [1, ...advWin],
          type: 'get',
        }),
      ]);

      const RefundedResult = mergeSumObject(RefundedN, RefundedA, [
        'sale',
        'discount',
        'delivery',
      ]);
      const RefundedCashResult = mergeSumObject(RefundedCashN, RefundedCashA, ['sale']);
      const RefundedCardResult = mergeSumObject(RefundedCardN, RefundedCardA, ['sale']);
      const SalesOnCash = mergeSumObject(SalesOnCashN, SalesOnCashA, [
        'sales',
        'tax',
        'deliveryCharges',
      ]);
      const SalesOnCard = mergeSumObject(SalesOnCardN, SalesOnCardA, [
        'sales',
        'tax',
        'deliveryCharges',
      ]);
      const OnlineSalesData = mergeSumObject(OnlineSalesNRes, OnlineSalesARes, [
        'sales',
      ]);
      const DiscountsSalesData = mergeSumObject(
        DiscountsSalesNRes,
        DiscountsSalesARes,
        ['sales'],
      );
      const DeliverySalesData = mergeSumObject(
        DeliverySalesNRes,
        DeliverySalesARes,
        ['sales'],
      );
      const CompletedServedSalesData = mergeCountSale(
        CompletedServedN,
        CompletedServedA,
      );
      const NotCompletedSalesData = mergeSumObject(
        NotCompletedN,
        NotCompletedA,
        ['count', 'sales'],
      );
      const tipsSales = mergeSumObject(tipsN, tipsA, ['tips']);

      const refundedAmount = modifiedSales(RefundedResult?.sale);
      const refundedCashAmount = modifiedSales(RefundedCashResult?.sale);
      const refundedCardAmount = modifiedSales(RefundedCardResult?.sale);
      const refundedDiscount = modifiedSales(RefundedResult?.discount);
      const cashSales = modifiedSales(SalesOnCash?.sales);

      const reportData: any = {
        cashIn: modifiedSales(SalesOnCash.sales),
        tips: tipsSales.tips,
        refundedCash: refundedCashAmount,
        refundedCard: refundedCardAmount,
        expenses: ExpenseResult.expense || 0,
        onlineReciepts: modifiedSales(OnlineSalesData?.sales),
        taxOnCash: modifiedSales(SalesOnCash?.tax),
        deliveryCharges: modifiedSales(
          DeliverySalesData?.sales - RefundedResult.delivery,
        ),
        expectedAmount:
          cashSales -
          refundedCashAmount -
          ExpenseResult.expense +
          parseFloat(opening.openingBalance),
        cardTotal: modifiedSales(SalesOnCard?.sales) - refundedCardAmount,
        taxOnCard: modifiedSales(SalesOnCard?.tax),
        discount: modifiedSales(DiscountsSalesData?.sales) - refundedDiscount,
        cusomterServed: modifiedSales(CompletedServedSalesData?.count),
        cusomterNotServed: modifiedSales(NotCompletedSalesData?.count),
      };

      return reportData;
    } catch (error) {
      return {
        isLoading: false,
        isError: true,
        data: initialState,
        isSuccess: false,
        error,
      };
    }
  }

  /**
   * Count and gross of orders in shift whose externalId is referenced by
   * another order's modifiedOrderId.
   */
  static async fetchModifiedSales(opening: any) {
    try {
      const shiftEndUtc = moment.utc().format();
      const openingDateTime = moment
        .utc(`${opening?.date} ${opening?.openingTime}`)
        .format();
      const sql = `
      SELECT
        COUNT(*) AS count,
        COALESCE(SUM(t.orderTotal), 0) AS gross
      FROM (
        SELECT
          o.id,
          COALESCE(SUM(op.totalAmount), 0) AS orderTotal
        FROM Orders o
        LEFT JOIN OrderPayments op ON op.orderId = o.id
        INNER JOIN Orders m ON m.modifiedOrderId = o.externalId
        WHERE o.date >= ?
          AND o.date <= ?
        GROUP BY o.id
      ) t;
    `;

      const result = await executeFetchCommand({
        sql,
        args: [openingDateTime, shiftEndUtc],
        type: 'get',
      });

      return {
        count: Number(result?.count ?? 0) || 0,
        gross: parseFloat(String(result?.gross ?? 0)) || 0,
      };
    } catch (error: any) {
      throw new Error(error?.message || 'Failed to fetch modified sales');
    }
  }

  /**
   * List base orders in shift that are referenced by some order's modifiedOrderId.
   */
  static async fetchModifiedSalesList(opening: any) {
    try {
      const shiftEndUtc = moment.utc().format();
      const openingDateTime = moment
        .utc(`${opening?.date} ${opening?.openingTime}`)
        .format();
      const sql = `
      SELECT
    m.id AS newOrderId,
    m.code AS newCode,
    m.date AS newDate,
    o.id AS oldOrderId,
    o.code AS oldCode,
    o.date AS oldDate,
    COALESCE((SELECT SUM(totalAmount) FROM OrderPayments WHERE orderId = m.id), 0) AS newTotal,
    COALESCE((SELECT SUM(totalAmount) FROM OrderPayments WHERE orderId = o.id), 0) AS oldTotal
FROM Orders o
INNER JOIN Orders m 
    ON o.modifiedOrderId = m.externalId
WHERE o.date >= ?
  AND o.date <= ?
ORDER BY o.date DESC;`;

      const rows = await executeFetchCommand({
        sql,
        args: [openingDateTime, shiftEndUtc],
        type: 'all',
      });

      return (rows || []).map((row: any) => ({
        newOrderId: row.newOrderId,
        newCode: row.newCode,
        newDate: row.newDate,
        oldOrderId: row.oldOrderId,
        oldCode: row.oldCode,
        oldDate: row.oldDate,
        newTotal: parseFloat(String(row.newTotal ?? 0)) || 0,
        oldTotal: parseFloat(String(row.oldTotal ?? 0)) || 0,
      }));
    } catch (error: any) {
      throw new Error(error?.message || 'Failed to fetch modified sales list');
    }
  }

  static getMasterSettings() {
    const settingsJSON = store.get('internalSettings');
    const settings = settingsJSON ? JSON.parse(settingsJSON) : {};
    return settings;
  }
}

export default ReportsService;
