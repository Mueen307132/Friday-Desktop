import moment from 'moment';
import {
  ORDER_PREPARATION_STATUS,
  ORDER_TPYE_INTERNAL,
} from '../../../utils/types';
import { sqLiteClient } from '..';
import { SQLiteDatabase } from '../types';
import { ringToneForOrder } from './printer.service';
import orderService from '../../../main/MasterSlaveServer/services/order.service';
import { store } from '../../events/storageEvents';
import { Waiter_ORDER_PREPARE_BELL_RING } from '../../../utils/SocketEvents';

export const fetchOrdersCountbyPrepration = async (
  type: number,
  orderPreparationStatus: number,
) => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const query = 'SELECT * FROM StoreShift ORDER BY ID DESC;';
  const todaysShift = await dB.get(query);

  // const openingDateTime = moment.utc(`${todaysShift?.date}`).format();
  const openingDateTime = moment
    .utc(`${todaysShift?.date} ${todaysShift?.openingTime}`)
    .format();
  if (orderPreparationStatus === 5) {
    if (Number(type) === -1) {
      const orders = await dB.get(
        'Select count(*) as total from Orders LEFT JOIN OrderCustomer ON Orders.id = OrderCustomer.orderId WHERE Orders.status=? AND Orders.date>=?',
        [1, openingDateTime],
      );
      return orders;
    }
    const orders = await dB.get(
      'Select count(*) as total from Orders LEFT JOIN OrderCustomer ON Orders.id = OrderCustomer.orderId WHERE type = ? AND Orders.status=? AND Orders.date>=?',
      [type, 1, openingDateTime],
    );

    return orders;
  } else {
    if (Number(type) === -1) {
      const orders = await dB.get(
        'Select count(*) as total from Orders LEFT JOIN OrderCustomer ON Orders.id = OrderCustomer.orderId WHERE Orders.orderPreparationStatus = ? AND Orders.status=? AND Orders.date>=?',
        [
          orderPreparationStatus,
          ORDER_TPYE_INTERNAL.confirmOrder,
          openingDateTime,
        ],
      );

      return orders;
    }
    const orders = await dB.get(
      'Select count(*) as total from Orders LEFT JOIN OrderCustomer ON Orders.id = OrderCustomer.orderId WHERE type = ? AND Orders.orderPreparationStatus = ? AND Orders.status=? AND Orders.date>=?',
      [
        type,
        orderPreparationStatus,
        ORDER_TPYE_INTERNAL.confirmOrder,
        openingDateTime,
      ],
    );

    return orders;
  }
};

export const fetchOrdersByTypeAndPrep = async (
  type: number,
  orderPreprationStatus: number,
) => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const query = 'SELECT * FROM StoreShift ORDER BY ID DESC;';
  const todaysShift = await dB.get(query);

  // const openingDateTime = moment.utc(`${todaysShift?.date}`).format();
  const openingDateTime = moment
    .utc(`${todaysShift?.date} ${todaysShift?.openingTime}`)
    .format();
  const baseQuery = `
    SELECT 
      Orders.date,
      Orders.advanceOrderTime,
      Orders.id,
      Orders.isPaid,
      Orders.code,
      Orders.pickupTime,
      Orders.source,
      Orders.storeId,
      Orders.type,
      Orders.customerLabel,
      Orders.terminalName,
      Orders.terminalId,
      Orders.orderPreparationStatus,
      OrderCustomer.firstName,
      OrderCustomer.lastName,
      SUM(OrderPayments.totalAmount) AS totalAmount,
      SUM(OrderPayments.tax) AS totalTax,
      SUM(OrderPayments.discount) AS totalDiscount
    FROM Orders
    LEFT JOIN OrderCustomer ON Orders.id = OrderCustomer.orderId
    INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
    WHERE Orders.status = ? AND Orders.date >= ?
  `;

  let queryWithType = baseQuery;

  if (Number(orderPreprationStatus) !== 5) {
    queryWithType += 'AND Orders.orderPreparationStatus = ?';
  }
  if (Number(type) !== -1) {
    queryWithType += ' AND Orders.type = ?';
  }

  queryWithType += `
    GROUP BY Orders.id
    ORDER BY Orders.date DESC;
  `;

  const params =
    Number(orderPreprationStatus) === 5
      ? [1, openingDateTime]
      : [
          ORDER_TPYE_INTERNAL.confirmOrder,
          openingDateTime,
          orderPreprationStatus,
        ];

  if (Number(type) !== -1) {
    params.push(type);
  }

  const orders = await dB.all(queryWithType, params);

  return orders.map((order: any) => ({
    ...order,
    totalAmount: parseFloat(order.totalAmount?.toFixed(2)),
    totalTax: parseFloat(order.totalTax?.toFixed(2)),
    totalDiscount: parseFloat(order.totalDiscount?.toFixed(2)),
  }));
};

