import { STRINGS } from 'utils/language/en';
import { showAlert } from 'renderer/utils/alert';
import Table, { TABLE_DATA_TYPE } from 'renderer/components/Table';
import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import moment from 'moment';
import Button from 'renderer/components/Button';
import { ORDER_PREPARATION_STATUS, ORDER_TYPE } from 'utils/types';
import { email, viewIcon } from 'utils/icons';
import OrderDetailModal from 'renderer/screens/parkOrders/components/OrderDetailModal';
import {
  useDeleteOrderMutation,
  useLazyFetchOrdersByTypeAndPrepQuery,
  useLazyOrderByIdQuery,
  useLazyOrderTabsSummaryCountQuery,
  usePrintOrderByOrderDetailsMutation,
  useUpdateOrderArrayPreparationStatusMutation,
  useUpdatePaymentForUnpaidMutation,
  useUpdateReprintCountByOrderMutation,
} from '../../../../../src/renderer/hooks/masterSlaveHooksSlices/order/order.api';
import { PAYMENT_METHOD_TYPE } from 'utils/types';

import useEffectAfterMount from 'renderer/hooks/useEffectAfterMount';
import { getNextPrepStatus, getPreviousPrepStatus } from '../helper.order';
import { setOrdersTotal, toggleRefresh } from '../order.slice';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import { useNavigate } from 'react-router-dom';
import { useLazyDealsDataQuery } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import { DecoratedPrice } from 'utils/helper';
import { loadParkedOrderIntoCart } from '../loadParkedOrderIntoCart';
import { orderTypeValue } from 'renderer/utils/helper';
import { PrintOrderDetailsByOrderId } from 'renderer/screens/parkOrders/unpark.helper';
import {
  useKitchPrinterMutation,
  usePrintOrderByIdMutation,
} from 'renderer/hooks/masterSlaveHooksSlices/printer/printer.api';
import {
  useLazyGetTerminalConfigsQuery,
  TerminalConfig,
} from 'renderer/hooks/masterSlaveHooksSlices/paymentTerminal/paymentTerminal.api';
import {
  setActiveTerminal,
  setTerminals,
} from 'renderer/screens/paymentGateway/paymentGateway.slice';
import TerminalSelectionModal from 'renderer/screens/cart/component/TerminalSelectionModal';

/** Scheduled advance time from list row (supports alternate API keys). */
function getAdvanceTimeRaw(row: any): string {
  const v =
    row?.advanceOrderTime ?? row?.advanceTime ?? row?.advance_order_time;
  if (v == null) return '';
  const s = String(v).trim();
  return s;
}

function hasAdvanceSchedule(row: any): boolean {
  const raw = getAdvanceTimeRaw(row);
  if (!raw) return false;
  return moment.utc(raw).isValid();
}

function formatOrderListTime(row: any): string {
  if (hasAdvanceSchedule(row)) {
    return moment.utc(getAdvanceTimeRaw(row)).local().format('MMM D, LT');
  }
  return moment(row.date).format('LT');
}

const CustomerTableConfig = (orderType: number) => [
  {
    name: STRINGS.orderNumber,
    key: 'order_id',
    width: '12%',
    type: TABLE_DATA_TYPE.text,
    renderer: (row: any) => <span>{`${row.code}`}</span>,
  },
  {
    name: STRINGS.customer,
    key: 'customer',
    type: TABLE_DATA_TYPE.text,
    width: '18%',
    renderer: (row: any) => (
      <span>
        {row.firstName !== null
          ? `${row.firstName} ${row?.lastName}`
          : row.customerLabel || 'Guest Customer'}
      </span>
    ),
  },
  {
    name: STRINGS.orderTime,
    key: 'orderTime',
    type: TABLE_DATA_TYPE.currency,
    width: '10%',
    renderer: (row: any) => (
      <span className="inline-block text-left">{formatOrderListTime(row)}</span>
    ),
  },
  {
    name: `Terminal`,
    key: 'type',
    type: TABLE_DATA_TYPE.orderType,
    width: '10%',
    renderer: (row: any) => <span>{row.terminalName}</span>,
  },
  {
    name: STRINGS.orderType,
    key: 'type',
    type: TABLE_DATA_TYPE.orderType,
    width: '10%',
    renderer: (row: any) => <span> {orderTypeValue[row.type]}</span>,
  },
  {
    name: STRINGS.total,
    key: 'totalAmount',
    renderer: (row: any) => (
      <span>
        {DecoratedPrice(row.totalAmount + (row.type === 2 ? 3.99 : 0))}
      </span>
    ),
    width: '8%',
    type: TABLE_DATA_TYPE.currency,
  },
  {
    name: STRINGS.actions,
    key: 'Action',
    width: '30%',
    type: TABLE_DATA_TYPE.component,
    customCss: 'whitespace-nowrap',
  },
];

