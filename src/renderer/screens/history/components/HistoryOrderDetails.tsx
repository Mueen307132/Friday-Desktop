import { STRINGS } from 'utils/language/en';
import { skipToken } from '@reduxjs/toolkit/query';
import { useAppSelector } from 'renderer/hooks/useRedux';
import { useCallback, useEffect, useState } from 'react';
import { ORDER, ORDER_TYPE } from 'utils/types';
import {
  useLazyOrderByIdQuery,
  useOrderByIdQuery,
  usePrintOrderByOrderDetailsMutation,
  useUpdateReprintCountByOrderMutation,
} from 'renderer/hooks/masterSlaveHooksSlices/order/order.api';
import Row from 'renderer/components/common/Row';
import TextElement from 'renderer/components/common/TextElement';
import Button from 'renderer/components/Button';
import { PrintOrderDetailsByOrderId } from 'renderer/screens/parkOrders/unpark.helper';
import { useKitchPrinterMutation } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import { usePrintOrderByIdMutation } from 'renderer/hooks/masterSlaveHooksSlices/printer/printer.api';
import OrderInvoice from 'renderer/components/feature/history/OrderInvoice';
import OrderDetails from './OrderDetails';
import ItemsDetail from './ItemsDetail';
import IssueRefundModal from './IssueRefundModal';

function HistoryOrderDetails({
  toggleRefetch,
  refetchSidebar,
}: {
  toggleRefetch: boolean;
  refetchSidebar: () => void;
}) {
  const { store, employee } = useAppSelector((state) => state.store);

  const orderId = useAppSelector((state) => state.history.orderId);
  const [loading, setLoading] = useState(false);
  const employeeId = useAppSelector((state) => state?.store?.employee?.id);
  const thisTerminal = useAppSelector((state) => state.store.terminal) as any;
  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);

  const [kitchenPrint] = useKitchPrinterMutation();
  const [printThisOrder] = usePrintOrderByIdMutation();
  const [printerDataGenerator] = usePrintOrderByOrderDetailsMutation();
  const [printRecount] = useUpdateReprintCountByOrderMutation();

  const [refundModal, setRefundModal] = useState(false);
  const [order, setOrder] = useState<ORDER>();
  const [refundOrder, setRefundOrder] = useState<ORDER>();

  const [fetchSingleOrder] = useLazyOrderByIdQuery();

  const { data: _order, refetch } = useOrderByIdQuery(
    orderId ? { orderId } : skipToken,
    {
      refetchOnMountOrArgChange: true,
    },
  );

  const getBgColor = (orderType: number) => {
    return orderType === ORDER_TYPE.Delivery
      ? 'bg-orange-600'
      : orderType === ORDER_TYPE.Collection
        ? 'bg-blue-600'
        : orderType === ORDER_TYPE.Dining
          ? 'bg-green-600'
          : 'bg-gray-600';
  };

  const getType = (type) => {
    return type === ORDER_TYPE.Collection
      ? STRINGS.takeaway
      : type === ORDER_TYPE.Delivery
        ? STRINGS.delivery
        : type === ORDER_TYPE.Dining
          ? STRINGS.dineIn
          : type === ORDER_TYPE.Pickup
            ? STRINGS.pickup
            : type?.toString() || '-';
  };

  const onRecieptPrint = async () => {
    await PrintOrderDetailsByOrderId({
      orderId,
      storeAddress: store?.address,
      employee,
      isDuplicate: true,
      isMasterDevice: thisTerminal?.isMaster,
      kitchenPrint,
      printThisOrder,
      printRecount,
      printerDataGenerator,
      priceExclusiveTax,
    });
  };

  const toggleRefundModal = useCallback(
    () => setRefundModal((prev) => !prev),
    [],
  );

  const fetchOrderData = useCallback(async () => {
    setLoading(true);
    if (orderId !== 0) {
      await fetchSingleOrder({
        orderId,
        ...(!thisTerminal?.isMaster && { employeeId }),
      }).then((simpleOrder: any) => {
        if (simpleOrder?.data) {
          setOrder(simpleOrder?.data ?? {});
        }
      });
      await fetchSingleOrder({
        orderId,
        type: 'refund',
        ...(!thisTerminal?.isMaster && { employeeId }),
      }).then((refundedOrder: any) => {
        if (refundedOrder?.data) {
          setRefundOrder(refundedOrder?.data ?? {});
        }
      });
    } else {
      setOrder({});
    }
    setLoading(false);
  }, [orderId, thisTerminal?.isMaster, employeeId, fetchSingleOrder]);

  const onRefetch = () => {
    refetch();
    fetchOrderData();
    refetchSidebar();
    toggleRefundModal();
  };

  useEffect(() => {
    fetchOrderData();
  }, [orderId, toggleRefetch]);

  if (loading) return <div />;

  if (!Object?.keys(order ?? {})?.length) return <div />;

  return (
    <div className="h-full overflow-auto p-4">
      <Row className="w-full flex flex-col bg-white rounded-lg overflow-hidden">
        {/* Header */}
        <Row
          className={`w-full ${getBgColor(order?.type ?? 0)} text-white justify-between p-2 shrink-0`}
        >
          <TextElement as="h3" className="p-0 !text-white">
            Order # {order?.code}
          </TextElement>

          <div>
            <TextElement className="p-0 !text-white">
              {getType(order?.type)}
            </TextElement>
          </div>
        </Row>

        {/* Customer Details  */}
        <OrderDetails order={order as ORDER} className="p-2 w-full" />

        <ItemsDetail
          order={order as ORDER}
          refundOrder={refundOrder as ORDER}
          className="w-full p-2 space-y-2"
        />

        <Row className="w-full justify-start flex-col items-start gap-2 p-2">
          <TextElement as="h3" className="w-full">
            {STRINGS.orderNotes}
          </TextElement>

          <TextElement className="w-full">
            {order?.notes === '' ? 'Not provided' : order?.notes}
          </TextElement>
        </Row>
        {/* Footer */}
        <div className="border-t bg-white p-3 shrink-0 w-full">
          <OrderInvoice
            order={order as ORDER}
            refundOrder={refundOrder as ORDER}
          />

          <Row className="justify-between w-full gap-3">
            {order?.isPaid && !order?.isRefunded ? (
              <Button
                label={STRINGS.issueRefund}
                customClass="bg-primary font-bold text-sm w-full !py-4 mt-3"
                onClick={toggleRefundModal}
              />
            ) : (
              <div />
            )}

            {orderId ? (
              <Button
                label={STRINGS.rePrint}
                customClass="bg-primary font-bold text-sm w-full !py-4 mt-3"
                onClick={onRecieptPrint}
              />
            ) : (
              <div />
            )}
          </Row>
        </div>
      </Row>

      {refundModal && (
        <IssueRefundModal
          onCloseModal={toggleRefundModal}
          order={order}
          refetchOrder={onRefetch}
        />
      )}
    </div>
  );
}

export default HistoryOrderDetails;
