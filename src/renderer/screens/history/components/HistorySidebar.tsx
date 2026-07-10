import { useAppSelector } from 'renderer/hooks/useRedux';
import { cash, cashWhite, delivery, dineIn, takeaway } from 'utils/icons';
import moment from 'moment';
import { DecoratedPrice } from 'utils/helper';
import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import {
  ORDER_TPYE_INTERNAL,
  ORDER_TYPE,
  PAYMENT_METHOD_TYPE,
} from 'utils/types';
import { STRINGS } from 'utils/language/en';
import useEffectAfterMount from 'renderer/hooks/useEffectAfterMount';
import { setActiveOrder } from '../history.slice';
import { useLazyFetchTransactionsHistoryQuery } from 'renderer/hooks/masterSlaveHooksSlices/order/order.api';

function IconToShow({
  type,
}: {
  type: (typeof ORDER_TYPE)[keyof typeof ORDER_TYPE];
}) {
  switch (type) {
    case ORDER_TYPE.Collection:
      return <img src={takeaway} alt="user" />;
    case ORDER_TYPE.Dining:
      return <img src={dineIn} alt="user" />;
    case ORDER_TYPE.Pickup:
      return <img src={takeaway} alt="user" />;
    case ORDER_TYPE.Delivery:
      return <img src={delivery} alt="user" />;
    default:
      return <img src={takeaway} alt="user" />;
  }
}

function OrderStatusComponent({
  type,
  code,
}: {
  type: (typeof ORDER_TPYE_INTERNAL)[keyof typeof ORDER_TPYE_INTERNAL];
  code: any;
}) {
  switch (type) {
    case ORDER_TPYE_INTERNAL.voidOrder:
      return <span className="text-sm text-red">Voided Order ({code})</span>;
    case ORDER_TPYE_INTERNAL.confirmOrder:
      return <span className="text-sm">Confirmed Order ({code})</span>;
    case ORDER_TPYE_INTERNAL.parkOrder:
      return <span className="text-sm">Parked Order ({code})</span>;
    case ORDER_TPYE_INTERNAL.rejectedOreder:
      return <span className="text-sm text-red">Cancelled Order ({code})</span>;
    default:
      return <span className="text-sm">Confirmed Order ({code})</span>;
  }
}

function HistorySideBar({
  toggleRefetch,
  searchString,
}: {
  toggleRefetch: boolean;
  searchString: string;
}) {
  const dispatch = useDispatch();
  const currentActiveOrder = useAppSelector((state) => state.history.orderId);

  const [fetchOrders, { data: thisData, isLoading }] =
    useLazyFetchTransactionsHistoryQuery();
  const { data = {}, refundData = [] } = thisData || {};
  const orderType = useAppSelector((state) => state.order.orderType);

  useEffect(() => {
    if (Object?.keys(data ?? {})?.length > 0) {
      const orders = Object?.values(data)[0] as any;
      dispatch(setActiveOrder(orders[0]?.id));
    } else {
      dispatch(setActiveOrder(0));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);
  useEffect(() => {
    const execute = async () => {
      await fetchOrders({ orderType, searchString });
    };
    execute();
  }, [orderType, searchString, toggleRefetch]);

  if (isLoading) return <div />;
  return (
    <div className="h-full overflow-auto">
      {Object?.keys(data ?? {})?.map((label) => {
        const key = label;
        const transactions = data[key];
        return (
          <div className="flex flex-col" key={label}>
            <span className="py-1 px-2 font-semibold text-lg bg-gray">
              {label}
            </span>
            <div className="divide-y-2 divide-gray">
              {Object?.keys(label ?? {}).length > 0 ? (
                transactions?.map(
                  (order: {
                    customer: string;
                    orderCode: string;
                    paymentMethod: number;
                    prodcuts: string;
                    type: (typeof ORDER_TYPE)[keyof typeof ORDER_TYPE];
                    time: string;
                    total: number;
                    id: number;
                    isRefunded: boolean;
                    code: number;
                    terminalId?: number;
                    status: (typeof ORDER_TPYE_INTERNAL)[keyof typeof ORDER_TPYE_INTERNAL];
                  }) => {
                    const refunded =
                      refundData?.filter(
                        (ordr: { refundedOrderId: number }) => {
                          return order.id === ordr.refundedOrderId;
                        },
                      )[0] || null;

                    return (
                      <div
                        key={order?.id}
                        className={`flex gap-2 py-2 px-4 items-center ${currentActiveOrder === order.id ? 'bg-primary text-white' : 'bg-white'} cursor-pointer flex justify-between`}
                        onClick={() => {
                          dispatch(setActiveOrder(order.id));
                        }}
                        aria-hidden
                      >
                        <div className="flex gap-2">
                          {order.paymentMethod ===
                          PAYMENT_METHOD_TYPE.CASH.toString() ? (
                            <img
                              src={
                                currentActiveOrder === order.id
                                  ? cashWhite
                                  : cash
                              }
                              alt="cash"
                              className="w-[30px]"
                            />
                          ) : (
                            <svg
                              className={`w-8 h-8 text-${
                                currentActiveOrder === order.id
                                  ? 'white'
                                  : 'gray-800'
                              }`}
                              aria-hidden="true"
                              xmlns="http://www.w3.org/2000/svg"
                              width="24"
                              height="24"
                              fill="none"
                              viewBox="0 0 24 24"
                            >
                              <path
                                stroke="currentColor"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M3 10h18M6 14h2m3 0h5M3 7v10a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1Z"
                              />
                            </svg>
                          )}

                          <div className="flex flex-col">
                            <span className="font-semibold">
                              {order.isRefunded
                                ? DecoratedPrice(
                                    order.total +
                                      (order.type === 2 ? 3.99 : 0) -
                                      (refunded?.total === order.total &&
                                      order.type === 2
                                        ? refunded?.total + 3.99
                                        : refunded?.total || 0),
                                  )
                                : DecoratedPrice(
                                    order.total + (order.type === 2 ? 3.99 : 0),
                                  )}
                            </span>
                            {order?.isRefunded ? (
                              <span className="text-sm text-red font-semibold">
                                {STRINGS.refunded}(
                                {DecoratedPrice(
                                  refunded?.total +
                                    (order.type === 2 &&
                                    order.total === refunded?.total
                                      ? 3.99
                                      : 0) || 0,
                                )}
                                )
                              </span>
                            ) : (
                              <OrderStatusComponent
                                type={order.status}
                                code={`${order.code}`}
                              />
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <div
                            className={
                              order.type === ORDER_TYPE.Delivery
                                ? 'w-[20px]'
                                : 'w-[25px]'
                            }
                          >
                            <IconToShow type={order.type} />
                          </div>
                          <div className="flex flex-col">
                            <span className="">
                              {moment(order.time).format('LT')}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  },
                )
              ) : (
                <div />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default HistorySideBar;
