import moment from 'moment';
import { useState } from 'react';
import { showAlert } from 'renderer/utils/alert';
import { useNavigate } from 'react-router-dom';
import Button from 'renderer/components/Button';
import { useLazyDealsDataQuery } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import {
  useAdvanceOrdersListQuery,
  useDeleteOrderMutation,
  useLazyOrderByIdQuery,
  useMoveAdvanceOrderToKitchenMutation,
} from 'renderer/hooks/masterSlaveHooksSlices/order/order.api';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import { loadParkedOrderIntoCart } from 'renderer/screens/order/loadParkedOrderIntoCart';
import OrderDetailModal from 'renderer/screens/customer/components/OrderDetails';
import { DecoratedPrice } from 'utils/helper';
import { viewIcon } from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import { ORDER_PREPARATION_STATUS, ORDER_TYPE } from 'utils/types';
import { ORDER_TPYE_INTERNAL } from 'utils/types';
import { isPaidAdvanceReplacementOrder } from 'utils/orderEditGuards';

function orderTypeLabel(type: number): string {
  switch (type) {
    case ORDER_TYPE.Delivery:
      return STRINGS.delivery;
    case ORDER_TYPE.Pickup:
      return STRINGS.pickup;
    case ORDER_TYPE.Dining:
      return STRINGS.dineIn;
    case ORDER_TYPE.Collection:
      return STRINGS.takeaway;
    default:
      return String(type);
  }
}

function formatAdvanceUtc(iso: string): string {
  const m = moment.utc(iso);
  if (!m.isValid()) return iso;
  return m.local().format('ddd, MMM D, YYYY h:mm A');
}

function isUnpaid(isPaid: unknown): boolean {
  return isPaid === 0 || isPaid === false || isPaid === '0';
}

function getAdvanceTimeRaw(row: any): string {
  const v =
    row?.advanceOrderTime ?? row?.advanceTime ?? row?.advance_order_time;
  if (v == null) return '';
  return String(v).trim();
}

function hasAdvanceSchedule(row: any): boolean {
  const raw = getAdvanceTimeRaw(row);
  if (!raw) return false;
  return moment.utc(raw).isValid();
}

function isUpcomingInNextHalfHour(order: any): boolean {
  const scheduledTs = moment
    .utc(order?.advanceOrderTime || '')
    .local()
    .valueOf();
  if (!Number.isFinite(scheduledTs)) return false;
  const now = Date.now();
  const nextFortyFiveMinutes = now + 45 * 60 * 1000;
  return scheduledTs >= now && scheduledTs <= nextFortyFiveMinutes;
}

function isDueNowOrSoonOrPast(order: any): boolean {
  const scheduledTs = moment
    .utc(order?.advanceOrderTime || '')
    .local()
    .valueOf();
  if (!Number.isFinite(scheduledTs)) return false;
  const nextFortyFiveMinutes = Date.now() + 45 * 60 * 1000;
  return scheduledTs <= nextFortyFiveMinutes;
}

function AdvanceOrderListPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { data, isFetching, isError, refetch } = useAdvanceOrdersListQuery(
    undefined,
    { refetchOnMountOrArgChange: true },
  );
  const [fetchSingleOrder] = useLazyOrderByIdQuery();
  const [fetchDealsDatam] = useLazyDealsDataQuery();
  const [deleteSingleOrder] = useDeleteOrderMutation();
  const [moveAdvanceOrderToKitchenApi] = useMoveAdvanceOrderToKitchenMutation();
  const { taxes: storeTaxes } = useAppSelector((state) => state.store);
  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);
  const { role, id } = useAppSelector((state) => state.store.employee);
  const [loadingOrderId, setLoadingOrderId] = useState<number | null>(null);
  const [detailOrder, setDetailOrder] = useState<any>(null);
  const [loadingDetailId, setLoadingDetailId] = useState<number | null>(null);
  const [movingToKitchenId, setMovingToKitchenId] = useState<number | null>(
    null,
  );

  const rows = Array.isArray(data) ? data : [];
  const sortedRows = [...rows].sort((a: any, b: any) => {
    const aUpcoming = isUpcomingInNextHalfHour(a) ? 1 : 0;
    const bUpcoming = isUpcomingInNextHalfHour(b) ? 1 : 0;
    if (aUpcoming !== bUpcoming) return bUpcoming - aUpcoming;
    const aTs = moment.utc(a?.advanceOrderTime || '').valueOf();
    const bTs = moment.utc(b?.advanceOrderTime || '').valueOf();
    return aTs - bTs;
  });

  const openOrderDetails = async (orderId: number) => {
    setLoadingDetailId(orderId);
    try {
      const res = await fetchSingleOrder({ orderId });
      const order = (res as any)?.data;
      if (order) setDetailOrder(order);
      else showAlert('Could not load order details.');
    } catch {
      showAlert('Could not load order details.');
    } finally {
      setLoadingDetailId(null);
    }
  };

  const loadOrder = async (orderId: number, mode: 'edit' | 'pay') => {
    setLoadingOrderId(orderId);
    try {
      const res = await fetchSingleOrder({ orderId });
      const order = (res as any)?.data || {};
      const shouldExitAdvanceFlowForEdit =
        mode === 'edit' && isDueNowOrSoonOrPast(order);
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
          deleteSingleOrder: (oid: number) => deleteSingleOrder(oid) as any,
          sourceOrderId: orderId,
          preserveAdvanceOrderState: true,
          preserveAdvanceFlow: !shouldExitAdvanceFlowForEdit,
          navigate,
          navigateTo:
            mode === 'pay' ? APP_ROUTES.payOrderFull : APP_ROUTES.menuFullPath,
        },
      );
    } catch {
      showAlert('Could not load order. Try again.');
    } finally {
      setLoadingOrderId(null);
    }
  };

  const loadOrderModify = async (orderId: number) => {
    setLoadingOrderId(orderId);
    try {
      const res = await fetchSingleOrder({ orderId });
      const order = (res as any)?.data || {};
      const shouldExitAdvanceFlowForEdit = isDueNowOrSoonOrPast(order);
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
          deleteSingleOrder: (oid: number) => deleteSingleOrder(oid) as any,
          sourceOrderId: orderId,
          preserveAdvanceOrderState: true,
          preserveAdvanceFlow: !shouldExitAdvanceFlowForEdit,
          navigate,
          navigateTo: APP_ROUTES.menuFullPath,
          paidAdvanceParkedModify: { orderId },
        },
      );
    } catch {
      showAlert('Could not load order. Try again.');
    } finally {
      setLoadingOrderId(null);
    }
  };

  const moveOrderToKitchen = async (orderId: number) => {
    setMovingToKitchenId(orderId);
    try {
      await moveAdvanceOrderToKitchenApi({ orderId, employeeId: id }).unwrap();
      await refetch();
    } catch {
      showAlert('Could not move order to kitchen. Try again.');
    } finally {
      setMovingToKitchenId(null);
    }
  };
  function isUpcomingParked(order: any): boolean {
    const scheduledTs = moment
      .utc(order?.advanceOrderTime || '')
      .local()
      .valueOf();
    if (!Number.isFinite(scheduledTs)) return false;
    const now = Date.now();
    const nextFortyFiveMinutes = now + 45 * 60 * 1000;
    const inWindow = scheduledTs >= now && scheduledTs <= nextFortyFiveMinutes;

    return inWindow;
  }
  return (
    <div className="h-full p-3">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900">
          {STRINGS.advanceOrderListTitle}
        </h2>
        <button
          type="button"
          className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-800 hover:bg-gray-50"
          onClick={() => refetch()}
        >
          {STRINGS.refresh}
        </button>
      </div>

      <div className="h-[calc(100vh-180px)] overflow-auto rounded-lg border border-gray-200 bg-white">
        {isFetching && (
          <p className="p-4 text-center text-sm text-gray-700">Loading...</p>
        )}
        {isError && !isFetching && (
          <p className="p-4 text-center text-sm text-red-600">
            {STRINGS.failedOrder}
          </p>
        )}
        {!isFetching && !isError && rows.length === 0 && (
          <p className="p-4 text-center text-sm text-gray-700">
            {STRINGS.noAdvanceOrders}
          </p>
        )}
        {!isFetching && rows.length > 0 && (
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead className="sticky top-0 z-10 bg-gray-100">
              <tr className="border-b border-gray-200 text-xs font-bold uppercase text-gray-700">
                <th className="px-3 py-2">{STRINGS.orderNumber}</th>
                <th className="px-3 py-2">{STRINGS.customer}</th>
                <th className="px-3 py-2">
                  {STRINGS.advanceOrderScheduledFor}
                </th>
                <th className="px-3 py-2">{STRINGS.orderTime}</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">{STRINGS.paid}</th>
                <th className="px-3 py-2">{STRINGS.total}</th>
                <th className="px-3 py-2">{STRINGS.actions}</th>
              </tr>
            </thead>
            <tbody>
              {sortedRows.map((row: any) => (
                <tr
                  key={row.id}
                  className="border-b border-gray-100 hover:bg-gray-50"
                >
                  <td className="px-3 py-2 font-semibold text-gray-900">
                    {row.code}
                  </td>
                  <td className="max-w-[180px] truncate px-3 py-2 text-gray-800">
                    {row.customerName}
                    {row.phoneNumber ? (
                      <span className="block text-xs text-gray-500">
                        {row.phoneNumber}
                      </span>
                    ) : null}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-gray-800 font-bold">
                    {formatAdvanceUtc(row.advanceOrderTime)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-xs text-gray-600">
                    {row.orderDate
                      ? moment.utc(row.orderDate).local().format('MMM D h:mm A')
                      : '—'}
                  </td>
                  <td className="px-3 py-2">
                    {orderTypeLabel(Number(row.type))}
                  </td>
                  <td className="px-3 py-2">
                    {row.isPaid ? STRINGS.yes : STRINGS.no}
                  </td>
                  <td className="px-3 py-2 font-semibold tabular-nums">
                    {DecoratedPrice(
                      (row.totalAmount ?? 0) + (row.type === 2 ? 3.99 : 0),
                    )}
                  </td>
                  <td className="relative whitespace-nowrap px-2 py-1">
                    {isUpcomingParked(row) &&
                    row.status === ORDER_TPYE_INTERNAL.parkOrder ? (
                      <span
                        className="absolute right-1 top-1 z-[1] inline-block h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white"
                        title="Advance order"
                      />
                    ) : null}
                    <div className="flex flex-wrap items-center justify-start gap-1.5">
                      <button
                        type="button"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-gray-300 bg-white shadow-sm transition-colors hover:bg-gray-50 disabled:opacity-50"
                        onClick={() => openOrderDetails(row.id)}
                        disabled={
                          loadingOrderId !== null || loadingDetailId !== null
                        }
                        title={STRINGS.viewOrderDetails}
                        aria-label={STRINGS.viewOrderDetails}
                      >
                        {loadingDetailId === row.id ? (
                          <span className="text-xs text-gray-600">…</span>
                        ) : (
                          <img src={viewIcon} alt="" className="h-4 w-4" />
                        )}
                      </button>
                      {(() => {
                        const isPaid = !isUnpaid(row.isPaid);
                        const isUnpaidRow = isUnpaid(row.isPaid);
                        const isParked =
                          Number(row?.status) ===
                          Number(ORDER_TPYE_INTERNAL.parkOrder);
                        const isUpcoming = isUpcomingInNextHalfHour(row);
                        const showMoveToKitchen = isParked && isUpcoming;

                        if (
                          isPaid &&
                          isParked &&
                          !isPaidAdvanceReplacementOrder(row)
                        ) {
                          return (
                            <>
                              <Button
                                label={STRINGS.modifyOrder}
                                onClick={() => loadOrderModify(row.id)}
                                disabled={loadingOrderId !== null}
                                customClass="!inline-flex !min-h-[30px] !min-w-[88px] !items-center !justify-center !px-4 !py-2 !text-center text-xs md:!min-w-[104px]"
                              />
                              {showMoveToKitchen ? (
                                <Button
                                  label="Move to Kitchen"
                                  onClick={() => moveOrderToKitchen(row.id)}
                                  disabled={
                                    movingToKitchenId !== null ||
                                    loadingOrderId !== null ||
                                    loadingDetailId !== null
                                  }
                                  customClass="!inline-flex !min-h-[30px] !items-center !justify-center !px-4 !py-2 !text-center text-xs"
                                />
                              ) : null}
                            </>
                          );
                        }

                        if (
                          isPaid &&
                          isParked &&
                          isPaidAdvanceReplacementOrder(row) &&
                          showMoveToKitchen
                        ) {
                          return (
                            <Button
                              label="Move to Kitchen"
                              onClick={() => moveOrderToKitchen(row.id)}
                              disabled={
                                movingToKitchenId !== null ||
                                loadingOrderId !== null ||
                                loadingDetailId !== null
                              }
                              customClass="!inline-flex !min-h-[30px] !items-center !justify-center !px-4 !py-2 !text-center text-xs"
                            />
                          );
                        }

                        if (isUnpaidRow) {
                          return (
                            <>
                              <Button
                                label={STRINGS.edit}
                                onClick={() => loadOrder(row.id, 'edit')}
                                disabled={loadingOrderId !== null}
                                customClass="!inline-flex !min-h-[30px] !min-w-[88px] !items-center !justify-center !px-4 !py-2 !text-center text-xs md:!min-w-[104px]"
                              />
                              <Button
                                label={STRINGS.payToComplete}
                                onClick={() => loadOrder(row.id, 'pay')}
                                disabled={loadingOrderId !== null}
                                customClass="!inline-flex !min-h-[30px] !min-w-[88px] !items-center !justify-center !px-4 !py-2 !text-center text-xs md:!min-w-[104px]"
                              />
                              {showMoveToKitchen ? (
                                <Button
                                  label="Move to Kitchen"
                                  onClick={() => moveOrderToKitchen(row.id)}
                                  disabled={
                                    movingToKitchenId !== null ||
                                    loadingOrderId !== null ||
                                    loadingDetailId !== null
                                  }
                                  customClass="!inline-flex !min-h-[30px] !items-center !justify-center !px-4 !py-2 !text-center text-xs"
                                />
                              ) : null}
                            </>
                          );
                        }

                        return null;
                      })()}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {detailOrder ? (
        <div className="fixed inset-0 z-[40]">
          <OrderDetailModal
            orderData={detailOrder}
            onCloseModal={() => setDetailOrder(null)}
          />
        </div>
      ) : null}
    </div>
  );
}

export default AdvanceOrderListPage;
