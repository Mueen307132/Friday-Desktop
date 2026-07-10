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
import { resetCart, resetVoucherLevelDiscount } from '../cart.slice';
import { ORDER_SOURCE_TYPE } from '../constant';
import {
  usePostNewOrderMutation,
  useUpdateOrderCodeMutation,
} from 'renderer/hooks/masterSlaveHooksSlices/order/order.api';

function VoidModal({ onCloseModal }: { onCloseModal: () => void }) {
  const dispatch = useAppDispatch();
  const {
    totalAmount,
    mergedItems: cartItems,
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
  } = useAppSelector((state) => state.cart);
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
  const {
    config: { priceExclusiveTax },
  } = store;
  const [postNewOrder] = usePostNewOrderMutation();
  const [updateOrderCode] = useUpdateOrderCodeMutation();

  const onVoidOrder = () => {
    const payment = {
      paymentMethodId: paymentMethod?.id,
      paymentMethodName: paymentMethod?.name,
      paymentMethodType: paymentMethod?.type,
      totalAmount,
      deliveryCharges:
        orderType === ORDER_TYPE.Delivery &&
        orderSourceType === ORDER_SOURCE_TYPE.POS
          ? store.deliveryCharges
          : 0,
      subTotal,
      tax,
      discount,
      changedAmount: 0,
      paidAmount: 0,
      isRefunded: 0,
    };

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
      status: ORDER_TPYE_INTERNAL.voidOrder,
      source: ORDER_SOURCE.POS,
      isPaid: ORDER_PAID.false,
      preprationStatus: ORDER_PREPARATION_STATUS.CANCELLED,
      code: parkedId === 0 ? orderId?.toString() : parkedId.toString(),
      salesOrderId: '',
      reason: '',
      isRefunded: false,
      isOrderRefunded: false,
    })
      .then(async (thisOrder: any) => {
        const order = thisOrder?.data?.id ? thisOrder?.data : thisOrder;

        if (parkedId === 0) dispatch(setOrderId(orderId + 1));
        else {
          dispatch(setParkedOrderId(0));
          dispatch(setNoOfReprints(0));
        }
        if (order?.id) {
          await updateOrderCode({});
        }
        dispatch(resetCart());
        dispatch(setCustomerLabel(''));
        dispatch(
          resetVoucherLevelDiscount({
            storeTaxes,
            exclusiveTax: priceExclusiveTax,
          }),
        );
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-fade">
      <div className="absolute bg-stone-100 p-4 rounded-lg w-[320px]">
        <div className="flex flex-col space-y-5">
          <div className="w-full text-center">
            <p className="font-medium uppercase">{STRINGS.void}</p>
          </div>
          <div className="py-2 flex justify-center text-center">
            <p className="font-medium w-[250px]">{STRINGS.voidOrder}</p>
          </div>

          <div className="flex gap-4 justify-between">
            <button
              onClick={onCloseModal}
              className="bg-red w-[50%] hover:shadow-sm text-white font-medium py-2 px-4 rounded"
              type="button"
            >
              {STRINGS.no}
            </button>
            <button
              onClick={onVoidOrder}
              className="bg-primary w-[50%] hover:shadow-sm text-white font-medium py-2 px-4 rounded"
              type="button"
            >
              {STRINGS.yes}
            </button>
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
    </div>
  );
}

export default VoidModal;