function ActionButtons({ row }: any) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [showDetails, setShowDetails] = useState(false);
  const [paying, setPaying] = useState(false);
  const [fetchSingleOrder] = useLazyOrderByIdQuery();
  const [deleteSingleOrder] = useDeleteOrderMutation();
  const [kitchenPrint] = useKitchPrinterMutation();
  const [printThisOrder] = usePrintOrderByIdMutation();
  const [printerDataGenerator] = usePrintOrderByOrderDetailsMutation();
  const [printRecount] = useUpdateReprintCountByOrderMutation();
  const [updatePaymentForUnpaid] = useUpdatePaymentForUnpaidMutation();
  const { role, id } = useAppSelector((state) => state.store.employee);
  const { paymentMethods, terminal, employee, store } = useAppSelector(
    (state) => state.store,
  );
  const { usePaymentGateway } = useAppSelector(
    (state) => state.store.internalSetting,
  );
  const gwTerminals = useAppSelector((state) => state.paymentGateway.terminals);
  const gwActiveTerminalId = useAppSelector(
    (state) => state.paymentGateway.activeTerminalId,
  );
  const [showTerminalModal, setShowTerminalModal] = useState(false);

  const [fetchDealsDatam] = useLazyDealsDataQuery();
  const { taxes: storeTaxes, parkedId } = useAppSelector(
    (state) => state.store,
  );
  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);
  const onPrintLastOrder = async (id?: number) => {
    const foundedOrderId = id ? id : null;

    if (foundedOrderId) {
      await PrintOrderDetailsByOrderId({
        orderId: foundedOrderId,
        storeAddress: store.address,
        employee,
        isDuplicate: id ? false : true,
        isMasterDevice: (terminal as any)?.isMaster,
        kitchenPrint,
        printThisOrder,
        printRecount,
        printerDataGenerator,
        priceExclusiveTax,
      });
    }
  };
  const orderPrepStatus = useAppSelector(
    (state) => state.order.orderPreprationStatus,
  );

  const onCloseModal = () => setShowDetails(false);
  const onShowModal = () => setShowDetails(true);

  const onPayDirect = async (methodType: number, terminalId?: number) => {
    const method = paymentMethods.find((m) => m.type === methodType);
    if (!method) return;
    const paidAmount = row.totalAmount + (row.type === 2 ? 3.99 : 0);

    let terminalConfig: TerminalConfig | undefined;
    if (usePaymentGateway && methodType === PAYMENT_METHOD_TYPE.DIGITAL) {
      if (gwTerminals.length === 0) {
        showAlert('No active payment terminals found. Please check settings.');
        return;
      }
      const resolvedTerminalId =
        terminalId ??
        gwActiveTerminalId ??
        (gwTerminals.length === 1 ? gwTerminals[0].id : null);
      if (resolvedTerminalId === null) {
        setShowTerminalModal(true);
        return;
      }
      dispatch(setActiveTerminal(resolvedTerminalId));
      terminalConfig = gwTerminals.find(
        (t) =>
          Number(t.id) === Number(resolvedTerminalId) ||
          Number(t.terminalId) === Number(resolvedTerminalId),
      );
    }

    setPaying(true);
    try {
      const result: any = await updatePaymentForUnpaid({
        orderId: row.id,
        paymentMethodId: method.id,
        paymentMethodName: method.name,
        paymentMethodType: method.type,
        changedAmount: 0,
        paidAmount,
        ...(terminalConfig && {
          terminalConfig,
          gatewayPaymentAmount: Math.round(paidAmount * 100) / 100,
        }),
      });

      if (result?.error) {
        const errPayload = result.error?.data;
        throw new Error(
          errPayload?.message || errPayload?.error || 'Payment failed',
        );
      }
      const responseData = result?.data;
      if (
        responseData &&
        (responseData.success === false || responseData.status === false)
      ) {
        throw new Error(responseData.message || 'Payment failed');
      }

      await onPrintLastOrder(row.id);
      dispatch(toggleRefresh());
    } catch (err: any) {
      showAlert(err?.message || 'Payment failed');
    } finally {
      setPaying(false);
    }
  };

  const onUnParkOrder = async (type: string) => {
    await fetchSingleOrder({ orderId: row?.id })?.then(async (res: any) => {
      const order = res?.data || {};
      await loadParkedOrderIntoCart(
        order,
        {
          dispatch,
          storeTaxes,
          priceExclusiveTax,
          role,
          id,
          fetchDealsDatam,
        },
        {
          deleteSingleOrder: (oid: number) => deleteSingleOrder(oid),
          sourceOrderId: row?.id,
          preserveAdvanceOrderState: Boolean(order?.advanceOrderTime),
          navigate,
          navigateTo:
            type === 'pay' ? APP_ROUTES.payOrderFull : APP_ROUTES.menuFullPath,
        },
      );
    });
  };
  return (
    <>
      <div className="relative flex flex-nowrap items-center justify-start gap-1.5 md:gap-2 pr-1">
        {hasAdvanceSchedule(row) ? (
          <span
            className="pointer-events-none absolute -right-0.5 -top-1 z-[1] h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white"
            title="Advance order"
            aria-hidden
          />
        ) : null}
        <button
          type="button"
          className="min-w-[28px] min-h-[28px] w-7 h-7 md:w-8 md:h-8 flex-shrink-0 flex justify-center items-center rounded border border-gray-400 hover:shadow bg-white cursor-pointer"
          onClick={onShowModal}
          aria-label="View order"
        >
          <img
            src={viewIcon}
            alt="View"
            className="w-3.5 h-3.5 md:w-4 md:h-4"
          />
        </button>
        {orderPrepStatus == 25 ? null : (
          <>
            {row.isPaid === 0 ? (
              <>
                <Button
                  label={STRINGS.edit}
                  customClass="!inline-flex !items-center !justify-center !text-center bg-primary font-medium md:font-bold text-[10px] md:text-xs xl:text-sm !min-h-[30px] md:!min-h-[38px] !min-w-[72px] md:!min-w-[92px] !py-2 !px-4 whitespace-nowrap flex-shrink-0"
                  onClick={() => {
                    if (parkedId === 0) {
                      onUnParkOrder('edit');
                    } else {
                      showAlert('Please Complete Order In Cart');
                    }
                  }}
                  disabled={paying}
                />
                <Button
                  label={STRINGS.cash}
                  customClass="!inline-flex !items-center !justify-center !text-center bg-primary font-medium md:font-bold text-[10px] md:text-xs xl:text-sm !min-h-[30px] md:!min-h-[38px] !min-w-[60px] md:!min-w-[76px] !py-2 !px-3 whitespace-nowrap flex-shrink-0"
                  disabled={
                    paying ||
                    !paymentMethods.some(
                      (m) => m.type === PAYMENT_METHOD_TYPE.CASH,
                    )
                  }
                  onClick={() => onPayDirect(PAYMENT_METHOD_TYPE.CASH)}
                />
                <Button
                  label={STRINGS.card}
                  customClass="!inline-flex !items-center !justify-center !text-center bg-primary font-medium md:font-bold text-[10px] md:text-xs xl:text-sm !min-h-[30px] md:!min-h-[38px] !min-w-[60px] md:!min-w-[76px] !py-2 !px-3 whitespace-nowrap flex-shrink-0"
                  disabled={
                    paying ||
                    !paymentMethods.some(
                      (m) => m.type === PAYMENT_METHOD_TYPE.DIGITAL,
                    )
                  }
                  onClick={() => onPayDirect(PAYMENT_METHOD_TYPE.DIGITAL)}
                />
              </>
            ) : (
              <div className="border rounded border-primary px-1.5 py-1 md:py-1.5 text-primary font-medium md:font-bold text-[10px] md:text-sm whitespace-nowrap flex-shrink-0 flex items-center justify-center">
                {STRINGS.paid}
              </div>
            )}
          </>
        )}
      </div>

      {showDetails && (
        <OrderDetailModal onCloseModal={onCloseModal} id={row.id} />
      )}

      {showTerminalModal && (
        <TerminalSelectionModal
          terminals={gwTerminals}
          onClose={() => setShowTerminalModal(false)}
          onConfirm={(terminalId) => {
            setShowTerminalModal(false);
            onPayDirect(PAYMENT_METHOD_TYPE.DIGITAL, terminalId);
          }}
        />
      )}
    </>
  );
}

