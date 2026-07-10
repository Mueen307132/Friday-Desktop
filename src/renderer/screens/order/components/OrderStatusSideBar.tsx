import { STRINGS } from 'utils/language/en';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { ORDER_PREPARATION_STATUS } from 'utils/types';
import { useEffect, useRef } from 'react';
import OrderTypeCard from './OrderTypeCard';
import { setOrderPreprationStatus, setOrdersTotal } from '../order.slice';
import { fetchOrdersTotal } from '../helper.order';
import { useLazyOrderTabsSummaryCountQuery } from 'renderer/hooks/masterSlaveHooksSlices/order/order.api';

function OrderStatusSidebar() {
  const ordersTotal = useAppSelector((state) => state.order.ordersTotal);
  const orderType = useAppSelector((state) => state.order.orderType);
  const employeeId = useAppSelector((state) => state?.store?.employee?.id);
  const thisTerminal = useAppSelector((state) => state.store.terminal) as any;
  const refresh = useAppSelector((state) => state.order.refresh);

  const dispatch = useAppDispatch();
  const orderPreprationStatus = useAppSelector(
    (state) => state.order.orderPreprationStatus,
  );
  const didNormalizeParkTab = useRef(false);
  useEffect(() => {
    if (
      !didNormalizeParkTab.current &&
      orderPreprationStatus === ORDER_PREPARATION_STATUS.PARK_ORDER
    ) {
      didNormalizeParkTab.current = true;
      dispatch(setOrderPreprationStatus(ORDER_PREPARATION_STATUS.IN_KITCHEN));
    }
  }, [dispatch, orderPreprationStatus]);

  const onSelectPeprationStatus = (
    orderStatus: (typeof ORDER_PREPARATION_STATUS)[keyof typeof ORDER_PREPARATION_STATUS],
  ) => {
    dispatch(setOrderPreprationStatus(orderStatus));
  };

  const [fetchOrdersTotal] = useLazyOrderTabsSummaryCountQuery();
  useEffect(() => {
    const execute = async () => {
      //employeeId here
      await fetchOrdersTotal({
        type: orderType,
        ...(!thisTerminal?.isMaster && { employeeId }),
      })
        .then((summaryResponse: any) => {
          dispatch(
            setOrdersTotal({
              newOrder: summaryResponse?.data?.newOrder,
              parkOrders: summaryResponse?.data?.parkOrders,
              inKitchen: summaryResponse?.data?.inKitchen,
              readyToCollect: summaryResponse?.data?.readyToCollect,
              completed: summaryResponse?.data?.completed,
              cancelled: summaryResponse?.data?.cancelled,
            }),
          );
        })
        .catch(() => {
          dispatch(
            setOrdersTotal({
              newOrder: 0,
              parkOrders: 0,
              inKitchen: 0,
              readyToCollect: 0,
              completed: 0,
              cancelled: 0,
            }),
          );
        });
    };
    execute();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderType, refresh]);

  return (
    <div className="h-[100%]">
      <div className="container mx-auto">
        <div className="flex flex-col gap-2 md:gap-3 mt-2 md:mt-4">
          <OrderTypeCard
            label={`${STRINGS.newOrder} (${ordersTotal.newOrder})`}
            onSelectTab={() =>
              onSelectPeprationStatus(ORDER_PREPARATION_STATUS.NEW_ORDER)
            }
            selected={
              orderPreprationStatus === ORDER_PREPARATION_STATUS.NEW_ORDER
            }
          />
          <OrderTypeCard
            label={`${STRINGS.inKitchen} (${ordersTotal.inKitchen})`}
            onSelectTab={() =>
              onSelectPeprationStatus(ORDER_PREPARATION_STATUS.IN_KITCHEN)
            }
            selected={
              orderPreprationStatus === ORDER_PREPARATION_STATUS.IN_KITCHEN
            }
          />
          <OrderTypeCard
            label={`${STRINGS.readyToCollect} (${ordersTotal.readyToCollect})`}
            onSelectTab={() =>
              onSelectPeprationStatus(ORDER_PREPARATION_STATUS.READY_TO_COLLECT)
            }
            selected={
              orderPreprationStatus ===
              ORDER_PREPARATION_STATUS.READY_TO_COLLECT
            }
          />
          <OrderTypeCard
            label={`${STRINGS.completed} (${ordersTotal.completed})`}
            onSelectTab={() =>
              onSelectPeprationStatus(ORDER_PREPARATION_STATUS.COMPLETED)
            }
            selected={
              orderPreprationStatus === ORDER_PREPARATION_STATUS.COMPLETED
            }
          />
          <OrderTypeCard
            label={`${STRINGS.cancelled} (${ordersTotal.cancelled})`}
            onSelectTab={() =>
              onSelectPeprationStatus(ORDER_PREPARATION_STATUS.CANCELLED)
            }
            selected={
              orderPreprationStatus === ORDER_PREPARATION_STATUS.CANCELLED
            }
          />
        </div>
      </div>
    </div>
  );
}
export default OrderStatusSidebar;