export const updateOrderPreparationStatus = async (
  orderId: number,
  categories: number[],
  orderPreparationStatus: number,
  io?: any,
) => {
  const dB = sqLiteClient.dB as SQLiteDatabase;

  // Update remainingQuantity for the products in specific categories
  const updateRemainingQuantitySql = `
    UPDATE OrderProducts
    SET remainingQuantity = 0
    WHERE orderId = ? AND categoryId IN (${categories.join(', ')})`;

  const updateRemainingQuantityArgs = [orderId];

  // Check if there are any products with remainingQuantity > 0
  const checkRemainingProductsSql = `
    SELECT id FROM OrderProducts
    WHERE orderId = ? AND remainingQuantity > 0`;
  const checkRemainingProductsArgs = [orderId];

  try {
    // Update the remainingQuantity
    await dB.run(updateRemainingQuantitySql, updateRemainingQuantityArgs);

    // Check for remaining products with quantity > 0
    const remainingProducts = await dB.all(
      checkRemainingProductsSql,
      checkRemainingProductsArgs,
    );
    const storeSettings = JSON.parse(store.get('internalSettings') || '{}');
    let orderPaymentStatus = false;
    if (Boolean(storeSettings?.byPassKitchenStatus) === true) {
      const paymentStatusSql = `
      SELECT isPaid FROM Orders WHERE id = ? AND isPaid = 1
      `;
      const paymentStatusArgs = [orderId];
      const paymentStatus = await dB.get(paymentStatusSql, paymentStatusArgs);
      if (paymentStatus && paymentStatus.isPaid === 1) {
        orderPaymentStatus = true;
      }
    }
    // If no products have remainingQuantity > 0, update order status
    if (remainingProducts.length === 0 && !orderPaymentStatus) {
      const updateSql = `
        UPDATE Orders
        SET orderPreparationStatus = ?
        WHERE id = ?`;
      const updateArgs = [orderPreparationStatus, orderId];

      await dB.run(updateSql, updateArgs);
      ringToneForOrder();
      io.emit(Waiter_ORDER_PREPARE_BELL_RING);
    }

    return true;
  } catch (error) {
    console.error('Error updating order preparation status:', error);
    return false;
  }
};

export const updateParkOrderPreparationStatus = async (
  orderId: number,
  categories: number[],
) => {
  const dB = sqLiteClient.dB as SQLiteDatabase;

  // Update remainingQuantity for the products in specific categories
  const updateRemainingQuantitySql = `
    UPDATE OrderProducts
    SET remainingQuantity = 0
    WHERE orderId = ? AND categoryId IN (${categories.join(', ')})`;

  const updateRemainingQuantityArgs = [orderId];

  try {
    await dB.run(updateRemainingQuantitySql, updateRemainingQuantityArgs);

    return true;
  } catch (error) {
    console.error('Error updating park order preparation status:', error);
    return false;
  }
};

export const updateProductPreparationStatus = async (
  orderId: number,
  prodId: number,
  isPark: boolean,
  orderPreparationStatus: number,
  io?: any,
) => {
  const dB = sqLiteClient.dB as SQLiteDatabase;

  // Update remainingQuantity for the products in specific categories
  const updateRemainingQuantitySql = `
    UPDATE OrderProducts
    SET remainingQuantity = 0
    WHERE orderId = ? AND productId = ?`;

  const updateRemainingQuantityArgs = [orderId, prodId];
  const checkRemainingProductsSql = `
  SELECT id FROM OrderProducts
  WHERE orderId = ? AND remainingQuantity > 0`;
  const checkRemainingProductsArgs = [orderId];
  try {
    await dB.run(updateRemainingQuantitySql, updateRemainingQuantityArgs);
    const remainingProducts = await dB.all(
      checkRemainingProductsSql,
      checkRemainingProductsArgs,
    );
    const storeSettings = JSON.parse(store.get('internalSettings') || '{}');
    let orderPaymentStatus = false;
    if (Boolean(storeSettings?.byPassKitchenStatus) === true) {
      const paymentStatusSql = `
      SELECT isPaid FROM Orders WHERE id = ? AND isPaid = 1
      `;
      const paymentStatusArgs = [orderId];
      const paymentStatus = await dB.get(paymentStatusSql, paymentStatusArgs);
      if (paymentStatus && paymentStatus.isPaid === 1) {
        orderPaymentStatus = true;
      }
    }
    // If no products have remainingQuantity > 0, update order status
    if (remainingProducts.length === 0 && !orderPaymentStatus) {
      const updateSql = `
        UPDATE Orders
        SET orderPreparationStatus = ?
        WHERE id = ?`;
      const updateArgs = [orderPreparationStatus, orderId];

      await dB.run(updateSql, updateArgs);
      ringToneForOrder();
      io?.emit(Waiter_ORDER_PREPARE_BELL_RING);
    }
    return true;
  } catch (error) {
    console.error('Error updating park order preparation status:', error);
    return false;
  }
};

export const updateOrderArrayPreparationStatus = async (
  orderIds: number[],
  orderPreparationStatus: number,
  isPark?: any,
  employeeId?: string,
) => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const updateSql = !isPark
    ? `
    UPDATE Orders
    SET orderPreparationStatus = ?
    WHERE id IN (${orderIds.toString()})`
    : `
    UPDATE Orders
    SET orderPreparationStatus = ?,
    status = 4
    WHERE id IN (${orderIds.toString()})`;

  const updateArgs = [orderPreparationStatus];
  if (orderPreparationStatus === 25 && employeeId) {
    orderService.checkandAddLogs({
      voidData: { reason: 'Order Cancelled', employeeId, orderIds },
    });
  }
  try {
    await dB.run(updateSql, updateArgs);
    return true;
  } catch (error) {
    console.error('Error updating order preparation status:', error);
    return false;
  }
};
export const revertOrderToKitchenOnRecall = async (
  orderId: number,
): Promise<boolean> => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  try {
    const order: { orderPreparationStatus: number } | undefined = await dB?.get(
      'SELECT orderPreparationStatus FROM Orders WHERE id = ?',
      [orderId],
    );
    if (!order) return false;

    const readyToCompleteStatuses = [
      ORDER_PREPARATION_STATUS.READY_TO_COLLECT,
      ORDER_PREPARATION_STATUS.COMPLETED,
    ];
    if (readyToCompleteStatuses.includes(order.orderPreparationStatus)) {
      await dB.run(
        'UPDATE Orders SET orderPreparationStatus = ? WHERE id = ?',
        [ORDER_PREPARATION_STATUS.IN_KITCHEN, orderId],
      );
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error reverting order to kitchen on recall:', error);
    return false;
  }
};
