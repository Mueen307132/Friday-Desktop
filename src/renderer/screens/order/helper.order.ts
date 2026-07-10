import {
  Customer,
  ORDER_CUSTOMER_ENTITY,
  ORDER_ENTITY,
  ORDER_PAID,
  ORDER_PAYMENT_ENTITY,
  ORDER_PREPARATION_STATUS,
  ORDER_SOURCE,
  ORDER_TPYE_INTERNAL,
  ORDER_TYPE,
  STORE,
  TERMINAL_CONFIG,
} from 'utils/types';
import { ConvertDateTimeToUTC, getOrderProducts } from 'utils/helper';
import moment from 'moment';
import { setOrdersTotal } from './order.slice';
import ReduxStore from '../../lib/store';

const createOrder = async (parameters: {
  userInfo: {
    userId: string;
    userName: string;
    terminalId: number;
    terminalName: string;
  };
  charges: {
    chargesValue: number;
    chargesRate: number;
    totalCharges: number;
  };
  cartItems: object;
  parkItems?: object;
  store: STORE;
  customerLabel?: string;
  loyaltyDiscounts?: any[];
  payment: {
    paymentMethodId: number;
    paymentMethodName: string;
    paymentMethodType: number;
    totalAmount: number;
    deliveryCharges: number;
    subTotal: number;
    tax: number;
    discount: number;
    changedAmount: number;
    paidAmount: number;
    isRefunded: number;
    tip?: number;
    customDeliveryCharges?: number;
  };
  orderType: number;
  pickupTime: string;
  tenantId: string;
  customerPhone: string;
  customer: Customer;
  status: (typeof ORDER_TPYE_INTERNAL)[keyof typeof ORDER_TPYE_INTERNAL];
  notes: string;
  deliveryNotes?: string;
  source: (typeof ORDER_SOURCE)[keyof typeof ORDER_SOURCE];
  preprationStatus: (typeof ORDER_PREPARATION_STATUS)[keyof typeof ORDER_PREPARATION_STATUS];
  orderId?: string;
  isPaid: number;
  salesOrderId: string;
  loyaltySaving?: number;

  reason: string;
  isRefunded: boolean;
  isOrderRefunded: boolean;
  isParkOrder?: boolean;
  code: string;
  noOfRePrints?: number;
  refundedOrderId?: number;
  /** Override default POST (e.g. advance paid modify refund + replace). */
  postNewOrder?: any;
  /** Payment gateway terminal config (when usePaymentGateway is on). */
  terminalConfig?: TERMINAL_CONFIG | null;
  /** Amount charged via payment gateway. */
  gatewayPaymentAmount?: number;
  isGatewayRefund?: boolean;
}): Promise<any> => {
  const {
    userInfo,
    cartItems,
    parkItems,
    orderType,
    store,
    tenantId,
    payment,
    customerLabel,
    customerPhone,
    charges,
    customer,
    status,
    notes,
    deliveryNotes = '',
    source,
    orderId = '',
    preprationStatus,
    pickupTime,
    isPaid,
    salesOrderId,
    reason,
    loyaltySaving,
    loyaltyDiscounts,
    isOrderRefunded,
    isRefunded,
    isParkOrder,
    code,
    refundedOrderId = undefined,
    postNewOrder,
    terminalConfig,
    gatewayPaymentAmount,
    isGatewayRefund,
  } = parameters;

  const { result: orderProducts } = getOrderProducts({
    mergedItems: cartItems,
    isParkOrder: isParkOrder ? isParkOrder : false,
    parkItems: parkItems ? parkItems : [],
  });

  const { orderSoruceId, orderSourceName } = ReduxStore.getState().cart;
  const { advancedOrderScheduledAtUtc, isAdvancedOrder } =
    ReduxStore.getState().menu;
  const hasAdvanceTime =
    typeof advancedOrderScheduledAtUtc === 'string' &&
    advancedOrderScheduledAtUtc.trim().length > 0;
  const useAdvancePark = Boolean(isAdvancedOrder) && hasAdvanceTime;
  const advanceDueInSlot =
    hasAdvanceTime &&
    (() => {
      const ts = moment.utc(advancedOrderScheduledAtUtc.trim()).valueOf();
      if (!Number.isFinite(ts)) return false;
      return ts <= Date.now() + 45 * 60 * 1000;
    })();
  /**
   * Advance: unpaid → park. Paid while due within kitchen window → caller `status` (confirm).
   * Paid while due after that window → stay park (order status) until the slot.
   */
  const effectiveStatus =
    useAdvancePark && isPaid !== ORDER_PAID.true
      ? ORDER_TPYE_INTERNAL.parkOrder
      : useAdvancePark && isPaid === ORDER_PAID.true && !advanceDueInSlot
        ? ORDER_TPYE_INTERNAL.parkOrder
        : status;

  const order: ORDER_ENTITY = {
    orderId,
    source,
    type: orderType,
    code,
    pickupTime,
    advanceOrderTime: hasAdvanceTime ? advancedOrderScheduledAtUtc : '',
    storeId: store?.id,
    storeName: store.name,
    date: ConvertDateTimeToUTC(moment().format()),
    status: effectiveStatus,
    tenantId,
    notes,
    deliveryNotes,
    customerLabel: customerLabel || '',
    chargesValue: charges.chargesValue,
    chargesRate: charges.chargesRate,
    totalCharges: charges.totalCharges,
    guestUserOrder: 0,
    isSplitOrder: 0,
    isTaxAuthority: 0,
    noOfRePrints: 0,
    loyaltySaving: loyaltySaving || 0,
    isRefunded: isRefunded ? 1 : 0,
    refundedAmount: 0,
    customerPhone,
    shiftId: 0,
    terminalId: userInfo.terminalId,
    terminalName: userInfo.terminalName,
    employeeId: userInfo.userId,
    employeeName: userInfo.userName,
    isSynced: 0,
    orderPreparationStatus: preprationStatus,
    isPaid,
    refundedOrderId,
    externalId: '',
    salesOrderId,
    reason,
    isParkOrder,
    isOrderRefunded: isOrderRefunded ? 1 : 0,
    parkOrderAsComplete: 0,
    orderSourceId: orderSoruceId,
    orderSourceName,
    loyaltyDiscounts,
    terminalConfig: terminalConfig ?? null,
    gatewayPaymentAmount: gatewayPaymentAmount ?? null,
    isGatewayRefund: isGatewayRefund ?? null,
  };

  const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

  const orderPayment: ORDER_PAYMENT_ENTITY | ORDER_PAYMENT_ENTITY[] =
    Array.isArray(payment)
      ? payment.map((pay) => ({
          orderId: 0,
          paymentMethodId: pay.paymentMethodId,
          paymentMethodName: pay.paymentMethodName,
          paymentMethodType: pay.paymentMethodType,
          totalAmount: r2(pay.totalAmount),
          deliveryCharges: r2(pay.deliveryCharges),
          customDeliveryCharges: r2(pay.customDeliveryCharges || 0),
          tips: r2(pay.tip || 0),
          subTotal: r2(pay.subTotal),
          tax: r2(pay.tax),
          discount: r2(pay.discount),
          changedAmount: r2(pay.changedAmount),
          paidAmount: r2(pay.paidAmount),
          isRefunded: pay.isRefunded,
        }))
      : {
          orderId: 0,
          paymentMethodId: payment.paymentMethodId,
          paymentMethodName: payment.paymentMethodName,
          paymentMethodType: payment.paymentMethodType,
          totalAmount: r2(payment.totalAmount),
          deliveryCharges: r2(payment.deliveryCharges),
          customDeliveryCharges: r2(payment.customDeliveryCharges || 0),
          tips: r2(payment.tip || 0),
          subTotal: r2(payment.subTotal),
          tax: r2(payment.tax),
          discount: r2(payment.discount),
          changedAmount: r2(payment.changedAmount),
          paidAmount: r2(payment.paidAmount),
          isRefunded: payment.isRefunded,
        };

  const orderCustomer: ORDER_CUSTOMER_ENTITY | null =
    customer?.firstName === ''
      ? null
      : {
          orderId: 0,
          ...customer,
        };

  if (!postNewOrder) {
    throw new Error('createOrder: postNewOrder is required');
  }

  const result = await postNewOrder({
    order,
    orderPayment,
    orderProducts,
    orderCustomer,
    parkItems: parkItems ? parkItems : [],
  });

  // RTK Query puts HTTP 4xx/5xx responses in result.error instead of throwing.
  if (result && 'error' in result && result.error) {
    const errPayload = (result.error as any)?.data;
    const message =
      errPayload?.message ||
      errPayload?.title ||
      errPayload?.error ||
      (result.error as any)?.error ||
      'Failed to place order';
    throw new Error(message);
  }

  // Guard against HTTP 200 responses that carry a failure flag.
  // The controller uses both { status: false } and { success: false } conventions.
  const responseData = (result as any)?.data;
  if (
    responseData &&
    (responseData.success === false || responseData.status === false)
  ) {
    throw new Error(
      responseData.message ||
        responseData.error ||
        responseData.title ||
        'Order could not be placed',
    );
  }

  return result;
};

