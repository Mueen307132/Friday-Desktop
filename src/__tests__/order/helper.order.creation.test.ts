/**
 * Order creation helper: payload shape and postNewOrder contract (mocked I/O).
 */
import createOrder, {
  getNextPrepStatus,
  getPreviousPrepStatus,
} from '../../renderer/screens/order/helper.order';
import {
  ORDER_PAID,
  ORDER_PREPARATION_STATUS,
  ORDER_SOURCE,
  ORDER_TPYE_INTERNAL,
  ORDER_TYPE,
} from '../../utils/types';

jest.mock('../../renderer/screens/order/order.slice', () => ({
  setOrdersTotal: jest.fn(),
}));

/** Must match `helper.order` relative import so Jest applies the mock. */
jest.mock('../../renderer/lib/store', () => ({
  __esModule: true,
  default: {
    getState: () => ({
      cart: {
        orderSoruceId: 2,
        orderSourceName: 'POS',
      },
      menu: {
        advancedOrderScheduledAtUtc: '',
        isAdvancedOrder: false,
      },
    }),
  },
}));

jest.mock('../../utils/helper', () => ({
  ConvertDateTimeToUTC: (v: string) => `UTC:${v}`,
  getOrderProducts: () => ({
    result: [
      {
        productId: 1,
        quantity: 1,
        productName: 'Test',
        price: 10,
      },
    ],
  }),
}));

const baseParams = () => ({
  userInfo: {
    userId: 'u1',
    userName: 'Test',
    terminalId: 1,
    terminalName: 'T1',
  },
  charges: {
    chargesValue: 0,
    chargesRate: 0,
    totalCharges: 0,
  },
  cartItems: {},
  store: { id: 1, name: 'Store' } as any,
  payment: {
    paymentMethodId: 1,
    paymentMethodName: 'Cash',
    paymentMethodType: 1,
    totalAmount: 11.5,
    deliveryCharges: 0,
    subTotal: 10,
    tax: 1.5,
    discount: 0,
    changedAmount: 0,
    paidAmount: 11.5,
    isRefunded: 0,
    tip: 0,
    customDeliveryCharges: 0,
  },
  orderType: ORDER_TYPE.Dining,
  pickupTime: '',
  tenantId: 'tenant-1',
  customerPhone: '',
  customer: {
    firstName: '',
    lastName: '',
    phoneNumber: '',
    address: '',
  },
  status: ORDER_TPYE_INTERNAL.confirmOrder,
  notes: '',
  deliveryNotes: '',
  source: ORDER_SOURCE.POS,
  preprationStatus: ORDER_PREPARATION_STATUS.IN_KITCHEN,
  isPaid: ORDER_PAID.true,
  salesOrderId: '',
  reason: '',
  isRefunded: false,
  isOrderRefunded: false,
  isParkOrder: false,
  code: '100',
});

describe('createOrder', () => {
  it('throws when postNewOrder is missing', async () => {
    await expect(
      createOrder({
        ...baseParams(),
        postNewOrder: undefined as any,
      }),
    ).rejects.toThrow('createOrder: postNewOrder is required');
  });

  it('calls postNewOrder with order, payment, products, and customer payload', async () => {
    const postNewOrder = jest.fn().mockResolvedValue({ data: { id: 99 } });

    const params = baseParams();
    const result = await createOrder({
      ...params,
      postNewOrder,
    });

    expect(postNewOrder).toHaveBeenCalledTimes(1);
    const arg = postNewOrder.mock.calls[0][0];

    expect(arg.order).toMatchObject({
      type: ORDER_TYPE.Dining,
      tenantId: 'tenant-1',
      status: ORDER_TPYE_INTERNAL.confirmOrder,
      isPaid: ORDER_PAID.true,
      code: '100',
    });
    expect(arg.orderPayment).toMatchObject({
      paymentMethodId: 1,
      subTotal: 10,
      paidAmount: 11.5,
      isRefunded: 0,
    });
    expect(arg.orderProducts).toHaveLength(1);
    expect(arg.orderProducts[0].productName).toBe('Test');
    expect(result).toEqual({ data: { id: 99 } });
  });
});

describe('prep status helpers (order workflow)', () => {
  it('getNextPrepStatus advances kitchen → ready → completed', () => {
    expect(getNextPrepStatus(ORDER_PREPARATION_STATUS.NEW_ORDER)).toBe(
      ORDER_PREPARATION_STATUS.IN_KITCHEN,
    );
    expect(getNextPrepStatus(ORDER_PREPARATION_STATUS.IN_KITCHEN)).toBe(
      ORDER_PREPARATION_STATUS.READY_TO_COLLECT,
    );
    expect(getNextPrepStatus(ORDER_PREPARATION_STATUS.READY_TO_COLLECT)).toBe(
      ORDER_PREPARATION_STATUS.COMPLETED,
    );
  });

  it('getPreviousPrepStatus steps back one stage where applicable', () => {
    expect(getPreviousPrepStatus(ORDER_PREPARATION_STATUS.IN_KITCHEN)).toBe(
      ORDER_PREPARATION_STATUS.NEW_ORDER,
    );
    expect(
      getPreviousPrepStatus(ORDER_PREPARATION_STATUS.READY_TO_COLLECT),
    ).toBe(ORDER_PREPARATION_STATUS.IN_KITCHEN);
  });
});
