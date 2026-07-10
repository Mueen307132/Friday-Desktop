import moment from 'moment';
import getReceiptTemplateSplitBill from 'renderer/components/Printer/splitPrint';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import {
  imageUrlConverter,
  onPrintKicthenOrder,
} from 'renderer/screens/parkOrders/unpark.helper';
import { BtnContainer } from 'renderer/screens/printReciept';
import { DecoratedPrice, getTaxesList } from 'utils/helper';
import { email, printer } from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import {
  ORDER_PAID,
  ORDER_PREPARATION_STATUS,
  ORDER_SOURCE,
  PAYMENT_METHOD_TYPE,
} from 'utils/types';
import createOrder from '../../helper.order';
import {
  setNoOfReprints,
  setOrderId,
  setParkedOrderId,
} from 'renderer/screens/store/store.slice';
import socket from 'renderer/lib/socket';
import { ON_NEW_ORDER } from 'utils/SocketEvents';
import {
  resetVoucherLevelDiscount,
  setChangedForSplit,
  setIsParkOrderAsComplete,
  setPaidAmount,
  setTaxInvoiceNumber,
  setTipVal,
} from 'renderer/screens/cart/cart.slice';
import {
  setCustomer,
  setCustomerLabel,
} from 'renderer/screens/customer/customer.slice';
import { useNavigate } from 'react-router-dom';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import { getTaxInvoice } from 'utils/helper/taxing.helper';
import Button from 'renderer/components/Button';
import {
  useLazyOrderByIdQuery,
  usePostNewOrderMutation,
  useUpdateOrderCodeMutation,
  useUpdateReprintCountByOrderMutation,
} from 'renderer/hooks/masterSlaveHooksSlices/order/order.api';
import { useKitchPrinterMutation } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import {
  usePrintersListQuery,
  usePrintOrderByIdMutation,
} from 'renderer/hooks/masterSlaveHooksSlices/printer/printer.api';
import { setCreatedOrder } from '../../order.slice';
import { useState } from 'react';