function OrderStatusTable() {
  const [UpdateOrderArrayPreparationStatus] =
    useUpdateOrderArrayPreparationStatusMutation();
  const dispatch = useAppDispatch();
  const [selection, onRowSelection] = useState<number[]>([]);
  const [completeBtnLoading, setCompleteBtnLoading] = useState(false);
  const orderType = useAppSelector((state) => state.order.orderType);
  const refresh = useAppSelector((state) => state.order.refresh);
  const employeeId = useAppSelector((state) => state?.store?.employee?.id);
  const thisTerminal = useAppSelector((state) => state.store.terminal) as any;

  const orderPrepStatus = useAppSelector(
    (state) => state.order.orderPreprationStatus,
  );
  const { searchText, paidFilter } = useAppSelector((state) => state.order);
  const [fetchOrdersTotal] = useLazyOrderTabsSummaryCountQuery();
  const [fetchTypeOrders, { data: ordersLists = [] }] =
    useLazyFetchOrdersByTypeAndPrepQuery();

  const { usePaymentGateway } = useAppSelector(
    (state) => state.store.internalSetting,
  );
  const storeId = useAppSelector((state) => state.store.store.id);
  const [fetchTerminalConfigs] = useLazyGetTerminalConfigsQuery();

  useEffect(() => {
    if (!usePaymentGateway || !storeId) return;
    fetchTerminalConfigs({ storeId })
      .unwrap()
      .then((terminals) => dispatch(setTerminals(terminals)))
      .catch(() => {});
  }, [usePaymentGateway, storeId]);

  useEffect(() => {
    const execute = async () => {
      await fetchTypeOrders({
        type: orderType,
        orderPreparationStatus: orderPrepStatus,
        employeeId,
      });
    };
    execute();
  }, [orderType, orderPrepStatus]);

  useEffect(() => {
    onRowSelection([]);
  }, [orderPrepStatus, orderType]);

  useEffectAfterMount(() => {
    const execute = async () => {
      await fetchTypeOrders({
        type: orderType,
        orderPreparationStatus: orderPrepStatus,
        employeeId,
      });
    };
    execute();
  }, [refresh]);

  const onRefetch = async () => {
    await fetchTypeOrders({
      type: orderType,
      orderPreparationStatus: orderPrepStatus,
      employeeId,
    }).then(async (res: any) => {});
    await fetchOrdersTotal({
      type: orderType,
      employeeId,
    })
      ?.then((summaryResponse: any) => {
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

  // UPDATE STATUS FUNCTION
  const onResetSelection = () => onRowSelection([]);

  const onComplete = async () => {
    setCompleteBtnLoading(true);
    await UpdateOrderArrayPreparationStatus({
      orderIds: selection as any,
      orderPreparationStatus: ORDER_PREPARATION_STATUS.COMPLETED,
      employeeId,
    }).then((resp: any) => {});
    await onRefetch();
    onResetSelection();
    setCompleteBtnLoading(false);
  };

  const onChangeToNextStatus = async () => {
    await UpdateOrderArrayPreparationStatus({
      orderIds: selection as any,
      orderPreparationStatus: getNextPrepStatus(orderPrepStatus),
      employeeId,
    });
    onResetSelection();
    await onRefetch();
  };

  const onChangeToPreviousStatus = async () => {
    await UpdateOrderArrayPreparationStatus({
      orderIds: selection as any,
      orderPreparationStatus: getPreviousPrepStatus(orderPrepStatus),
      employeeId,
    });
    onResetSelection();
    await onRefetch();
  };

  const onCancelOrders = async () => {
    await UpdateOrderArrayPreparationStatus({
      orderIds: selection as any,
      orderPreparationStatus: ORDER_PREPARATION_STATUS.CANCELLED,
      isPark: orderPrepStatus === 5 ? true : false,
      ...(thisTerminal?.isMaster && { employeeId }),
    });
    await onRefetch();
    onResetSelection();
  };

  const getNextStatusString = () => {
    switch (orderPrepStatus) {
      case ORDER_PREPARATION_STATUS.NEW_ORDER:
        return STRINGS.inKitchen;
      case ORDER_PREPARATION_STATUS.IN_KITCHEN:
        return STRINGS.readyToCollect;
      case ORDER_PREPARATION_STATUS.READY_TO_COLLECT:
        return STRINGS.completed;
      default:
        return '';
    }
  };

  const isDevliveryOrderExistIn = () => {
    if (selection?.length > 0) {
      if (orderPrepStatus === ORDER_PREPARATION_STATUS.IN_KITCHEN) {
        const existedDevliveryOrder = ordersLists?.filter(
          (ord: any) => ord.type === ORDER_TYPE.Delivery,
        );
        const filterdOrders = existedDevliveryOrder.filter(
          (order: { id: number }) => selection.includes(order.id),
        );
        if (filterdOrders?.length > 0) {
          return true;
        }
        return false;
      }
      if (orderPrepStatus === ORDER_PREPARATION_STATUS.READY_TO_COLLECT) {
        const existedDevliveryOrder = ordersLists?.filter(
          (ord: any) => ord.type === ORDER_TYPE.Delivery && ord.isPaid === 0,
        );
        const filterdOrders = existedDevliveryOrder.filter(
          (order: { id: number }) => selection?.includes(order.id),
        );
        if (filterdOrders?.length > 0) {
          return true;
        }
        return false;
      }
      if (orderPrepStatus === ORDER_PREPARATION_STATUS.NEW_ORDER) {
        const existedDevliveryOrder = ordersLists?.filter(
          (ord: any) => ord.type === ORDER_TYPE.Delivery && ord.isPaid === 0,
        );
        const filterdOrders = existedDevliveryOrder.filter(
          (order: { id: number }) => selection.includes(order.id),
        );
        if (filterdOrders?.length > 0) {
          return true;
        }
        return false;
      }
    }

    return false;
  };

  return (
    <div className="h-[100%] w-full">
      <div className="h-[88%]">
        <Table
          config={CustomerTableConfig(orderType)}
          data={(() => {
            let list = ordersLists ?? [];
            if (paidFilter === 'paid') {
              list = list?.filter((order: any) => order.isPaid === 1);
            } else if (paidFilter === 'unpaid') {
              list = list?.filter((order: any) => order.isPaid === 0);
            }
            if (searchText) {
              list = list.filter((order: any) =>
                Object.values(order)
                  ?.filter(
                    (v) => typeof v === 'string' || typeof v === 'number',
                  )
                  ?.some((v) =>
                    String(v)
                      ?.toLowerCase()
                      ?.includes(searchText.toLowerCase()),
                  ),
              );
            }
            return list;
          })()}
          selectionRequired
          selection={selection}
          onRowSelection={onRowSelection}
          ActionComponent={ActionButtons}
        />
      </div>

      {selection?.length !== 0 && ordersLists?.length > 0 && (
        <div className="h-[12%] min-h-[52px] flex flex-wrap gap-2 md:gap-4 items-center justify-start px-2 md:px-6 py-2 border-t-2 w-full">
          {orderPrepStatus !== ORDER_PREPARATION_STATUS.CANCELLED ? (
            <Button
              label={STRINGS.resetSelection}
              onClick={onResetSelection}
              customClass="!inline-flex !items-center !justify-center min-w-[100px] w-[140px] md:w-[180px] h-10 md:h-[50px] text-[10px] md:text-xs xl:text-base font-medium md:font-bold whitespace-nowrap flex-shrink-0 !bg-gray-500"
            />
          ) : null}
          {orderPrepStatus !== ORDER_PREPARATION_STATUS.COMPLETED &&
            orderPrepStatus !== ORDER_PREPARATION_STATUS.PARK_ORDER &&
            orderPrepStatus !== ORDER_PREPARATION_STATUS.CANCELLED && (
              <>
                {!ordersLists?.some(
                  (item: any) =>
                    item.isPaid === 0 && selection.includes(item.id),
                ) && (
                  <Button
                    label={STRINGS.completed}
                    onClick={onComplete}
                    customClass="!inline-flex !items-center !justify-center min-w-[100px] w-[140px] md:w-[180px] h-10 md:h-[50px] text-[10px] md:text-xs xl:text-base font-medium md:font-bold whitespace-nowrap flex-shrink-0"
                    disabled={completeBtnLoading}
                  />
                )}
                {orderPrepStatus !==
                  ORDER_PREPARATION_STATUS.READY_TO_COLLECT &&
                  orderPrepStatus !== ORDER_PREPARATION_STATUS.PARK_ORDER && (
                    <Button
                      label={getNextStatusString()}
                      onClick={onChangeToNextStatus}
                      customClass="!inline-flex !items-center !justify-center min-w-[100px] w-[140px] md:w-[180px] h-10 md:h-[50px] text-[10px] md:text-xs xl:text-base font-medium md:font-bold whitespace-nowrap flex-shrink-0"
                    />
                  )}
              </>
            )}
          {orderPrepStatus !== ORDER_PREPARATION_STATUS.NEW_ORDER &&
          orderPrepStatus !== ORDER_PREPARATION_STATUS.PARK_ORDER &&
          orderPrepStatus !== ORDER_PREPARATION_STATUS.CANCELLED ? (
            <Button
              label={STRINGS.revertStatus}
              onClick={onChangeToPreviousStatus}
              customClass="!inline-flex !items-center !justify-center min-w-[100px] w-[140px] md:w-[180px] h-10 md:h-[50px] text-[10px] md:text-xs xl:text-base font-medium md:font-bold whitespace-nowrap flex-shrink-0 !bg-gray-400"
            />
          ) : null}
          {orderPrepStatus !== ORDER_PREPARATION_STATUS.COMPLETED &&
            orderPrepStatus !== ORDER_PREPARATION_STATUS.CANCELLED &&
            !ordersLists?.some(
              (item: any) => item.isPaid === 1 && selection.includes(item.id),
            ) && (
              <Button
                label={STRINGS.failedOrder}
                onClick={onCancelOrders}
                customClass="!inline-flex !items-center !justify-center min-w-[100px] w-[140px] md:w-[180px] h-10 md:h-[50px] text-[10px] md:text-xs xl:text-base font-medium md:font-bold whitespace-nowrap flex-shrink-0 !bg-red"
              />
            )}
        </div>
      )}
    </div>
  );
}
export default OrderStatusTable;