export default createOrder;

export const fetchOrdersTotal = async (
  dispatch: any,
  orderType: (typeof ORDER_TYPE)[keyof typeof ORDER_TYPE],
) => {
  try {
    const newOrder = await window.app.getOrdesCountByPrepStatus({
      type: orderType,
      prepStatus: ORDER_PREPARATION_STATUS.NEW_ORDER,
    });
    const inKitchen = await window.app.getOrdesCountByPrepStatus({
      type: orderType,
      prepStatus: ORDER_PREPARATION_STATUS.IN_KITCHEN,
    });
    const readyToCollect = await window.app.getOrdesCountByPrepStatus({
      type: orderType,
      prepStatus: ORDER_PREPARATION_STATUS.READY_TO_COLLECT,
    });
    const completed = await window.app.getOrdesCountByPrepStatus({
      type: orderType,
      prepStatus: ORDER_PREPARATION_STATUS.COMPLETED,
    });
    const cancelled = await window.app.getOrdesCountByPrepStatus({
      type: orderType,
      prepStatus: ORDER_PREPARATION_STATUS.CANCELLED,
    });

    dispatch(
      setOrdersTotal({
        newOrder: newOrder?.total,
        inKitchen: inKitchen?.total,
        readyToCollect: readyToCollect?.total,
        completed: completed?.total,
        cancelled: cancelled?.total,
      }),
    );
  } catch (error) {
    dispatch(
      setOrdersTotal({
        newOrder: 0,
        inKitchen: 0,
        readyToCollect: 0,
        completed: 0,
        cancelled: 0,
      }),
    );
  }
};

