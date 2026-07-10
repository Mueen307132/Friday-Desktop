/* eslint-disable react/require-default-props */
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { showAlert } from 'renderer/utils/alert';
import { DecoratedPrice, getTaxesList } from 'utils/helper';
import { STRINGS } from 'utils/language/en';
import {
  ORDER_PAID,
  ORDER_PREPARATION_STATUS,
  ORDER_SOURCE,
  ORDER_TPYE_INTERNAL,
  ORDER_TYPE,
  PAYMENT_METHOD_TYPE,
} from 'utils/types';
import {
  resetCart,
  setIsParkOrderAsComplete,
  setPaidAmount,
  setTaxInvoiceNumber,
} from 'renderer/screens/cart/cart.slice';
import {
  setCustomer,
  setCustomerLabel,
} from 'renderer/screens/customer/customer.slice';
import { useNavigate } from 'react-router-dom';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
// import { useState } from 'react';
import { ORDER_SOURCE_TYPE } from 'renderer/screens/cart/constant';
import Button from 'renderer/components/Button';
import moment from 'moment';
import { useContext, useState } from 'react';
import {
  setNoOfReprints,
  setOrderId,
  setParkedOrderId,
} from 'renderer/screens/store/store.slice';
import createOrder from '../helper.order';
import { setCreatedOrder } from '../order.slice';
import PaymentMethodSelection from './PaymentMethodSelection';
import { CartItemState } from 'renderer/screens/cart/types';
import { getTaxInvoice } from 'utils/helper/taxing.helper';
import TipsModal from './splitBilling/TipsModal';
import { setPaidAdvanceParkedModify } from 'renderer/screens/menu/menu.slice';
import { onPrintKicthenOrder } from 'renderer/screens/parkOrders/unpark.helper';
import {
  useLazyOrderByIdQuery,
  usePostNewOrderMutation,
  useAdvancePaidModifyCheckoutMutation,
  useUpdateOrderCodeMutation,
  useUpdateReprintCountByOrderMutation,
  usePrintOrderByOrderDetailsMutation,
} from 'renderer/hooks/masterSlaveHooksSlices/order/order.api';
import {
  usePrintersListQuery,
  useKitchPrinterMutation,
  usePrintOrderByIdMutation,
  useSendEmailReceiptMutation,
} from 'renderer/hooks/masterSlaveHooksSlices/printer/printer.api';
import { PrintOrderDetailsByOrderId } from 'renderer/screens/parkOrders/unpark.helper';
import useRedeemLoyaltyPoints from 'renderer/hooks/useLoyaltyRedeemPoints';
import { NetworkContext } from 'renderer/lib/context/NetworkInfoContext';
import { useSyncLoyaltyPointsMutation } from 'renderer/screens/loyalty/loyalty.api';
import useEarnLoyaltyPoints from 'renderer/hooks/useEarnLoyaltyPoints';
import { socketInternal } from 'renderer/lib/socket';
import { ORDER_COMPLETE } from 'utils/SocketEvents';

export function ItemContainer({
  onSelect,
  value,
}: {
  onSelect: () => void;
  value: string;
}) {
  return (
    <div
      className="bg-primary-light rounded p-1.5 xl:p-2 cursor-pointer hover:shadow-sm text-center"
      onClick={onSelect}
      aria-hidden
    >
      <span className="text-xl font-bold text-primary">{value}</span>
    </div>
  );
}

/** Cash quick-amounts tuned for practical dollar tendering — returns 4 entries. */
export const getNextThreeNumbers = (amount: number) => {
  const safeAmount = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const exact = Math.round((safeAmount + Number.EPSILON) * 100) / 100;
  if (exact <= 0) return [1, 5, 10, 20];

  // Pick bill denominations scaled to the order size
  const bills =
    exact <= 50
      ? [5, 10, 20, 50, 100]
      : exact <= 200
        ? [10, 20, 50, 100, 200]
        : exact <= 500
          ? [20, 50, 100, 200, 500]
          : [50, 100, 200, 500, 1000];

  const results: number[] = [exact];
  const seen = new Set<number>([exact]);

  for (const bill of bills) {
    const multiple = Number((Math.ceil(exact / bill) * bill).toFixed(2));
    if (multiple > exact && !seen.has(multiple)) {
      seen.add(multiple);
      results.push(multiple);
      if (results.length >= 4) break;
    }
  }

  // Safety fallback — should rarely trigger
  while (results.length < 4) {
    const last = results[results.length - 1];
    results.push(Number((last + 100).toFixed(2)));
  }

  return results;
};