function SplitReceipt({ bill, setPrintModal }: any) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [updateOrderCode] = useUpdateOrderCodeMutation();
  const [updateReprintCount] = useUpdateReprintCountByOrderMutation();
  const [disable, setDisable] = useState(false);
  const { customerLabel } = useAppSelector((state) => state.customer);

  const { splitBillingDetails, createdOrder: order } = useAppSelector(
    (state) => state.order,
  );

  const { store, employee } = useAppSelector((state) => state.store);
  const { customer } = useAppSelector((state) => state.customer);
  const {
    totalAmount,
    mergedItems,
    paymentMethod,
    tax,
    discount,
    totalWithTip,
    subTotal,
    charges,
    notes,
    deliveryNotes,
    orderType,
    pickupTime,
    parkItems,
    cartItems,
  } = useAppSelector((state) => state.cart);
  const [kitchenPrint] = useKitchPrinterMutation();
  const [printThisOrder] = usePrintOrderByIdMutation();
  const [postNewOrder] = usePostNewOrderMutation();
  const [fetchOrderById] = useLazyOrderByIdQuery();
  const { data: kitchenPrintersList } = usePrintersListQuery(
    {},
    { refetchOnMountOrArgChange: true },
  );

  const thisTerminal = useAppSelector((state) => state.store.terminal) as any;
  const { useKitchenPrinter, kitchenPrinterPark } = useAppSelector(
    (state) => state.store.internalSetting,
  );
  const {
    config: { priceExclusiveTax },
  } = store;

  const guestPhoneNumber = useAppSelector(
    (state) => state.customer.guestPhoneNumber,
  );

  const {
    terminal,
    tenantId,
    orderId,
    parkedId,
    taxes: storeTaxes,
  } = useAppSelector((state) => state.store);

  const onNoReciept = () => {
    const bill = getBillState();
    if (!bill && !disable) {
      createNewOrder();
    } else {
      setPrintModal(false);
    }
  };

  const getBillState = () => {
    const bill = splitBillingDetails.bills?.find((item: any) => {
      return item.status === 0;
    });
    return bill;
  };

  const handlePrint = () => {
    return new Promise(async () => {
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
      ] = getTaxesList({ items: cartItems }) || {};
      const payment = {
        total: totalAmount,
        subTotal,
        tax,
        discount,
      };
      const template = getReceiptTemplateSplitBill({
        products:
          splitBillingDetails.type === 2 || splitBillingDetails.type === 4
            ? bill.cartItems
            : Object.values(mergedItems),
        taxes,
        payment: bill?.payment,
        billId: `Bill ${bill.uniqueId}`,
        paymentMethod: bill?.payment?.paymentMethod?.name,
        order: { ...order, type: orderType, date: moment(new Date()) },
        address: store?.address,
        storeName: store.name,
        totalPayment: payment,
        employee,
        orderType,
        logoUrl,
        vatNumber,
        splitType: splitBillingDetails.type,
        receipt: 'cashier_name' in receipt ? receipt : null,
        customer: customerPayload,
        fromDb: false,
        isDuplicate: false,
        priceExclusiveTax,
      });

      await kitchenPrint(template).then((resp: any) => {
        const response = resp?.data;
        if (response) {
          window.app.printComponent(response, () => {
            onNoReciept();
          });
        }
      });
    });
  };

  const paidAmount = splitBillingDetails?.bills?.reduce(
    (count: number, item: any) => {
      return count + item.payment.chargedAmount;
    },
    0,
  );

  const change = splitBillingDetails?.bills?.reduce(
    (count: { change: number; tip: number }, item: any) => {
      return {
        change: count.change + item.payment.changedAmount,
        tip: count.tip + (item.payment.tip || 0),
      };
    },
    { change: 0, tip: 0 },
  );
  const createNewOrder = async () => {
    const payment = splitBillingDetails?.bills.map((bill: any) => ({
      paymentMethodId: bill?.payment?.paymentMethod?.id || null,
      paymentMethodName: bill?.payment?.paymentMethod?.name || '',
      paymentMethodType: bill?.payment?.paymentMethod?.type || '',
      totalAmount: parseFloat((bill.payment?.total || 0).toFixed(2)),
      deliveryCharges: 0,
      subTotal: bill.payment?.subTotal || 0,
      tax: parseFloat((bill.payment?.tax || 0).toFixed(2)),
      discount: parseFloat((bill.payment?.discount || 0).toFixed(2)),
      tip: bill.payment?.tip || 0,
      changedAmount: parseFloat((bill.payment?.changedAmount || 0).toFixed(2)),
      paidAmount: parseFloat((bill.payment?.chargedAmount || 0).toFixed(2)),
      isRefunded: 0,
    }));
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
      cartItems: mergedItems,
      store,
      payment,
      orderType,
      customerLabel,
      tenantId,
      // Type 1 for CASH
      customerPhone:
        paymentMethod?.type === PAYMENT_METHOD_TYPE.CASH
          ? ''
          : guestPhoneNumber,
      customer,
      status: 4,
      source: ORDER_SOURCE.POS,
      isPaid: ORDER_PAID.true,
      preprationStatus: ORDER_PREPARATION_STATUS.IN_KITCHEN,
      salesOrderId: '',
      reason: '',
      isRefunded: false,
      isOrderRefunded: false,
      code: parkedId === 0 ? orderId?.toString() : parkedId.toString(),
    })
      .then(async (thisOrder: any) => {
        const order = thisOrder?.data ?? {};
        if (parkedId === 0) {
          dispatch(setOrderId(orderId + 1));
        } else {
          dispatch(setParkedOrderId(0));
          dispatch(setNoOfReprints(0));
        }

        setDisable(false);
        dispatch(setIsParkOrderAsComplete(false));
        if (kitchenPrinterPark && useKitchenPrinter) {
          onPrintKicthenOrder({
            orderId: order?.id,
            parkItems,
            employee: {
              id: employee.id,
              name: employee.name,
            },
            customer,
            kitchenPrintersList,
            order,
          });
        }
        if (order?.id) {
          await updateOrderCode(0);
        }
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
            address: '',
            email: '',
            recordId: '',
            email: '',
            customerId: null,
          }),
        );
        dispatch(setPaidAmount(Number(paidAmount)));
        dispatch(setChangedForSplit(Number(change.change)));
        dispatch(
          setTipVal({
            tip: { val: change.tip, type: 'val' },
            storeTaxes,
            exclusiveTax: priceExclusiveTax,
          }),
        );

        dispatch(setCreatedOrder(order));

        if (order?.id) {
          await updateReprintCount({ orderId: order?.id });
        }
        navigate(APP_ROUTES.printRecieptFull);

        if (order?.id) {
          const taxInvoiceNumber = await getTaxInvoice({
            orderId: order?.id,
            fetchOrderById,
          });
          dispatch(setTaxInvoiceNumber(taxInvoiceNumber));
        }

        return true;
      })
      .catch(() => {
        return false;
      });
  };
  const billState = getBillState();
  return (
    <div className="w-full flex flex-col items-center justify-center gap-6 h-[92%] bg-white overflow-auto">
      <div className="flex flex-col text-center gap-1">
        <span className="text-[48px] font-bold">
          {bill?.payment?.changedAmount === 0
            ? 'No Change'
            : STRINGS.change +
              ' ' +
              DecoratedPrice(bill?.payment?.changedAmount.toString())}
        </span>
        <span className="text-[28px]">
          <span className="text-[18px]">Out of </span>
          {DecoratedPrice(bill?.payment?.totalWithTip, false)}
        </span>
      </div>

      <span className="text-lg font-semibold">{STRINGS.recievePrint}</span>
      <div className="w-[70%] grid grid-cols-2 gap-4">
        <BtnContainer
          icon={printer}
          label={STRINGS.printSplitReceipt}
          onClick={() => handlePrint()}
        />
        <Button
          label={billState ? STRINGS.nextpayment : STRINGS.goToReceipt}
          customClass="bg-primary font-bold text-sm"
          onClick={onNoReciept}
        />
      </div>
    </div>
  );
}

export default SplitReceipt;
