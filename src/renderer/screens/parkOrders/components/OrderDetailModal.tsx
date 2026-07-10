/* eslint-disable react/no-unstable-nested-components */
import { skipToken } from '@reduxjs/toolkit/query';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLazyDealsDataQuery } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import {
  useOrderByIdQuery,
  usePrintOrderByOrderDetailsMutation,
  useUpdateReprintCountByOrderMutation,
} from 'renderer/hooks/masterSlaveHooksSlices/order/order.api';
import { formatProducts } from 'renderer/screens/history/history.helper';
import { DecoratedPrice } from 'utils/helper';
import { btnClose } from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import { ORDER_TYPE } from 'utils/types';
import { ModifierList } from 'renderer/screens/cart/component/CartBody';

function calcModsUnitPrice(mods: any[]): number {
  return (mods ?? []).reduce((acc: number, mod: any) => {
    const vals = mod.orderProductModifierValues ?? mod.modifersValues ?? [];
    return acc + vals.reduce((s: number, v: any) => s + Number(v.price ?? v.salePrice ?? 0), 0);
  }, 0);
}
import { PrintOrderDetailsByOrderId } from '../unpark.helper';
import { useAppSelector } from 'renderer/hooks/useRedux';
import {
  useKitchPrinterMutation,
  usePrintOrderByIdMutation,
} from 'renderer/hooks/masterSlaveHooksSlices/printer/printer.api';

function OrderDetailModal({
  onCloseModal,
  id,
}: {
  onCloseModal: () => void;
  id: number;
}) {
  const [formattedProducts, setFormattedProducts] = useState<any>([]);
  const orderPrepStatus = useAppSelector(
    (state) => state.order.orderPreprationStatus,
  );
  const thisTerminal = useAppSelector((state) => state.store.terminal) as any;
  const [printerDataGenerator] = usePrintOrderByOrderDetailsMutation();
  const {
    address,
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);
  const { employee } = useAppSelector((state) => state.store);
  const [kitchenPrint] = useKitchPrinterMutation();
  const [printThisOrder] = usePrintOrderByIdMutation();
  const [printRecount] = useUpdateReprintCountByOrderMutation();

  const { data: data = {} } = useOrderByIdQuery(
    id ? { orderId: id } : skipToken,
    {
      refetchOnMountOrArgChange: true,
    },
  );
  const [formattedDealsData] = useLazyDealsDataQuery();

  useEffect(() => {
    const getDeals = async () => {
      if (data?.orderProducts?.length) {
        const productsData = await formatProducts(
          data?.orderProducts,
          formattedDealsData,
        );
        setFormattedProducts(productsData);
      }
    };
    getDeals();
  }, [data]);

  function ProductContainer() {
    return (
      <div className="py-6 flex-1 min-h-0 overflow-auto">
        {formattedProducts?.map((p: any, index: number) => {
          const modsUnitPrice = calcModsUnitPrice(p.orderProductModifiers);
          const displayPrice = ((p.price ?? 0) - modsUnitPrice) * (p.quantity ?? 1);
          const hasModifiers = p.orderProductModifiers?.length > 0;
          return (
            <div
              className={`grid grid-cols-5 justify-between ${index % 2 === 0 ? 'bg-white' : 'bg-gray-100'} p-3`}
              key={p.productId}
            >
              <span className="text-sm text-left col-span-3">{p.productName}</span>
              <span className="text-sm">{p.quantity}</span>
              <span className="text-sm text-end">{DecoratedPrice(displayPrice)}</span>
              {hasModifiers && (
                <div className="col-span-5">
                  <ModifierList
                    modifiers={p.orderProductModifiers}
                    totalCount={p.quantity ?? 1}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }
  const onPrintLastOrder = async () => {
    const foundedOrderId = id;
    if (foundedOrderId) {
      await PrintOrderDetailsByOrderId({
        orderId: foundedOrderId,
        storeAddress: address,
        isTempSlip: true,
        employee,
        isDuplicate: true,
        isMasterDevice: thisTerminal?.isMaster,
        kitchenPrint,
        printThisOrder,
        printRecount,
        printerDataGenerator,
        priceExclusiveTax,
      });
      onCloseModal();
    } else {
      onCloseModal();
    }
  };

  function BillContainer() {
    return (
      <div className="py-2 border-t divide-y">
        <div className="flex justify-between px-3 py-2">
          <span className="text-sm">{STRINGS.subTotal}</span>
          <span className="text-sm">
            {DecoratedPrice(data.accumulatedPayment?.subTotal || 0)}
          </span>
        </div>
        <div className="flex justify-between px-3 py-2">
          <span className="text-sm">{STRINGS.discount}</span>
          <span className="text-sm">
            {DecoratedPrice(data.accumulatedPayment?.discount)}
          </span>
        </div>
        <div className="flex justify-between px-3 py-2">
          <span className="text-sm">{STRINGS.Tax}</span>
          <span className="text-sm">
            {DecoratedPrice(data.accumulatedPayment?.tax ?? 0)}
          </span>
        </div>
        {data?.type === ORDER_TYPE.Delivery && (
          <div className="flex justify-between px-3 py-2">
            <span className="text-sm">{STRINGS.deliveryCharges}</span>
            <span className="text-sm">
              {DecoratedPrice(
                data.accumulatedPayment?.customDeliveryCharges || 0,
              )}
            </span>
          </div>
        )}
        <div className="flex justify-between px-3 py-2">
          <span className="text-sm font-bold">{STRINGS.total}</span>
          <span className="text-sm font-bold">
            {DecoratedPrice(
              data.accumulatedPayment?.totalAmount +
                (data.accumulatedPayment?.customDeliveryCharges || 0),
            )}
          </span>
        </div>
        {/* 
        {data?.accumulatedPayment?.paidAmount === 0 &&
          orderPrepStatus !== 25 && (
            <div className="flex justify-end">
              <button
                onClick={onPrintLastOrder}
                className="bg-primary text-white px-4 py-2 rounded-md"
              >
                Print Order
              </button>
            </div>
          )} */}
      </div>
    );
  }

  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center bg-fade z-[9999]">
      <div className="absolute bg-stone-100 p-4 rounded-lg w-[600px] min-h-[50vh] max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex flex-col flex-1 min-h-0">
          <div className="w-full text-center shrink-0">
            <p className="font-medium uppercase">
              {STRINGS.order}-${data?.code}
            </p>
          </div>
          <ProductContainer />
          <div className="shrink-0">
            <BillContainer />
          </div>
        </div>
        <div
          className="cursor-pointer hover:shadow-sm absolute top-3 right-2 w-[30px]"
          onClick={onCloseModal}
          aria-hidden
        >
          <img src={btnClose} alt="close-btn" />
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default OrderDetailModal;