function PaymentSelection({
  onPay,
  paymentState,
}: {
  onPay?: (selected: number) => void;
  paymentState?: {
    discount: number;
    subTotal: number;
    delivery: number;
  };
}) {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [tipsModal, setTipsModal] = useState(false);
  const { discountSavedValue, savedByFreeItems } = useRedeemLoyaltyPoints();

  const {
    totalAmount,
    mergedItems: cartItems,
    cartItems: testParkItems,
    parkItems,
    tax,
    discount,
    subTotal,
    orderType,
    paymentMethod,
    charges,
    pickupTime,
    notes,
    deliveryNotes,
    tip,
    customDeliveryCharges,
    totalWithTip,
    loyaltyDiscounts,
    loyaltyPointsUsed,
    orderSourceType,
  } = useAppSelector((state) => state.cart);

  const { customer, guestPhoneNumber } = useAppSelector(
    (state) => state.customer,
  );
  const isNetworkOnline = useContext(NetworkContext);

  const { store, terminal, employee, tenantId, orderId, parkedId } =
    useAppSelector((state) => state.store);
  const {
    useKitchenPrinter,
    kitchenPrinterOrder,
    customerDisplay,
    defaultPrints,
  } = useAppSelector((state) => state.store.internalSetting);
  const [price, setPrice] = useState('');
  const [disable, setDisable] = useState(false);
  const { customerLabel } = useAppSelector((state) => state.customer);
  const [syncLoyalty] = useSyncLoyaltyPointsMutation();
  const { calculatePoints } = useEarnLoyaltyPoints();
  const earnedPoints = calculatePoints();
  const paidAdvanceParkedModify = useAppSelector(
    (state) => state.menu.paidAdvanceParkedModify,
  );
  const advancedOrderScheduledAtUtc = useAppSelector(
    (state) => state.menu.advancedOrderScheduledAtUtc,
  );
  const [postNewOrder] = usePostNewOrderMutation();
  const [advancePaidModifyCheckout] = useAdvancePaidModifyCheckoutMutation();
  const [updateOrderCode] = useUpdateOrderCodeMutation();
  const [fetchOrderById] = useLazyOrderByIdQuery();
  const [updateReprintCount] = useUpdateReprintCountByOrderMutation();
  const [kitchenPrint] = useKitchPrinterMutation();
  const [printThisOrder] = usePrintOrderByIdMutation();
  const [printerDataGenerator] = usePrintOrderByOrderDetailsMutation();
  const [sendEmail] = useSendEmailReceiptMutation();
  const { data: kitchenPrintersList } = usePrintersListQuery(
    {},
    { refetchOnMountOrArgChange: true },
  );

  const handleChange = (e: { target: { value: string } }) => {
    const formattedAmount = e.target.value
      .replace(/[^0-9.]/g, '')
      .replace(/(\..*)\./g, '$1');
    if (formattedAmount.split('.')[1]?.length > 2) {
      setPrice(
        parseFloat(formattedAmount)
          .toFixed(2)
          .replace(/\d(?=(\d{3})+\.)/g, '$&,'),
      );
    } else {
      setPrice(formattedAmount);
    }
  };
  const calculatedTotalAmount = paymentState
    ? paymentState.subTotal +
      tax -
      paymentState?.discount +
      paymentState?.delivery
    : orderType === ORDER_TYPE.Delivery &&
        orderSourceType === ORDER_SOURCE_TYPE.POS
      ? store.deliveryCharges + totalWithTip
      : totalWithTip;

  const amountDueForPayment = calculatedTotalAmount - discountSavedValue;
  const priceDifference =
    paidAdvanceParkedModify != null
      ? amountDueForPayment - paidAdvanceParkedModify.baselineTotal
      : null;
  const displayAmountForPayment =
    priceDifference != null ? priceDifference : amountDueForPayment;
  const chargeableAmountForPayment =
    Math.round(
      ((priceDifference != null
        ? Math.max(priceDifference, 0)
        : amountDueForPayment) +
        Number.EPSILON) *
        100,
    ) / 100;
  const isNegativePriceDifference =
    priceDifference != null && priceDifference < 0;

  const onCreateOrder = (amount: number) => {
    if (!isNetworkOnline && (earnedPoints || loyaltyPointsUsed)) {
      showAlert(
        "Loyaty Can't be used Offline. Connect to Internet or Turn off Loyalty in Settings",
      );
      return;
    }
    const payment = {
      paymentMethodId: paymentMethod?.id,
      paymentMethodName: paymentMethod?.name,
      paymentMethodType: paymentMethod?.type,
      totalAmount: calculatedTotalAmount - tip - (customDeliveryCharges || 0),
      deliveryCharges:
        orderType === ORDER_TYPE.Delivery &&
        orderSourceType === ORDER_SOURCE_TYPE.POS
          ? store.deliveryCharges
          : 0,
      customDeliveryCharges:
        orderType === ORDER_TYPE.Delivery ? customDeliveryCharges || 0 : 0,
      subTotal,
      tax,
      tip,
      discount,
      changedAmount:
        priceDifference !== null && priceDifference < 0
          ? priceDifference
          : paymentMethod?.type === PAYMENT_METHOD_TYPE.CASH
            ? amount - chargeableAmountForPayment
            : 0,
      paidAmount:
        paymentMethod?.type === PAYMENT_METHOD_TYPE.CASH
          ? amount
          : chargeableAmountForPayment,
      isRefunded: 0,
    };

    const checkParkOrderStatus =
      parkedId === 0 ||
      Object.values(testParkItems).some(
        (product: CartItemState) => product.remainingQuantity !== 0,
      )
        ? false
        : true;

    /** Advance order due within 45 minutes (same window as advance list “slot”) — pay → kitchen, not park. */
    const advanceUtc = advancedOrderScheduledAtUtc;
    const hasAdvanceSchedule =
      typeof advanceUtc === 'string' && advanceUtc.trim().length > 0;
    const advanceDueInSlot =
      hasAdvanceSchedule &&
      (() => {
        const ts = moment.utc(advanceUtc).valueOf();
        if (!Number.isFinite(ts)) return false;
        return ts <= Date.now() + 45 * 60 * 1000;
      })();

    const resolvePreprationStatusForPayment = () => {
      if (advanceDueInSlot) {
        if (orderType === ORDER_TYPE.Pickup) {
          return ORDER_PREPARATION_STATUS.NEW_ORDER;
        }
        return ORDER_PREPARATION_STATUS.IN_KITCHEN;
      }
      if (orderType === ORDER_TYPE.Pickup) {
        return ORDER_PREPARATION_STATUS.NEW_ORDER;
      }
      return !checkParkOrderStatus
        ? ORDER_PREPARATION_STATUS.IN_KITCHEN
        : ORDER_PREPARATION_STATUS.READY_TO_COLLECT;
    };

    const resolveIsParkOrderForPayment = () => {
      if (advanceDueInSlot) {
        return false;
      }
      return parkedId === 0 ? false : true;
    };

    const runOrderSuccess = async (
      thisOrder: { data?: any },
      successAmount: number,
    ) => {
      const order = thisOrder?.data ?? {};

      setDisable(false);
      if (parkedId === 0) dispatch(setOrderId(orderId + 1));
      else {
        dispatch(setParkedOrderId(0));
        dispatch(setNoOfReprints(0));
      }
      if (kitchenPrinterOrder && useKitchenPrinter) {
        onPrintKicthenOrder({
          orderId: order?.id,
          employee: {
            id: employee.id,
            name: employee.name,
          },
          customer,
          kitchenPrintersList,
          order,
        });
      }
      if (earnedPoints) {
        const payload = {
          loyaltyNumber: customer.phoneNumber,
          action: 'add',
          points: earnedPoints,
          reason: 'Earned From POS',
          storeId: store.id,
          orderExternalId: thisOrder?.data?.externalId,
        };
        syncLoyalty(payload);
      }
      if (loyaltyPointsUsed) {
        const payload = {
          loyaltyNumber: customer.phoneNumber,
          action: 'remove',
          points: loyaltyPointsUsed,
          reason: 'Redeemed On POS',
          orderId: null,
          storeId: store.id,
          loyaltySaving: discountSavedValue + savedByFreeItems,
          loyaltySpending:
            totalAmount - (discountSavedValue + savedByFreeItems),
          orderExternalId: thisOrder?.data?.externalId,
        };
        syncLoyalty(payload);
      }

      dispatch(setIsParkOrderAsComplete(true));

      if (order?.id) {
        updateOrderCode({});
        updateReprintCount({ orderId: order?.id });
      }

      dispatch(setCreatedOrder(order));
      if (customerDisplay) {
        const changedAmount =
          paymentMethod?.type === PAYMENT_METHOD_TYPE.CASH
            ? successAmount - chargeableAmountForPayment
            : 0;
        const paidAmount =
          paymentMethod?.type === PAYMENT_METHOD_TYPE.CASH
            ? successAmount
            : chargeableAmountForPayment;
        socketInternal.emit(ORDER_COMPLETE, {
          paid: paidAmount,
          change: changedAmount,
          loyaltySaved: savedByFreeItems + discountSavedValue,
        });
      }

      // navigate(APP_ROUTES.printRecieptFull);
      const taxInvoiceNumber = await getTaxInvoice({
        orderId: order?.id,
        fetchOrderById,
      });
      dispatch(setTaxInvoiceNumber(taxInvoiceNumber));

      // Auto-print receipt without navigating to the receipt page
      const storeDataJSON = await window.app.getFromStorage('store-config');
      const storeData = JSON.parse(storeDataJSON);
      const receipt = storeData.reciept;
      const vatNumber = storeData.vat_number;

      const logoUrl = await window.app.getLocalURL({ type: 'logo' });

      const taxes: [
        {
          taxValue: number;
          taxName: string;
          ruleDetailName: string;
          ruleDetailTaxPercentage: string;
        },
      ] = getTaxesList({ items: testParkItems }) || {};

      const customerPayload =
        customer.phoneNumber === ''
          ? { name: 'Guest Customer', phoneNumber: '-', address: '' }
          : {
              name: `${customer.firstName} ${customer.lastName}`,
              phoneNumber: customer.phoneNumber,
              address:
                customer.address && customer.address !== null
                  ? customer.address
                  : '---',
            };

      PrintOrderDetailsByOrderId({
        templateData: {
          products: Object.values(cartItems as any),
          taxes,
          defaultPrints,
          payment: {
            total: totalAmount,
            subTotal,
            tax,
            discount,
            paidAmount: successAmount,
            tip,
            deliveryCharges: customDeliveryCharges,
            changedAmount:
              paymentMethod?.type === PAYMENT_METHOD_TYPE.CASH
                ? successAmount - chargeableAmountForPayment
                : 0,
            totalWithTip,
          },
          paymentMethod: paymentMethod?.name,
          order: order as any,
          address: store?.address,
          employee,
          taxInvoiceNumber,
          logoUrl,
          receipt: 'cashier_name' in receipt ? receipt : null,
          customer: customerPayload,
          fromDb: false,
          vatNumber,
          isDuplicate: false,
        },
        isMasterDevice: terminal?.isMaster,
        kitchenPrint,
        printThisOrder,
        printerDataGenerator,
        printRecount: updateReprintCount,
        sendEmail,
        priceExclusiveTax: store?.config?.priceExclusiveTax ?? false,
        isEmail: false,
      });

      // Reset state and go home
      dispatch(setIsParkOrderAsComplete(false));
      dispatch(setPaidAdvanceParkedModify(null));
      dispatch(setCustomerLabel(''));
      dispatch(resetCart());
      dispatch(
        setCustomer({
          firstName: '',
          lastName: '',
          phoneNumber: '',
          address: '',
          email: '',
          recordId: '',
          customerId: null,
        }),
      );
      navigate(APP_ROUTES.menuFullPath);
    };

    if (paidAdvanceParkedModify) {
      if (!paymentMethod) {
        showAlert('Select a payment method.');
        return;
      }

      setDisable(true);
      createOrder({
        postNewOrder: async (payload: {
          order: any;
          orderPayment: any;
          orderProducts: any;
          orderCustomer: any;
          parkItems?: any;
        }) => {
          const data = await advancePaidModifyCheckout({
            originalOrderId: paidAdvanceParkedModify.orderId,
            order: payload.order,
            orderPayment: payload.orderPayment,
            orderProducts: payload.orderProducts,
            orderCustomer: payload.orderCustomer,
          }).unwrap();
          return { data };
        },
        notes,
        deliveryNotes,
        userInfo: {
          userId: employee.id,
          userName: employee.name,
          terminalId: terminal.id,
          terminalName: terminal.name,
        },
        charges,
        cartItems,
        parkItems,
        store,
        payment,
        orderType,
        loyaltySaving: discountSavedValue,
        loyaltyDiscounts,
        pickupTime,
        customerLabel,
        tenantId,
        customerPhone:
          paymentMethod?.type === PAYMENT_METHOD_TYPE.CASH
            ? ''
            : guestPhoneNumber,
        customer,
        status: ORDER_TPYE_INTERNAL.confirmOrder,
        source: ORDER_SOURCE.POS,
        isPaid: ORDER_PAID.true,
        preprationStatus: resolvePreprationStatusForPayment(),
        salesOrderId: '',
        reason: '',
        isRefunded: false,
        isParkOrder: resolveIsParkOrderForPayment(),
        isOrderRefunded: false,
        code: parkedId === 0 ? orderId?.toString() : parkedId.toString(),
      })
        .then(async (thisOrder) => runOrderSuccess(thisOrder as any, amount))
        .catch((err: any) => {
          setDisable(false);
          showAlert(err?.message || 'Failed to place order. Please try again.');
        });
      return;
    }

    setDisable(true);
    createOrder({
      postNewOrder,
      notes,
      deliveryNotes,
      userInfo: {
        userId: employee.id,
        userName: employee.name,
        terminalId: terminal.id,
        terminalName: terminal.name,
      },
      charges,
      cartItems,
      parkItems,
      store,
      payment,
      orderType,
      loyaltySaving: discountSavedValue,
      loyaltyDiscounts,
      pickupTime,
      customerLabel,
      tenantId,
      // Type 1 for Cash
      customerPhone:
        paymentMethod?.type === PAYMENT_METHOD_TYPE.CASH
          ? ''
          : guestPhoneNumber,
      customer,
      status: ORDER_TPYE_INTERNAL.confirmOrder,
      source: ORDER_SOURCE.POS,
      isPaid: ORDER_PAID.true,
      preprationStatus: resolvePreprationStatusForPayment(),
      salesOrderId: '',
      reason: '',
      isRefunded: false,
      isParkOrder: resolveIsParkOrderForPayment(),
      isOrderRefunded: false,
      code: parkedId === 0 ? orderId?.toString() : parkedId.toString(),
    })
      .then(async (thisOrder) => runOrderSuccess(thisOrder as any, amount))
      .catch((err: any) => {
        setDisable(false);
        showAlert(err?.message || 'Failed to place order. Please try again.');
      });
  };
  const onSelectAmount = (selectedAmount: number) => {
    if (onPay) {
      onPay(selectedAmount);
    } else {
      if (!disable) {
        dispatch(setPaidAmount(Number(selectedAmount)));
        onCreateOrder(selectedAmount);
      }
    }
  };

  const handleKeyClick = (key: string) => {
    const value = `${price}${key}`
      .replace(/[^0-9.]/g, '')
      .replace(/(\..*)\./g, '$1');
    if (price.split('.')[1]?.length !== 2) {
      setPrice(value);
    }
  };

  // if (isCustomView) {
  //   return <CustomCashAmount />;
  // }

  const handleDelete = () => {
    setPrice((prevPin) => prevPin.slice(0, -1));
  };

  return (
    <div className="w-full flex flex-col justify-center items-center py-2 gap-2 xl:py-4 xl:gap-3">
      <span className="text-[32px] font-bold">
        {DecoratedPrice(displayAmountForPayment)}
      </span>
      <span className="text-gray-dark">{STRINGS.choosePayment}</span>
      <div className="border-b border-gray w-[90%] xl:w-[70%]" />
      <PaymentMethodSelection />
      <div className="border-b border-gray w-[90%] xl:w-[70%]" />
      {paymentMethod?.type === PAYMENT_METHOD_TYPE.CASH &&
        isNegativePriceDifference && (
          <div className="w-[90%] xl:w-[70%] flex justify-end">
            <Button
              onClick={() => {
                onSelectAmount(0);
              }}
              customClass="h-10 xl:h-12 w-[18%] !flex !items-center !justify-center text-center"
              label="Confirm"
            />
          </div>
        )}
      {paymentMethod?.type === PAYMENT_METHOD_TYPE.CASH &&
        !isNegativePriceDifference && (
          <div className="w-[90%] xl:w-[70%] flex justify-between">
            <div className="h-10 xl:h-12 flex justify-between items-center border border border-gray-300 px-2 xl:px-3 mr-2 xl:mr-3 rounded font-semibold text-center placeholder-gray-dark w-[90%]">
              <input
                type="text"
                className="w-[65%] focus:outline-none focus-visible:outline-none"
                placeholder="0.00"
                value={price}
                onChange={handleChange}
              />
              {price ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.5"
                  stroke="currentColor"
                  className="w-6 h-6 cursor-pointer"
                  onClick={() => handleDelete()}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9.75 14.25 12m0 0 2.25 2.25M14.25 12l2.25-2.25M14.25 12 12 14.25m-2.58 4.92-6.374-6.375a1.125 1.125 0 0 1 0-1.59L9.42 4.83c.21-.211.497-.33.795-.33H19.5a2.25 2.25 0 0 1 2.25 2.25v10.5a2.25 2.25 0 0 1-2.25 2.25h-9.284c-.298 0-.585-.119-.795-.33Z"
                  />
                </svg>
              ) : (
                <div className="w-[10%]" />
              )}
            </div>
            <Button
              onClick={() => {
                onSelectAmount(parseFloat(price));
              }}
              customClass="h-10 xl:h-12 w-[18%] !flex !items-center !justify-center text-center"
              label="Confirm"
              disabled={
                (price === '' ? 0 : parseFloat(price)) <
                parseFloat(chargeableAmountForPayment.toFixed(2))
              }
            />
            <Button
              label="Add Tip"
              customClass="h-10 xl:h-12 w-[18%] ml-2 xl:ml-3 !flex !items-center !justify-center text-center"
              onClick={() => {
                setTipsModal(true);
              }}
            />
          </div>
        )}
      {paymentMethod?.type !== PAYMENT_METHOD_TYPE.CASH && (
        <div className="w-[90%] xl:w-[70%] flex justify-between items-center">
          <span className="text-2xl font-bold">{paymentMethod?.name}</span>
          {isNegativePriceDifference ? (
            <Button
              label="Confirm"
              customClass="h-10 xl:h-12 px-4 xl:px-6 !flex !items-center !justify-center text-center"
              onClick={() => onSelectAmount(0)}
            />
          ) : (
            <div className="flex gap-2">
              <ItemContainer
                value={DecoratedPrice(chargeableAmountForPayment, false)}
                onSelect={() => onSelectAmount(chargeableAmountForPayment)}
              />
              <Button
                label="Add Tip"
                customClass="h-10 xl:h-12 ml-2 xl:ml-3 px-4 xl:px-6 !flex !items-center !justify-center text-center"
                onClick={() => {
                  setTipsModal(true);
                }}
              />
            </div>
          )}
        </div>
      )}
      {paymentMethod?.type === PAYMENT_METHOD_TYPE.CASH &&
        !isNegativePriceDifference && (
          <div className="w-[90%] xl:w-[70%] flex gap-2 xl:gap-4">
            <div className="w-[20%] flex flex-col gap-1.5 xl:gap-2">
              {paymentMethod?.type === PAYMENT_METHOD_TYPE.CASH &&
                getNextThreeNumbers(chargeableAmountForPayment).map(
                  (current) => (
                    <ItemContainer
                      value={DecoratedPrice(current, false)}
                      onSelect={() => {
                        if (paymentMethod?.type !== 1) {
                          onSelectAmount(current);
                        } else setPrice(current.toFixed(2));
                      }}
                    />
                  ),
                )}
            </div>
            <div className="w-[80%] grid grid-cols-3 gap-1.5 xl:gap-2 mx-auto">
              {[7, 8, 9, 4, 5, 6, 1, 2, 3, 0, '.'].map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`bg-gray hover:bg-gray-dark py-2 px-2 xl:p-4 rounded transition duration-300 text-2xl ${key === 0 ? 'col-span-2' : ''}`}
                  onClick={() => {
                    handleKeyClick(String(key));
                  }}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>
        )}
      {tipsModal && (
        <TipsModal
          onCloseModal={() => {
            setTipsModal(false);
          }}
        />
      )}
    </div>
  );
}

export default PaymentSelection;
