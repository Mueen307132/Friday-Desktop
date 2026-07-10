import moment from 'moment';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import createOrder from 'renderer/screens/order/helper.order';
import { btnClose } from 'utils/icons';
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
  setCustomer,
  setCustomerLabel,
} from 'renderer/screens/customer/customer.slice';
import {
  setNoOfReprints,
  setOrderId,
  setParkedOrderId,
} from 'renderer/screens/store/store.slice';
import { useState } from 'react';
import { resetCart, resetVoucherLevelDiscount } from '../cart.slice';
import { ORDER_SOURCE_TYPE } from '../constant';
import VoidModal from './VoidModal';
import { useKitchPrinterMutation } from 'renderer/hooks/masterSlaveHooksSlices/printer/printer.api';
import {
  usePostNewOrderMutation,
  useUpdateOrderCodeMutation,
} from 'renderer/hooks/masterSlaveHooksSlices/order/order.api';
import { ConvertDateTimeToUTC, getTaxesList } from 'utils/helper';
import getReceiptTemplateCurrentOrder from 'renderer/components/Printer/currentOrder';
import LoyaltyModal from '../../loyalty/LoyaltyModal';
import LabelModal from './CustomerLabel';
import NotesModal from './NotesModal';
import { useCartFooterLogic } from './useCartFooterLogic';

