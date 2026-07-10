import moment from 'moment';

import {
  insertOrder,
  fetchOrders,
  fetchActiveOrdersSimplified,
  fetchOrdersInShiftSimplified,
  updateProductRemainingQuantity,
  deleteOrderById,
  fetchCustomerByOrderId,
  fetchSingleOrder,
  updatePaymentForUnpaid,
  updateReprintCount,
  updateRefundedStatus,
  updateParkOrderAsComplete,
  addTaxInvoiceNumber,
  advancePaidModifyRefundReplace,
  type ShiftOrderSummary,
} from '../../Database/Services/order.service';
import { REFRESH_KDS_ORDERS } from '../../../utils/SocketEvents';

import {
  fetchOrdersByTypeAndPrep,
  fetchOrdersCountbyPrepration,
  updateOrderArrayPreparationStatus,
  updateOrderPreparationStatus,
  updateParkOrderPreparationStatus,
  updateProductPreparationStatus,
} from '../../Database/Services/orderStatus.service';
import {
  ORDER_PREPARATION_STATUS,
  ORDER_TPYE_INTERNAL,
  ORDER_TYPE,
  TERMINAL_CONFIG,
} from '../../../utils/types';
import masterSocket from '../masterSocket';
import executeFetchCommand, { SQLiteDatabase } from './servicesHelper';
import {
  getStorageData,
  getTaxesList,
  imageUrlConverter,
  store,
} from '../../../shared/serverHelpers';
import {
  StoreShiftList,
  updateOrderCode,
} from '../../Database/Services/shift.service';
import { getURLForImage } from '../..//Database/Services/printer.service';
import { verifyEmployee } from '../..//Database/Services/employee.service';
import { sqLiteClient } from '../../../main/Database';
import InsertInTransaction from '../../../main/Database/Generics';

const normalizeParkItems = (parkItems?: any) =>
  Array.isArray(parkItems)
    ? parkItems
    : parkItems
      ? Object.values(parkItems)
      : [];