export const getNextPrepStatus = (
  orderPrepStatus: (typeof ORDER_PREPARATION_STATUS)[keyof typeof ORDER_PREPARATION_STATUS],
) => {
  switch (orderPrepStatus) {
    case ORDER_PREPARATION_STATUS.NEW_ORDER:
      return ORDER_PREPARATION_STATUS.IN_KITCHEN;
    case ORDER_PREPARATION_STATUS.IN_KITCHEN:
      return ORDER_PREPARATION_STATUS.READY_TO_COLLECT;
    case ORDER_PREPARATION_STATUS.READY_TO_COLLECT:
      return ORDER_PREPARATION_STATUS.COMPLETED;
    case ORDER_PREPARATION_STATUS.COMPLETED:
      return ORDER_PREPARATION_STATUS.COMPLETED;
    case ORDER_PREPARATION_STATUS.CANCELLED:
      return ORDER_PREPARATION_STATUS.CANCELLED;
    default:
      return ORDER_PREPARATION_STATUS.NEW_ORDER;
  }
};

export const getPreviousPrepStatus = (
  orderPrepStatus: (typeof ORDER_PREPARATION_STATUS)[keyof typeof ORDER_PREPARATION_STATUS],
) => {
  switch (orderPrepStatus) {
    case ORDER_PREPARATION_STATUS.NEW_ORDER:
      return ORDER_PREPARATION_STATUS.NEW_ORDER;
    case ORDER_PREPARATION_STATUS.IN_KITCHEN:
      return ORDER_PREPARATION_STATUS.NEW_ORDER;
    case ORDER_PREPARATION_STATUS.READY_TO_COLLECT:
      return ORDER_PREPARATION_STATUS.IN_KITCHEN;
    case ORDER_PREPARATION_STATUS.COMPLETED:
      return ORDER_PREPARATION_STATUS.READY_TO_COLLECT;
    case ORDER_PREPARATION_STATUS.CANCELLED:
      return ORDER_PREPARATION_STATUS.NEW_ORDER;
    default:
      return ORDER_PREPARATION_STATUS.NEW_ORDER;
  }
};

export const getPayment = (cartItems: any, priceExclusiveTax?: any) => {
  const payment = cartItems?.reduce(
    (
      payment: {
        total: number;
        subTotal: number;
        tax: number;
        discount: number;
        paidAmount: number;
        changedAmount: number;
        taxName: string;
      },
      item: any,
    ) => {
      const itemDiscount =
        item?.discounts?.reduce((discount: number, discountItem: any) => {
          return discount + discountItem.discount;
        }, 0) || 0;
      const dealTax =
        item.dealId || item.dealPrice
          ? Object.values(item.products)?.reduce((tax: any, prod: any) => {
              return tax + prod.tax;
            }, 0)
          : 0;
      return {
        total:
          payment.total +
          (item.dealInternalId
            ? item.dealPrice + (priceExclusiveTax ? dealTax : 0)
            : item.price - itemDiscount + (priceExclusiveTax ? item.tax : 0)) *
            item.totalCount,
        subTotal:
          payment.subTotal +
          (item.dealInternalId ? item.dealPrice : item.price) * item.totalCount,
        tax:
          payment.tax +
          (item.dealInternalId ? dealTax : item.tax) * item.totalCount,
        discount: payment.discount + itemDiscount * item.totalCount,
        paidAmount: payment.paidAmount,
        changedAmount: payment.changedAmount,
      };
    },
    {
      total: 0,
      subTotal: 0,
      tax: 0,
      discount: 0,
      paidAmount: 0,
      taxName: '',
      changedAmount: 0,
    },
  );
  return { ...payment, totalWithTip: payment.total };
};

export function replaceFirstDigit(
  originalNumber: number,
  replacementNumber: number,
) {
  // Convert the original number to a string
  const originalStr = originalNumber.toString();
  const replacementStr = replacementNumber.toString();

  // Replace the first occurrence of '1'
  const updatedStr = originalStr.replace('1', replacementStr);

  // Convert back to a number
  return Number(updatedStr);
}