function MoreModal({ onCloseModal }: { onCloseModal: () => void }) {
  const dispatch = useAppDispatch();
  const [labelModal, setLabelModal] = useState(false);

  const totalItems = useAppSelector((state) => state.cart.totalItems);
  const [voidModalVisible, setVoidModalVisible] = useState(false);
  const [notesModal, setNotesModal] = useState(false);
  const [disable, setDisable] = useState(false);
  const [loyaltyModal, setLoyaltyModal] = useState(false);
  const { customerLoyalty } = useAppSelector((state) => state.customer);
  const {
    totalAmount,
    mergedItems: cartItems,
    cartItems: tempState,
    paymentMethod,
    tax,
    discount,
    subTotal,
    orderType,
    charges,
    notes,
    deliveryNotes,
    pickupTime,
    orderSourceType,
    tip,
    totalWithTip,
    paidAmount,
    customDeliveryCharges,
    changedAmount,
  } = useAppSelector((state) => state.cart);

  const { onPrintLastOrder } = useCartFooterLogic();

  const customer = useAppSelector((state) => state.customer.customer);

  const guestPhoneNumber = useAppSelector(
    (state) => state.customer.guestPhoneNumber,
  );

  const {
    terminal,
    employee,
    store,
    tenantId,
    orderId,
    parkedId,
    taxes: storeTaxes,
  } = useAppSelector((state) => state.store);

  const { enableLoyalty } = useAppSelector(
    (state) => state.store.internalSetting,
  );

  const {
    config: { priceExclusiveTax },
  } = store;

  const [postNewOrder] = usePostNewOrderMutation();
  const [updateOrderCode] = useUpdateOrderCodeMutation();

  const onCreateOrder = (
    type: (typeof ORDER_TPYE_INTERNAL)[keyof typeof ORDER_TPYE_INTERNAL],
  ) => {
    const payment = {
      paymentMethodId: paymentMethod?.id,
      paymentMethodName: paymentMethod?.name,
      paymentMethodType: paymentMethod?.type,
      totalAmount,
      deliveryCharges:
        orderSourceType === ORDER_SOURCE_TYPE.POS &&
        orderType === ORDER_TYPE.Delivery
          ? store.deliveryCharges
          : 0,
      subTotal,
      tax,
      discount,
      changedAmount: 0,
      paidAmount: 0,
      isRefunded: 0,
    };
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
      pickupTime,
      cartItems,
      store,
      payment,

      orderType,
      tenantId,
      // Type 1 for CASH
      customerPhone:
        paymentMethod?.type === PAYMENT_METHOD_TYPE.CASH
          ? ''
          : guestPhoneNumber,
      customer,
      status: type,
      source: ORDER_SOURCE.POS,
      isPaid: ORDER_PAID.false,
      preprationStatus:
        type === ORDER_TPYE_INTERNAL.voidOrder
          ? ORDER_PREPARATION_STATUS.CANCELLED
          : ORDER_PREPARATION_STATUS.NEW_ORDER,
      salesOrderId: '',
      reason: '',
      isRefunded: false,
      isOrderRefunded: false,
      code: parkedId === 0 ? orderId?.toString() : parkedId.toString(),
    })
      .then((thisOrder: any) => {
        const order = thisOrder?.data?.id ? thisOrder?.data : thisOrder;
        setDisable(false);
        if (parkedId === 0) dispatch(setOrderId(orderId + 1));
        else {
          dispatch(setParkedOrderId(0));
          dispatch(setNoOfReprints(0));
        }
        if (order?.id) {
          updateOrderCode({});
        }
        dispatch(resetCart());
        dispatch(
          resetVoucherLevelDiscount({
            storeTaxes,
            exclusiveTax: priceExclusiveTax,
          }),
        );
        dispatch(setCustomerLabel(''));

        dispatch(
          setCustomer({
            firstName: '',
            lastName: '',
            phoneNumber: '',
            email: '',
            address: '',
            recordId: '',
            customerId: null,
          }),
        );
        onCloseModal();
        return true;
      })
      .catch(() => {
        onCloseModal();
      });
  };

  const onVoidOrder = () => {
    onCreateOrder(ORDER_TPYE_INTERNAL.voidOrder);
  };

  const [kitchenPrint] = useKitchPrinterMutation();

  const onPrintCurrentOrder = () => {
    return new Promise(async () => {
      const payment = {
        total: totalAmount,
        subTotal,
        tax,
        discount,
        paidAmount,
        tip: tip,
        deliveryCharges: customDeliveryCharges,
        changedAmount,
        totalWithTip,
      };

      const customerPayload =
        customer.phoneNumber === ''
          ? {
              name: 'Guest Customer',
              phoneNumber: '-',
              address: '',
            }
          : {
              name: `${customer.firstName} ${customer.lastName}`,
              phoneNumber: `${customer.phoneNumber}`,
              address:
                customer.address && customer.address !== null
                  ? customer.address
                  : '---',
            };
      const taxes: [
        {
          taxValue: number;
          taxName: string;
          ruleDetailName: string;
          ruleDetailTaxPercentage: string;
        },
      ] = getTaxesList({ items: tempState }) || {};

      const storeDataJSON = await window.app.getFromStorage('store-config');
      const storeData = JSON.parse(storeDataJSON);
      const receipt = storeData.reciept;
      const logoUrl = await window.app.getLocalURL({ type: 'logo' });

      const template = getReceiptTemplateCurrentOrder({
        products: Object?.values(cartItems),
        taxes,
        payment,
        paymentMethod: paymentMethod?.name,
        order: {
          type: orderType,
          date: ConvertDateTimeToUTC(moment().format()),
          notes: notes,
        },
        address: store?.address,
        employee,
        logoUrl,
        receipt: 'cashier_name' in receipt ? receipt : null,
        customer: customerPayload,
        fromDb: false,
        isDuplicate: false,
      });
      if (template) {
        await kitchenPrint(template).then((resp: any) => {
          const response = resp?.data;
          if (response) {
            window.app.printComponent(response, () => {
              return true;
            });
          }
        });
      }
      onCloseModal();
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-fade">
      <div className="absolute bg-stone-100 p-4 rounded-lg w-[400px]">
        <div className="flex flex-col space-y-5">
          <div className="w-full text-center">
            <p className="font-medium uppercase">{STRINGS.more}</p>
          </div>
          <div className="grid grid-cols-2 gap-4  ">
            <button
              onClick={() => onPrintLastOrder()}
              className="bg-[#9c9c9f] hover:shadow-sm text-sm font-medium py-2 px-4 rounded"
              type="button"
            >
              {STRINGS.printLastOrder}
            </button>

            <button
              onClick={() => setNotesModal(true)}
              className="bg-[#9c9c9f] hover:shadow-sm text-sm font-medium py-2 px-4 rounded"
              type="button"
            >
              {STRINGS.notes}
            </button>
            {totalItems !== 0 && (
              <button
                onClick={onPrintCurrentOrder}
                className="bg-[#9c9c9f] hover:shadow-sm text-sm font-medium py-2 px-4 rounded"
                type="button"
              >
                {STRINGS.printCurrentOrder}
              </button>
            )}

            {totalItems !== 0 && (
              <button
                onClick={onVoidOrder}
                className="bg-[#f26664]  hover:shadow-sm  font-medium py-2 px-4 rounded"
                type="button"
                disabled={disable}
              >
                {STRINGS.void}
              </button>
            )}
            {totalItems !== 0 &&
              customer.firstName &&
              enableLoyalty &&
              customerLoyalty.isLoyal && (
                <button
                  onClick={() => {
                    setLoyaltyModal(true);
                  }}
                  className="bg-primary text-white  hover:shadow-sm  font-medium py-2 px-4 rounded"
                  type="button"
                  disabled={disable}
                >
                  {STRINGS.redeemPoints}
                </button>
              )}
            {totalItems !== 0 && orderType === ORDER_TYPE.Collection && (
              <button
                onClick={() => {
                  setLabelModal(true);
                }}
                className="bg-primary  hover:shadow-sm  font-medium py-2 px-4 rounded text-white"
                type="button"
              >
                {STRINGS.customerLabel}
              </button>
            )}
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
      {voidModalVisible && (
        <VoidModal
          onCloseModal={() => {
            onCloseModal();
            setVoidModalVisible(false);
          }}
        />
      )}
      {loyaltyModal && (
        <LoyaltyModal
          onCloseModal={() => {
            onCloseModal();
            setLoyaltyModal(false);
          }}
        />
      )}

      {notesModal && (
        <NotesModal
          onCloseModal={() => {
            setNotesModal(false);
            onCloseModal();
          }}
        />
      )}
      {labelModal &&
        totalItems !== 0 &&
        orderType === ORDER_TYPE.Collection && (
          <LabelModal
            onCloseModal={() => {
              setLabelModal(false);
              onCloseModal();
            }}
            sendOrder={onCreateOrder}
            fromMore={true}
          />
        )}
    </div>
  );
}

export default MoreModal;