const shouldRefreshKdsOrders = (
  orderProducts: any[],
  parkItems?: any,
): boolean => {
  const normalizedParkItems = normalizeParkItems(parkItems);

  if (!Array.isArray(orderProducts) || orderProducts.length === 0) {
    return false;
  }

  if (!normalizedParkItems.length) {
    return true;
  }

  const parkMap = new Map(
    normalizedParkItems
      .filter((item: any) => Boolean(item?.internalId))
      .map((item: any) => [item.internalId, item]),
  );

  for (const product of orderProducts) {
    const internalId = product?.internalId;
    if (!internalId) {
      return true;
    }
    const parkedItem = parkMap.get(internalId);
    const productQty = Number(product?.quantity ?? 0);
    const parkedQty = Number(parkedItem?.quantity ?? 0);
    if (!parkedItem || productQty !== parkedQty) {
      return true;
    }
  }

  const productIdSet = new Set(
    orderProducts
      .map((product: any) => product?.internalId)
      .filter((id: any) => Boolean(id)),
  );

  return normalizedParkItems.some(
    (parked: any) => parked?.internalId && !productIdSet.has(parked.internalId),
  );
};
const getChangedCategoriesForKds = (
  orderProducts: any[],
  parkItems?: any,
): number[] => {
  const normalizedParkItems = normalizeParkItems(parkItems);
  const changedCategories = new Set<number>();

  const parkMap = new Map(
    normalizedParkItems
      .filter((item: any) => Boolean(item?.internalId))
      .map((item: any) => [item.internalId, item]),
  );

  orderProducts?.forEach((product: any) => {
    const categoryId =
      product?.category?.id ??
      product?.categoryId ??
      product?.category?.categoryId ??
      0;
    const internalId = product?.internalId;
    if (!internalId) {
      if (categoryId) changedCategories.add(categoryId);
      return;
    }
    const parkedItem = parkMap.get(internalId);
    const productQty = Number(product?.quantity ?? 0);
    const parkedQty = Number(parkedItem?.quantity ?? 0);
    if (!parkedItem || productQty !== parkedQty) {
      if (categoryId) changedCategories.add(categoryId);
    }
  });

  const productInternalIds = new Set(
    orderProducts
      ?.map((product: any) => product?.internalId)
      ?.filter((id: any) => Boolean(id)),
  );

  normalizedParkItems.forEach((parked: any) => {
    const categoryId = parked?.categoryId ?? parked?.category?.id ?? 0;
    if (
      parked?.internalId &&
      !productInternalIds.has(parked.internalId) &&
      categoryId
    ) {
      changedCategories.add(categoryId);
    }
  });

  return Array.from(changedCategories);
};
class OrderService {
  static async createOrderCaller(
    order: any,
    orderPayment: any,
    orderProducts: any,
    orderCustomer: any,
    parkItems?: any,
  ) {
    try {
      const orderResult = await insertOrder(
        order,
        orderPayment,
        orderProducts,
        orderCustomer,
      );
      const shouldNotifyKds = shouldRefreshKdsOrders(
        Array.isArray(orderProducts) ? orderProducts : [],
        parkItems,
      );
      const categoriesChanged = getChangedCategoriesForKds(
        Array.isArray(orderProducts) ? orderProducts : [],
        parkItems,
      );

      if (
        order.status !== 6 &&
        order.status !== 3 &&
        order.status !== 1 &&
        shouldNotifyKds
      ) {
        masterSocket.emit(REFRESH_KDS_ORDERS, {
          orderId: orderResult?.id,
          isParked: order?.isParkOrder,
          categoriesChanged,
        });
      }

      return orderResult;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async advancePaidModifyCheckoutCaller(body: {
    originalOrderId: number;
    loyaltyDiscounts?: any[];
    orderProducts?: any[];
    orderCustomer?: any;
    order?: any;
    orderPayment?: any;
  }) {
    try {
      return await advancePaidModifyRefundReplace({
        originalOrderId: body.originalOrderId,
        order: body.order,
        orderPayment: body.orderPayment,
        orderProducts: body.orderProducts || [],
        orderCustomer: body.orderCustomer ?? null,
      });
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async fetchOrdersCaller({
    isRefunded = false,
    employeeId,
  }: {
    isRefunded: boolean;
    employeeId?: any;
  }) {
    try {
      const allOrders = await fetchOrders({ isRefunded });
      if (!allOrders) throw new Error('No Order found!');
      return allOrders;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
  static async fetchShiftOrdersCaller(params?: { type?: string }) {
    try {
      const type = params?.type?.toLowerCase();
      let orders: ShiftOrderSummary[];
      if (type === 'active') {
        orders = await fetchActiveOrdersSimplified();
      } else {
        orders = await fetchOrdersInShiftSimplified();
      }
      if (type === 'active') {
        return orders.map((order) => ({
          ...order,
          orderProducts: order.orderProducts.filter(
            (p: any) => Number(p.remainingQuantity ) > 0,
          ),
        }));
      }
      return orders;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
  //
  static async FetchStoreShiftList() {
    try {
      const allShifts = await StoreShiftList();
      if (!allShifts) throw new Error('No Order found!');
      return allShifts;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
  static async updateProductRemainingQuantityCaller(params: {
    orderProductIds: number[];
    orderId: number;
    type: 'bump' | 'recall';
  }) {
    try {
      const result = await updateProductRemainingQuantity(params);
      masterSocket.emit(REFRESH_KDS_ORDERS, {
        orderId: params.orderId,
        isParked: false,
      });
      return result;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
  static async updateOrderCodeCaller() {
    try {
      const allOrders = await updateOrderCode();
      return allOrders;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
  //
  static async deleteOrderByIdCaller(orderId: number) {
    try {
      const deletedOrder = await deleteOrderById(orderId);
      return deletedOrder;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async fetchCustomerByOrderIdCaller(orderId: number) {
    try {
      const orderByCustomer = await fetchCustomerByOrderId(orderId);
      if (!orderByCustomer) throw new Error(`No Order record found!`);
      return orderByCustomer;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async fetchSingleOrderCaller(
    orderId: number,
    type?: string,
    employeeId?: any,
  ) {
    try {
      const foundOrder = orderId
        ? await fetchSingleOrder({ orderId, type })
        : null;
      if (!foundOrder) throw new Error('Order not found!');
      return foundOrder;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static updatePaymentForUnpaidCaller = async (request: {
    orderId: number;
    paymentMethodId: number;
    paymentMethodName: string;
    paymentMethodType: number;
    changedAmount: number;
    paidAmount: number;
    terminalConfig?: TERMINAL_CONFIG;
    gatewayPaymentAmount?: number;
  }) => {
    try {
      const updatedPaymentForUnpaid = await updatePaymentForUnpaid(request);
      return updatedPaymentForUnpaid;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  };

  static async updateReprintCountCaller(orderId: number) {
    try {
      const updatedReprintCount = await updateReprintCount(orderId);
      if (!updatedReprintCount) throw new Error(`No Order record found!`);
      return updatedReprintCount;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async updateRefundedStatusCaller(orderId: number, productIds: any[]) {
    try {
      const updatedRefundedStatus = await updateRefundedStatus({
        orderId,
        productIds,
      });
      if (!updatedRefundedStatus) throw new Error(`No refund record found!`);
      return updatedRefundedStatus;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async updateParkOrderAsCompleteCaller(orderId: number) {
    try {
      const updatedParkOrderAsComplete =
        await updateParkOrderAsComplete(orderId);
      if (!updatedParkOrderAsComplete)
        throw new Error(`No order record found!`);
      return updatedParkOrderAsComplete;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async addTaxInvoiceNumberCaller({
    orderId,
    invoiceNumber,
  }: {
    orderId: number;
    invoiceNumber: string;
  }) {
    try {
      const updatedParkOrderAsComplete = await addTaxInvoiceNumber({
        orderId,
        invoiceNumber,
      });
      if (!updatedParkOrderAsComplete)
        throw new Error(`No order record found!`);
      return updatedParkOrderAsComplete;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async fetchOrdersCountbyPreprationCaller({
    type,
    orderPreparationStatus,
    employeeId,
  }: {
    type: number;
    orderPreparationStatus: number;
    employeeId?: any;
  }) {
    try {
      const OrdersCountbyPrepration = await fetchOrdersCountbyPrepration(
        type,
        orderPreparationStatus,
      );

      return OrdersCountbyPrepration;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async fetchOrdersCountSummary(
    // orderType: (typeof ORDER_TYPE)[keyof typeof ORDER_TYPE],
    orderType: any,
    employeeId?: any,
  ) {
    try {
      const results = await Promise.all([
        OrderService.fetchOrdersCountbyPreprationCaller({
          type: orderType,
          orderPreparationStatus: ORDER_PREPARATION_STATUS.NEW_ORDER,
          employeeId,
        }),
        OrderService.fetchOrdersCountbyPreprationCaller({
          type: orderType,
          orderPreparationStatus: ORDER_PREPARATION_STATUS.IN_KITCHEN,
          employeeId,
        }),
        OrderService.fetchOrdersCountbyPreprationCaller({
          type: orderType,
          orderPreparationStatus: ORDER_PREPARATION_STATUS.READY_TO_COLLECT,
          employeeId,
        }),
        OrderService.fetchOrdersCountbyPreprationCaller({
          type: orderType,
          orderPreparationStatus: ORDER_PREPARATION_STATUS.COMPLETED,
          employeeId,
        }),
        OrderService.fetchOrdersCountbyPreprationCaller({
          type: orderType,
          orderPreparationStatus: ORDER_PREPARATION_STATUS.CANCELLED,
          employeeId,
        }),
        OrderService.fetchOrdersCountbyPreprationCaller({
          type: orderType,
          orderPreparationStatus: ORDER_PREPARATION_STATUS.PARK_ORDER,
          employeeId,
        }),
      ]);

      return {
        newOrder: results[0]?.total ?? null,
        inKitchen: results[1]?.total ?? null,
        readyToCollect: results[2]?.total ?? null,
        completed: results[3]?.total ?? null,
        cancelled: results[4]?.total ?? null,
        parkOrders: results[5]?.total ?? null,
      };
    } catch (error) {
      console.error('Error fetching orders summary:', error);
      throw new Error('Failed to fetch orders summary');
    }
  }

  static async fetchOrdersByTypeAndPrepCaller({
    type,
    orderPreparationStatus,
    employeeId,
  }: {
    type: number;
    orderPreparationStatus: number;
    employeeId?: any;
  }) {
    try {
      const orderPreparation = await fetchOrdersByTypeAndPrep(
        type,
        orderPreparationStatus,
      );
      return orderPreparation;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async printLastOrder() {
    try {
      const results = await executeFetchCommand({
        sql: 'SELECT * FROM orders WHERE isPaid=1 AND refundedOrderID IS NULL ORDER BY id DESC LIMIT 1',
        type: 'all',
      });
      if (!results) throw new Error('Order not found!');

      return results;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async updateOrderPreparationStatusCaller(
    orderId: number,
    categories: number[],
    orderPreparationStatus: number,
  ) {
    try {
      const orderPreparation = await updateOrderPreparationStatus(
        orderId,
        categories,
        orderPreparationStatus,
      );
      return orderPreparation;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async updateParkOrderPreparationStatusCaller(
    orderId: number,
    categories: number[],
  ) {
    try {
      const orderPreparation = await updateParkOrderPreparationStatus(
        orderId,
        categories,
      );
      return orderPreparation;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async updateProductPreparationStatusCaller(
    orderId: number,
    prodId: number,
    isPark: boolean,
    orderPreparationStatus: number,
  ) {
    try {
      const orderPreparation = await updateProductPreparationStatus(
        orderId,
        prodId,
        isPark,
        orderPreparationStatus,
      );
      return orderPreparation;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async updateOrderArrayPreparationStatusCaller(
    orderIds: number[],
    orderPreparationStatus: number,
    employeeId?: any,
    isPark?: any,
  ) {
    try {
      const orderPreparation = await updateOrderArrayPreparationStatus(
        orderIds,
        orderPreparationStatus,
        isPark,
        employeeId,
      );
      if (orderPreparationStatus === ORDER_PREPARATION_STATUS.CANCELLED) {
        masterSocket.emit('on-cancel-order', { orderIds });
        orderIds.forEach((orderId) => {
          masterSocket.emit(REFRESH_KDS_ORDERS, { orderId, isParked: false });
        });
      }

      return orderPreparation;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async moveAdvanceOrderToKitchenCaller(
    orderId: number,
    employeeId?: any,
  ) {
    try {
      const order = await fetchSingleOrder({ orderId });
      const categoriesChanged = [
        ...new Set(
          (order?.orderProducts ?? [])
            .map((p: any) => Number(p?.category?.id ?? p?.categoryId ?? 0))
            .filter((id: number) => id > 0),
        ),
      ];

      const result = await OrderService.updateOrderArrayPreparationStatusCaller(
        [orderId],
        ORDER_PREPARATION_STATUS.IN_KITCHEN,
        employeeId,
        true,
      );
      masterSocket.emit(REFRESH_KDS_ORDERS, {
        orderId,
        isParked: true,
        categoriesChanged,
      });
      return result;
    } catch (error: any) {
      throw new Error(error?.message || 'Failed to move advance order');
    }
  }

  static async fetchAdvanceOrdersList() {
    try {
      const sql = `
        SELECT
          Orders.id,
          Orders.code,
          Orders.type,
          Orders.status,
          Orders.orderPreparationStatus,
          Orders.date,
          Orders.advanceOrderTime,
          Orders.pickupTime,
          Orders.isPaid,
          Orders.refundedOrderId,
          SUM(OrderPayments.totalAmount) AS totalAmount,
          OrderCustomer.firstName,
          OrderCustomer.lastName,
          OrderCustomer.phoneNumber
        FROM Orders
        INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
        LEFT JOIN OrderCustomer ON Orders.id = OrderCustomer.orderId
        WHERE Orders.advanceOrderTime IS NOT NULL
          AND TRIM(Orders.advanceOrderTime) != ''
          AND (
            Orders.modifiedOrderId IS NULL
            OR TRIM(Orders.modifiedOrderId) = ''
          )
        GROUP BY Orders.id
        ORDER BY Orders.advanceOrderTime ASC
      `;
      const rows = await executeFetchCommand({ sql, args: [], type: 'all' });
      return (rows || []).map((row: any) => ({
        id: row.id,
        code: row.code,
        type: row.type,
        status: row.status,
        orderPreparationStatus: row.orderPreparationStatus,
        orderDate: row.date,
        advanceOrderTime: row.advanceOrderTime,
        pickupTime: row.pickupTime,
        isPaid: row.isPaid,
        refundedOrderId: row.refundedOrderId ?? null,
        totalAmount: row.totalAmount,
        customerName:
          row.firstName || row.lastName
            ? `${row.firstName || ''} ${row.lastName || ''}`.trim()
            : 'Guest',
        phoneNumber: row.phoneNumber ?? '',
      }));
    } catch (error: any) {
      throw new Error(error?.message || 'Failed to fetch advance orders');
    }
  }

  static async fetchTransactionsHistory({ employeeId }: { employeeId?: any }) {
    type ORDER_TRANSACTION = {
      customer: string;
      orderCode: string;
      paymentMethod: number;
      prodcuts: string;
      isSynced: boolean;
      status: (typeof ORDER_TPYE_INTERNAL)[keyof typeof ORDER_TPYE_INTERNAL];
      type: (typeof ORDER_TYPE)[keyof typeof ORDER_TYPE];
      time: string;
      total: number;
      id: number;
      isRefunded: boolean;
    };

    function segregateDataByDate(data: ORDER_TRANSACTION[]) {
      return data.reduce((acc: { [key: string]: ORDER_TRANSACTION[] }, obj) => {
        const { time } = obj;
        const date = moment(time).format('dddd, MMMM D');
        if (!acc[date]) {
          acc[date] = [];
        }
        acc[date].push(obj);
        return acc;
      }, {});
    }

    try {
      const todaysShift = await executeFetchCommand({
        sql: 'SELECT * FROM StoreShift ORDER BY ID DESC LIMIT 1',
        type: 'all',
      });

      if (!todaysShift?.length) {
        throw new Error('No store shift data available.');
      }

      const openingDateTime = moment
        .utc(`${todaysShift[0].date} ${todaysShift[0].openingTime}`)
        .format();

      const ordersArgs = [
        ORDER_TPYE_INTERNAL.refundedOrder,
        ORDER_TPYE_INTERNAL.parkOrder,
        openingDateTime,
        openingDateTime,
        ORDER_PREPARATION_STATUS.PARK_ORDER,
      ];
      const employeeFilter = employeeId ? 'AND Orders.employeeId = ?' : '';
      if (employeeId) ordersArgs.push(employeeId);

      const ordersQuery = `
    SELECT
      Orders.id,
      Orders.code,
      Orders.isRefunded,
      Orders.type,
      Orders.isSynced,
      Orders.status,
      Orders.date,
      Orders.terminalId,
      SUM(OrderPayments.totalAmount) AS totalAmount,
      GROUP_CONCAT(OrderPayments.paymentMethodId) AS paymentMethodIds,
      GROUP_CONCAT(OrderPayments.paymentMethodName) AS paymentMethodNames,
      GROUP_CONCAT(OrderPayments.paymentMethodType) AS paymentMethodTypes,
      SUM(OrderPayments.deliveryCharges) AS deliveryCharges,
      SUM(OrderPayments.subTotal) AS subTotal,
      SUM(OrderPayments.tax) AS tax,
      SUM(OrderPayments.discount) AS discount,
      SUM(OrderPayments.changedAmount) AS changedAmount,
      SUM(OrderPayments.paidAmount) AS paidAmount,
      SUM(OrderPayments.isRefunded) AS isPaymentRefunded,
      SUM(OrderPayments.tips) AS tips,
      SUM(OrderPayments.customDeliveryCharges) AS customDeliveryCharges,
      OrderCustomer.firstName,
      OrderCustomer.lastName
    FROM Orders
    INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
    LEFT JOIN OrderCustomer ON Orders.id = OrderCustomer.orderId
    WHERE Orders.status NOT IN (?, ?)
        AND (
          Orders.date >= ?
          OR (TRIM(COALESCE(Orders.advanceOrderTime,'')) != '' AND Orders.advanceOrderTime >= ?)
        )
        AND (
          Orders.modifiedOrderId IS NULL
          OR TRIM(Orders.modifiedOrderId) = ''
        )
        AND NOT (
          TRIM(COALESCE(Orders.advanceOrderTime, '')) != ''
          AND Orders.orderPreparationStatus = ?
        )
        ${employeeFilter}
    GROUP BY Orders.id, Orders.code, Orders.isRefunded,Orders.terminalId, Orders.type, Orders.isSynced, Orders.status, Orders.date, OrderCustomer.firstName, OrderCustomer.lastName
    ORDER BY Orders.code DESC;
  `;

      const orders = await executeFetchCommand({
        sql: ordersQuery,
        args: ordersArgs,
        type: 'all',
      });

      // Map the orders data
      const mappedData = orders.map((order: any) => ({
        customer:
          order.firstName === null
            ? 'Guest Customer'
            : `${order.firstName} ${order.lastName}`,
        time: order.date,
        total: order.totalAmount,
        id: order.id,
        paymentMethod: order.paymentMethodType,
        prodcuts: '-',
        code: order.code,
        type: order.type,
        status: order.status,
        isSynced: order.isSynced,
        isRefunded: Boolean(order.isRefunded),
      }));

      // Query to fetch refund orders
      const refundOrdersQuery = `SELECT Orders.id,Orders.terminalId, Orders.code ,Orders.isRefunded, Orders.type,Orders.refundedOrderId, Orders.isSynced, Orders.status, Orders.date , OrderPayments.totalAmount, OrderCustomer.firstName, OrderCustomer.lastName, OrderPayments.paymentMethodType FROM Orders
  INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
  LEFT JOIN OrderCustomer ON Orders.id = OrderCustomer.orderId
  WHERE Orders.refundedOrderId IS NOT NULL
    AND (Orders.date>=? OR (TRIM(COALESCE(Orders.advanceOrderTime,'')) != '' AND Orders.advanceOrderTime >= ?))
    AND (Orders.modifiedOrderId IS NULL OR TRIM(Orders.modifiedOrderId) = '')
    AND NOT (
      TRIM(COALESCE(Orders.advanceOrderTime, '')) != ''
      AND Orders.orderPreparationStatus = ${ORDER_PREPARATION_STATUS.PARK_ORDER}
    )
  ORDER BY Orders.code DESC;`;

      const refundOrders = await executeFetchCommand({
        sql: refundOrdersQuery,
        args: [openingDateTime, openingDateTime],
        type: 'all',
      });

      // Map the refund orders data
      const mappedRefundData = refundOrders.map((order: any) => ({
        customer:
          order.firstName === null
            ? 'Guest Customer'
            : `${order.firstName} ${order.lastName}`,
        time: order.date,
        total: order.totalAmount,
        id: order.id,
        paymentMethod: order.paymentMethodType,
        prodcuts: '-',
        code: order.code,
        type: order.type,
        status: order.status,
        isSynced: order.isSynced,
        isRefunded: Boolean(order.isRefunded),
        refundedOrderId: order.refundedOrderId,
      }));

      // Return the result
      return {
        data: segregateDataByDate(mappedData),
        refundData: mappedRefundData,
      };
    } catch (error: any) {
      throw new Error(`Failed to fetch transactions: ${error.message}`);
    }
  }

  static async fetchAllTransactions({ type, searchString }: any) {
    // Function to segregate data by date
    const segregateDataByDate = (data: any) => {
      return data.reduce((acc: any, item: any) => {
        const date = moment(item.time).format('YYYY-MM-DD');
        if (!acc[date]) {
          acc[date] = [];
        }
        acc[date].push(item);
        return acc;
      }, {});
    };

    try {
      const query =
        'SELECT * FROM StoreShift WHERE isMaster=1 ORDER BY ID DESC;';
      const todaysShift = await executeFetchCommand({
        sql: query,
        args: [],
        type: 'get',
      });

      const openingDateTime = moment
        .utc(`${todaysShift?.date} ${todaysShift?.openingTime}`)
        .format('YYYY-MM-DD HH:mm:ss');

      // ========== QUERY 1: SIMPLE ORDERS (Regular orders with date >= opening time) ==========
      const simpleOrdersQuery = `
        SELECT 
          Orders.id, 
          Orders.code, 
          Orders.isRefunded, 
          Orders.type, 
          Orders.isSynced, 
          Orders.status, 
          Orders.date, 
          Orders.terminalId,
          SUM(OrderPayments.totalAmount) AS totalAmount, 
          GROUP_CONCAT(OrderPayments.paymentMethodId) AS paymentMethodIds, 
          GROUP_CONCAT(OrderPayments.paymentMethodName) AS paymentMethodNames, 
          GROUP_CONCAT(OrderPayments.paymentMethodType) AS paymentMethodTypes, 
          SUM(OrderPayments.deliveryCharges) AS deliveryCharges, 
          SUM(OrderPayments.subTotal) AS subTotal, 
          SUM(OrderPayments.tax) AS tax, 
          SUM(OrderPayments.discount) AS discount, 
          SUM(OrderPayments.changedAmount) AS changedAmount, 
          SUM(OrderPayments.paidAmount) AS paidAmount, 
          SUM(OrderPayments.isRefunded) AS isPaymentRefunded, 
          SUM(OrderPayments.tips) AS tips, 
          SUM(OrderPayments.customDeliveryCharges) AS customDeliveryCharges, 
          OrderCustomer.firstName, 
          OrderCustomer.lastName
        FROM Orders
        INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
        LEFT JOIN OrderCustomer ON Orders.id = OrderCustomer.orderId
        WHERE Orders.status NOT IN (?, ?)
          AND Orders.date >= ?
          AND Orders.isPaid = 1
          AND Orders.refundedOrderId IS NULL
          AND (Orders.modifiedOrderId IS NULL OR TRIM(Orders.modifiedOrderId) = '')
          AND NOT (
            TRIM(COALESCE(Orders.advanceOrderTime, '')) != ''
            AND Orders.orderPreparationStatus = ?
          )
          ${type !== '-1' ? `AND Orders.type = ?` : ``}
        GROUP BY Orders.id, Orders.code, Orders.isRefunded, Orders.type, Orders.terminalId, Orders.isSynced, Orders.status, Orders.date, OrderCustomer.firstName, OrderCustomer.lastName
        ORDER BY Orders.code DESC;
      `;

      // ========== QUERY 2: ADVANCED ORDERS (Advance orders with advanceOrderTime > opening time) ==========
      // For SQLite, we can compare datetime strings directly if they're in 'YYYY-MM-DD HH:mm:ss' format
      const advancedOrdersQuery = `
        SELECT 
          Orders.id, 
          Orders.code, 
          Orders.isRefunded, 
          Orders.type, 
          Orders.isSynced, 
          Orders.status, 
          Orders.date, 
          Orders.terminalId,
          Orders.advanceOrderTime,
          SUM(OrderPayments.totalAmount) AS totalAmount, 
          GROUP_CONCAT(OrderPayments.paymentMethodId) AS paymentMethodIds, 
          GROUP_CONCAT(OrderPayments.paymentMethodName) AS paymentMethodNames, 
          GROUP_CONCAT(OrderPayments.paymentMethodType) AS paymentMethodTypes, 
          SUM(OrderPayments.deliveryCharges) AS deliveryCharges, 
          SUM(OrderPayments.subTotal) AS subTotal, 
          SUM(OrderPayments.tax) AS tax, 
          SUM(OrderPayments.discount) AS discount, 
          SUM(OrderPayments.changedAmount) AS changedAmount, 
          SUM(OrderPayments.paidAmount) AS paidAmount, 
          SUM(OrderPayments.isRefunded) AS isPaymentRefunded, 
          SUM(OrderPayments.tips) AS tips, 
          SUM(OrderPayments.customDeliveryCharges) AS customDeliveryCharges, 
          OrderCustomer.firstName, 
          OrderCustomer.lastName
        FROM Orders
        INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
        LEFT JOIN OrderCustomer ON Orders.id = OrderCustomer.orderId
        WHERE Orders.status NOT IN (?, ?)
          AND TRIM(COALESCE(Orders.advanceOrderTime,'')) != ''
          AND datetime(Orders.advanceOrderTime) > datetime(?)
          AND Orders.isPaid = 1
          AND (Orders.modifiedOrderId IS NULL OR TRIM(Orders.modifiedOrderId) = '')
          AND NOT (
            TRIM(COALESCE(Orders.advanceOrderTime, '')) != ''
            AND Orders.orderPreparationStatus = ?
          )
          ${type !== '-1' ? `AND Orders.type = ?` : ``}
        GROUP BY Orders.id, Orders.code, Orders.isRefunded, Orders.type, Orders.terminalId, Orders.isSynced, Orders.status, Orders.date, OrderCustomer.firstName, OrderCustomer.lastName
        ORDER BY Orders.code DESC;
      `;

      // ========== REFUND QUERIES ==========
      const simpleRefundQuery = `
        SELECT Orders.id, Orders.code, Orders.isRefunded, Orders.type,Orders.terminalId, Orders.refundedOrderId, Orders.isSynced, Orders.status, Orders.date, OrderPayments.totalAmount, OrderCustomer.firstName, OrderCustomer.lastName, OrderPayments.paymentMethodType
        FROM Orders
        INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
        LEFT JOIN OrderCustomer ON Orders.id = OrderCustomer.orderId
        WHERE Orders.refundedOrderId IS NOT NULL
          AND Orders.date >= ?
          AND (Orders.modifiedOrderId IS NULL OR TRIM(Orders.modifiedOrderId) = '')
          AND NOT (
            TRIM(COALESCE(Orders.advanceOrderTime, '')) != ''
            AND Orders.orderPreparationStatus = ?
          )
        ORDER BY Orders.code DESC;
      `;

      const advancedRefundQuery = `
        SELECT Orders.id, Orders.code, Orders.isRefunded, Orders.type,Orders.terminalId, Orders.refundedOrderId, Orders.isSynced, Orders.status, Orders.date, OrderPayments.totalAmount, OrderCustomer.firstName, OrderCustomer.lastName, OrderPayments.paymentMethodType
        FROM Orders
        INNER JOIN OrderPayments ON Orders.id = OrderPayments.orderId
        LEFT JOIN OrderCustomer ON Orders.id = OrderCustomer.orderId
        WHERE Orders.refundedOrderId IS NOT NULL
          AND TRIM(COALESCE(Orders.advanceOrderTime,'')) != ''
          AND datetime(Orders.advanceOrderTime) > datetime(?)
          AND (Orders.modifiedOrderId IS NULL OR TRIM(Orders.modifiedOrderId) = '')
          AND NOT (
            TRIM(COALESCE(Orders.advanceOrderTime, '')) != ''
            AND Orders.orderPreparationStatus = ?
          )
        ORDER BY Orders.code DESC;
      `;

      // Execute Simple Orders Query
      const simpleOrdersArgs =
        type !== '-1'
          ? [
              ORDER_TPYE_INTERNAL.refundedOrder,
              ORDER_TPYE_INTERNAL.parkOrder,
              openingDateTime,
              ORDER_PREPARATION_STATUS.PARK_ORDER,
              type,
            ]
          : [
              ORDER_TPYE_INTERNAL.refundedOrder,
              ORDER_TPYE_INTERNAL.parkOrder,
              openingDateTime,
              ORDER_PREPARATION_STATUS.PARK_ORDER,
            ];

      const simpleOrders = await executeFetchCommand({
        sql: simpleOrdersQuery,
        args: simpleOrdersArgs,
      });

      // Execute Advanced Orders Query
      const advancedOrdersArgs =
        type !== '-1'
          ? [
              ORDER_TPYE_INTERNAL.refundedOrder,
              ORDER_TPYE_INTERNAL.parkOrder,
              openingDateTime,
              ORDER_PREPARATION_STATUS.PARK_ORDER,
              type,
            ]
          : [
              ORDER_TPYE_INTERNAL.refundedOrder,
              ORDER_TPYE_INTERNAL.parkOrder,
              openingDateTime,
              ORDER_PREPARATION_STATUS.PARK_ORDER,
            ];

      const advancedOrders = await executeFetchCommand({
        sql: advancedOrdersQuery,
        args: advancedOrdersArgs,
      });

      // Combine both results
      const allOrders = [...simpleOrders, ...advancedOrders];

      // Remove duplicates (if any order appears in both queries)
      const uniqueOrders = Array.from(
        new Map(allOrders.map((order) => [order.id, order])).values(),
      );


      if (advancedOrders.length > 0) {
    
      }

      // Execute Refund Queries
      const simpleRefundOrders = await executeFetchCommand({
        sql: simpleRefundQuery,
        args: [openingDateTime, ORDER_PREPARATION_STATUS.PARK_ORDER],
      });

      const advancedRefundOrders = await executeFetchCommand({
        sql: advancedRefundQuery,
        args: [openingDateTime, ORDER_PREPARATION_STATUS.PARK_ORDER],
      });

      const allRefundOrders = [...simpleRefundOrders, ...advancedRefundOrders];
      const uniqueRefundOrders = Array.from(
        new Map(allRefundOrders.map((order) => [order.id, order])).values(),
      );

      // Map the data
      const mappedData = uniqueOrders.map((order: any) => ({
        customer: order.firstName
          ? `${order.firstName} ${order.lastName}`
          : 'Guest Customer',
        time: order.date,
        total: order.totalAmount,
        id: order.id,
        paymentMethod: order.paymentMethodTypes,
        products: '-',
        code: order.code,
        terminalId: order.terminalId,
        type: order.type,
        status: order.status,
        isSynced: order.isSynced,
        isRefunded: Boolean(order.isRefunded),
        advanceOrderTime: order.advanceOrderTime, // Include for debugging
      }));

      const filteredData = searchString
        ? mappedData.filter((order: any) =>
            Object.values(order)
              .filter((v) => typeof v === 'string' || typeof v === 'number')
              .some((v) =>
                String(v).toLowerCase().includes(searchString.toLowerCase()),
              ),
          )
        : mappedData;

      const mappedRefundData = uniqueRefundOrders.map((order: any) => ({
        customer: order.firstName
          ? `${order.firstName} ${order.lastName}`
          : 'Guest Customer',
        time: order.date,
        total: order.totalAmount,
        id: order.id,
        paymentMethod: order.paymentMethodTypes,
        products: '-',
        code: order.code,
        type: order.type,
        status: order.status,
        isSynced: order.isSynced,
        isRefunded: Boolean(order.isRefunded),
        refundedOrderId: order.refundedOrderId,
        terminalId: order.terminalId,
      }));

      return {
        success: true,
        data: segregateDataByDate(filteredData),
        refundData: mappedRefundData,
        debug: {
          // Optional: return debug info
          simpleOrdersCount: simpleOrders.length,
          advancedOrdersCount: advancedOrders.length,
          totalUniqueOrders: uniqueOrders.length,
        },
      };
    } catch (error: any) {
      throw new Error(error);
    }
  }

  static async printOrderByIdCaller({
    orderId,
    storeAddress,
    employee,
    isDuplicate,
    isParkedOrder = false,
    isMasterPrinter,
  }: {
    orderId: number;
    storeAddress?: any;
    employee: {
      id: string;
      name: string;
    };
    isDuplicate?: boolean;
    isParkedOrder?: boolean;
    isMasterPrinter?: boolean;
  }) {
    try {
      const order = (await fetchSingleOrder({ orderId })) as any;
      const refundOrder = await fetchSingleOrder({ orderId, type: 'refund' });

      const customer =
        order?.customer === null
          ? {
              id: 0,
              firstName: '',
              lastName: '',
              address: '',
              email: '',
              phoneNumber: '',
              isSynced: 0,
            }
          : (order.customer as any);

      const payment = {
        total:
          order?.accumulatedPayment.totalAmount -
          (refundOrder?.accumulatedPayment?.totalAmount || 0),
        subTotal:
          order?.accumulatedPayment.subTotal -
          (refundOrder?.accumulatedPayment?.subTotal || 0),
        tax:
          order?.accumulatedPayment.tax -
          (refundOrder?.accumulatedPayment?.tax || 0),
        tip: order?.accumulatedPayment.tip,
        discount:
          order?.accumulatedPayment.discount -
          (refundOrder?.accumulatedPayment?.discount || 0),
        paidAmount: order?.accumulatedPayment.paidAmount,
        changedAmount: order?.accumulatedPayment.changedAmount,
        deliveryCharges: order?.accumulatedPayment.customDeliveryCharges,
      };

      const customerPayload =
        customer.phoneNumber === ''
          ? {
              name: 'Guest Customer',
              phoneNumber: '-',
              address: '',
            }
          : {
              name: `${customer.firstName} ${customer.lastName}`,
              phoneNumber: `${customer.phoneNumber}`,
              address:
                customer.address && customer.address !== null
                  ? customer.address
                  : '---',
            };

      const orderEntity: any = {
        orderId: '',
        source: order.source,
        code: order.code,
        type: order.type,
        pickupTime: order.pickupTime,
        storeId: order.storeId,
        storeName: order.store.name,
        date: order.date,
        notes: order.notes,
        customerPhone: order.customerPhone,
        chargesValue: order.chargesValue,
        chargesRate: order.chargesRate,
        totalCharges: order.totalCharges,
        guestUserOrder: 0,
        loyaltySaving: order.loyaltySaving,
        isSplitOrder: order.isSplitOrder ? 1 : 0,
        isTaxAuthority: order.isTaxAuthority ? 1 : 0,
        noOfRePrints: order.noOfRePrints,
        isRefunded: order.isRefunded ? 1 : 0,
        refundedAmount: order.refundedAmount,
        shiftId: order.shiftId,
        terminalId: order.terminalId,
        terminalName: order.terminalName,
        employeeId: order.employeeId,
        employeeName: order.employeeName,
        tenantId: order.tenantId,
        orderPreparationStatus: ORDER_PREPARATION_STATUS.NEW_ORDER,
        status: ORDER_TPYE_INTERNAL.confirmOrder,
        isSynced: 0,
        isPaid: 0,
        externalId: order.externalId,
        salesOrderId: '',
        reason: '',
        isOrderRefunded: 0,
        parkOrderAsComplete: 0,
        orderSourceId: order.orderSourceId,
        orderSourceName: order.orderSourceName,
      };
      let products: any = [];

      order?.orderProducts?.forEach((prod: any) => {
        const refundProduct =
          refundOrder?.orderProducts?.filter((refundProd) => {
            return refundProd.refundedProdId === prod.posProdId;
          })[0] || null;

        if (prod.dealId) {
          const dealIndex = products.findIndex(
            (item: { dealId: number }) => item.dealId === prod.dealId,
          );
          const refundQty =
            refundOrder?.orderProducts
              ?.filter(
                (item: { dealInternalId: string }) =>
                  item.dealInternalId === prod.dealInternalId,
              )
              ?.reduce(
                (acc: number, item: { quantity: number }) =>
                  acc + item.quantity,
                0,
              ) ||
            0 / prod.totalRequiredProducts ||
            0;
          const dealValue = order?.orderProducts
            ?.filter(
              (item: { dealInternalId: string }) =>
                item.dealInternalId === prod.dealInternalId,
            )
            ?.reduce(
              (
                acc: { count: number; price: number },
                item: { quantity: number; discountedPrice: number },
              ) => ({
                ...acc,
                count: acc.count + item.quantity,
                price: acc.price + item.discountedPrice * item.quantity,
              }),
              { count: 0, price: 0 },
            );
          const dealCount = dealValue.count / prod.totalRequiredProducts;
          const dealPrice = dealCount
            ? dealValue.price / dealCount
            : prod.dealPrice;
       
          if (dealIndex >= 0) {
            products[dealIndex] = {
              ...products[dealIndex],
              taxes: [
                ...products[dealIndex].taxes,
                ...prod?.orderProdcutTaxes.map((tax: any) => ({
                  ...tax,
                  taxValue: (tax.taxValue * prod?.quantity) / dealCount,
                  quantity: prod?.quantity - (refundProduct?.quantity || 0),
                })),
              ],
              products: {
                ...products[dealIndex].products,
                [prod.productId]: {
                  ...prod,
                  modifiers: prod.orderProductModifiers,
                  name: prod?.productName,
                  quantity: prod.quantity / dealCount,
                },
              },
            };
          } else {
            products.push({
              dealId: prod.dealId,
              taxes: [
                ...prod?.orderProdcutTaxes.map((tax: any) => ({
                  ...tax,
                  taxValue: (tax.taxValue * prod?.quantity) / dealCount,
                  quantity: prod?.quantity - (refundProduct?.quantity || 0),
                })),
              ],
              dealPrice: dealPrice,
              isDeal: true,
              dealName: prod.dealName,
              totalCount: dealCount ? dealCount - refundQty : 1,
              products: {
                [prod.productId]: {
                  ...prod,
                  modifiers: prod.orderProductModifiers,
                  name: prod?.productName,
                  quantity: prod.quantity / dealCount,
                },
              },
            });
          }
        } else {
          products.push({
            ...prod,
            totalCount: prod?.quantity - (refundProduct?.quantity || 0),
            modifiers: prod.orderProductModifiers,
            name: prod?.productName,
            id: prod?.productId,
          });
        }
      });

      const taxes: [
        {
          taxValue: number;
          taxName: string;
          ruleDetailName: string;
          ruleDetailTaxPercentage: string;
        },
      ] = getTaxesList({ items: products, byId: true }) || {};
      const storeDataJSON = (await getStorageData('store-config')) as any;
      const storeData = JSON.parse(storeDataJSON);
      const receipt = storeData.reciept;
      const vatNumber = storeData.vat_number;

      if (!isDuplicate || (isDuplicate && receipt.duplicate_print)) {
        const logoUrl = await getURLForImage({ type: 'logo' });

        try {
          return {
            products,
            payment,
            paymentMethod:
              order?.accumulatedPayment?.paymentMethod?.name ?? '-',
            taxes,
            order: { ...orderEntity, id: orderId } as any & { id: number },
            address: storeAddress,
            employee,
            logoUrl,
            taxInvoiceNumber: order.taxInvoiceNumber,
            refundedAmount: refundOrder
              ? refundOrder?.accumulatedPayment?.totalAmount
              : undefined,
            receipt: 'cashier_name' in receipt ? receipt : null,
            customer: customerPayload,
            fromDb: true,
            vatNumber,
            isDuplicate,
            isParkedOrder: !!isParkedOrder,
          };
        } catch (error: any) {
          throw new Error('temps', error);
        }
      } else {
        throw new Error('temps');
      }
    } catch (error: any) {
      throw new Error('prints', error);
    }
  }
  static async verifyRefundRoles(code: string) {
    try {
      const employee = await verifyEmployee(code);
      if (employee.role) {
        if (
          ['Store Admin', 'Store Owner', 'Store Manager'].includes(
            employee.role,
          )
        ) {
          return employee;
        } else {
          throw new Error('Access Denied!');
        }
      } else {
        throw new Error('No employee found!');
      }
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
  static async checkandAddLogs(payload: any) {
    const { orderProducts, orderPayment, order, voidData } = payload;
    const logs: any[] = [];
    const db = sqLiteClient.dB as SQLiteDatabase;
    const employee = await db.get(`SELECT * FROM Employees WHERE id = ?`, [
      order?.employeeId || voidData?.employeeId,
    ]);
    const time = moment().utc().format('YYYY-MM-DD HH:mm:ss');
    try {
      if (order?.refundedOrderId) {
        const refundedValue = orderPayment?.totalAmount || 0;

        if (Array.isArray(orderProducts) && orderProducts.length > 0) {
          const refundedProductNames = orderProducts
            .map((p: any) => p.productName || p.name)
            .join(', ');

          logs.push({
            employeeId: order?.employeeId || '-',
            date: time,
            employeeName: order?.employeeName || '-',
            role: employee?.role || '-',
            actionType: 'REFUND',
            name: 'Order Refund',
            description: `Employee ${order?.employeeName || '-'} refunded these products at ${time}: ${refundedProductNames}, value: ${refundedValue}`,
            orderId: order.id,
            storeId: order?.storeId || null,
            value: refundedValue,
          });
        } else {
          logs.push({
            employeeId: order?.employeeId || '-',
            date: time,
            employeeName: order?.employeeName || '-',
            role: employee?.role || '-',
            actionType: 'REFUND',
            name: 'Amount Refund',
            description: `Employee ${order?.employeeName || '-'} refunded amount ${refundedValue} at ${time}`,
            orderId: order.id,
            storeId: order?.storeId || null,
            value: refundedValue,
          });
        }
      } else if (
        orderPayment?.discount &&
        order?.isPaid &&
        orderPayment?.discount > 0
      ) {
        const totalDiscountTypePOS = orderProducts?.reduce(
          (acc: any, product: any) => {
            if (product.discounts && Array.isArray(product.discounts)) {
              const discountSum = product.discounts
                .filter((d: { type: number }) => d.type === 5)
                .reduce(
                  (sum: any, d: { discount: number }) =>
                    sum + (d.discount || 0),
                  0,
                );

              return acc + discountSum;
            }
            return acc;
          },
          0,
        );
        if (totalDiscountTypePOS > 0) {
          logs.push({
            employeeId: order?.employeeId || '-',
            date: time,
            employeeName: order?.employeeName || '-',
            role: employee?.role || '-',
            actionType: 'DISCOUNT',
            name: 'Order Discount',
            description: `Employee ${order?.employeeName || '-'} applied a discount of ${orderPayment.discount} at ${time}`,
            orderId: order.id,
            storeId: order?.storeId || null,
            value: orderPayment.discount,
          });
        }
      } else if (
        voidData &&
        Array.isArray(voidData.orderIds) &&
        voidData.orderIds.length > 0
      ) {
        const storeStr: any = store.get('store-config');
        const STORE_CONFIGURATION = JSON.parse(storeStr);

        logs.push({
          employeeId: employee?.id || '-',
          date: time,
          employeeName: employee?.name || '-',
          role: employee?.role || '-',
          actionType: 'CANCEL',
          name: 'Order Cancelled',
          description: `Employee ${employee?.name || '-'} cancelled ${voidData.orderIds.length} orders at ${time}: [${voidData.orderIds.join(', ')}]`,
          orderId: null,
          storeId: STORE_CONFIGURATION?.id || null,
          value: voidData.orderIds.length,
        });
      } else if (order.status === 3) {
        logs.push({
          employeeId: order?.employeeId || '-',
          date: time,
          employeeName: order?.employeeName || '-',
          role: employee?.role || '-',
          actionType: 'VOID',
          name: 'Order Void',
          description: `Employee ${order?.employeeName || '-'} voided order at ${time} with price ${orderPayment?.totalAmount || 0}`,
          orderId: order.id,
        });
      }

      if (logs.length > 0) {
        await InsertInTransaction(db, logs[0], 'Logs');
      }
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
}

export default OrderService;
