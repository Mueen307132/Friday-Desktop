/* eslint-disable react/no-unstable-nested-components */

import { createPortal } from 'react-dom';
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

function OrderDetailModal({
  onCloseModal,
  orderData,
}: {
  onCloseModal: () => void;
  orderData: any;
}) {
  function ProductContainer() {
    return (
      <div className="py-6 flex-1 min-h-0 overflow-auto">
        {orderData.orderProducts?.map((p: any, index: number) => {
          const hasModifiers =
            p.orderProductModifiers && p.orderProductModifiers?.length > 0;
          return (
            <div className="py-3" key={p.productId}>
              <div
                className={`grid grid-cols-3 justify-between ${index % 2 === 0 ? 'bg-white' : 'bg-gray-100'} px-3`}
              >
                <span className="text-sm text-left">{p.productName}</span>
                <span className="text-sm">{p.quantity}</span>
                <span className="text-sm text-end">
                  {DecoratedPrice(
                    p.netAmount -
                      calcModsUnitPrice(p.orderProductModifiers) *
                        (p.quantity ?? 1),
                  )}
                </span>
              </div>
              {hasModifiers && (
                <div className="mt-1.5 pt-1.5 px-3 border-t border-gray-100">
                  <div className="grid grid-cols-3">
                    <div className="col-span-3">
                      <ModifierList
                        modifiers={p.orderProductModifiers}
                        totalCount={p.quantity ?? 1}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  const accumulatedPayment = orderData?.orderPayments?.reduce(
    (acc: any, payment: any) => {
      acc.totalAmount += payment.totalAmount || 0;
      acc.paidAmount += payment.paidAmount || 0;
      acc.subTotal += payment.subTotal || 0;
      acc.tax += payment.tax || 0;
      acc.discount += payment.discount || 0;
      acc.deliveryCharges += payment.deliveryCharges || 0;
      acc.tip += payment.tip || 0;
      acc.refundedAmount += payment.refundedAmount || 0;
      acc.changedAmount += payment.changedAmount || 0;
      acc.customDeliveryCharges =
        orderData?.type === ORDER_TYPE.Delivery ? 3.99 : 0;

      return acc;
    },
    {
      totalAmount: 0,
      paidAmount: 0,
      subTotal: 0,
      tax: 0,
      discount: 0,
      deliveryCharges: 0,
      tip: 0,
      refundedAmount: 0,
      changedAmount: 0,
    },
  );

  function BillContainer() {
    return (
      <div className="py-2 border-t divide-y">
        <div className="flex justify-between px-3 py-2">
          <span className="text-sm">{STRINGS.subTotal}</span>
          <span className="text-sm">
            {DecoratedPrice(accumulatedPayment?.subTotal || 0)}
          </span>
        </div>
        <div className="flex justify-between px-3 py-2">
          <span className="text-sm">{STRINGS.discount}</span>
          <span className="text-sm">
            {DecoratedPrice(accumulatedPayment?.discount)}
          </span>
        </div>
        <div className="flex justify-between px-3 py-2">
          <span className="text-sm">{STRINGS.Tax}</span>
          <span className="text-sm">
            {DecoratedPrice(accumulatedPayment?.tax ?? 0)}
          </span>
        </div>
        {orderData?.type === ORDER_TYPE.Delivery && (
          <div className="flex justify-between px-3 py-2">
            <span className="text-sm">{STRINGS.deliveryCharges}</span>
            <span className="text-sm">
              {DecoratedPrice(
                accumulatedPayment?.customDeliveryCharges || 3.99,
              )}
            </span>
          </div>
        )}
        {accumulatedPayment?.refundedAmount > 0 && (
          <div className="flex justify-between px-3 py-2">
            <span className="text-sm text-red-500">{STRINGS.refunded}</span>
            <span className="text-sm text-red-500">
              -{DecoratedPrice(accumulatedPayment?.refundedAmount)}
            </span>
          </div>
        )}
        <div className="flex justify-between px-3 py-2">
          <span className="text-sm font-bold">{STRINGS.total}</span>
          <span className="text-sm font-bold">
            {DecoratedPrice(
              accumulatedPayment?.totalAmount +
                (accumulatedPayment?.customDeliveryCharges || 0),
            )}
          </span>
        </div>
      </div>
    );
  }

  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center bg-fade z-[9999]">
      <div className="absolute bg-stone-100 p-4 rounded-lg w-[600px] min-h-[50vh] max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex flex-col flex-1 min-h-0">
          <div className="w-full text-center shrink-0">
            <p className="font-medium uppercase">
              {STRINGS.order}-${orderData?.code}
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
