/* eslint-disable react/require-default-props */
import Cart from 'renderer/screens/cart';
import LeftRightContainer from 'renderer/components/LeftRightContainer';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import { DecoratedPrice, getTaxesList } from 'utils/helper';
import { STRINGS } from 'utils/language/en';
import { paymentRecored, printer, email } from 'utils/icons';
import { useRef, useState } from 'react';
import Button from 'renderer/components/Button';
import getReceiptTemplateGeneral from 'renderer/components/Printer';
import { ORDER_ENTITY } from 'utils/types';
import { resetCart, setIsParkOrderAsComplete } from '../cart/cart.slice';
import { setCustomer, setCustomerLabel } from '../customer/customer.slice';
import {
  imageUrlConverter,
  PrintOrderDetailsByOrderId,
} from '../parkOrders/unpark.helper';
import { setPaidAdvanceParkedModify } from '../menu/menu.slice';
import {
  useCustomerLabelPrinterMutation,
  useKitchPrinterMutation,
  usePrintOrderByIdMutation,
  useSendEmailReceiptMutation,
} from 'renderer/hooks/masterSlaveHooksSlices/printer/printer.api';
import {
  usePrintOrderByOrderDetailsMutation,
  useUpdateReprintCountByOrderMutation,
} from 'renderer/hooks/masterSlaveHooksSlices/order/order.api';
import useRedeemLoyaltyPoints from 'renderer/hooks/useLoyaltyRedeemPoints';
import EmailModal from './emailModal';
/* eslint-disable no-undef */

function RightComponent() {
  return <Cart isStatic isPaid customerOnly={false} />;
}

export function BtnContainer({
  label,
  onClick,
  icon,
  customIconCss,
}: {
  label: string;
  onClick: () => void;
  icon?: string;
  customIconCss?: string;
}) {
  return (
    <div
      className="flex justify-between items-center py-5 px-6 bg-gray rounded cursor-pointer hover:shadow-sm"
      onClick={onClick}
      aria-hidden
    >
      <span className="text-lg font-semibold">{label}</span>
      {icon && (
        <img src={icon} className={`h-[30px] ${customIconCss}`} alt="btn" />
      )}
    </div>
  );
}

function PaymentConfirm() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { paidAmount, changedAmount, totalWithTip } = useAppSelector(
    (state) => state.cart,
  );
  const { createdOrder: order } = useAppSelector((state) => state.order);
  const paidAdvanceParkedModify = useAppSelector(
    (state) => state.menu.paidAdvanceParkedModify,
  );
  const onNewOrder = async () => {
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
  const { discountSavedValue } = useRedeemLoyaltyPoints();

  const paidModifyDiff =
    paidAdvanceParkedModify != null
      ? totalWithTip -
        discountSavedValue -
        paidAdvanceParkedModify.baselineTotal
      : null;
  const resolvedChangedAmount =
    paidModifyDiff !== null && paidModifyDiff > 0
      ? order?.accumulatedPayment?.changedAmount || 0
      : paidModifyDiff !== null && paidModifyDiff < 0
        ? paidModifyDiff
        : changedAmount;

  return (
    <div className="w-full flex flex-col items-center justify-center  gap-[40px] h-[100%] bg-white overflow-auto">
      <div className="flex flex-col text-center gap-1">
        <span className="text-[48px] font-bold">
          {' '}
          {resolvedChangedAmount + discountSavedValue === 0
            ? 'No Change'
            : STRINGS.change +
              ' ' +
              DecoratedPrice(resolvedChangedAmount + discountSavedValue)}
        </span>
        <span className="text-[28px]">
          {' '}
          <span className="text-[18px]">Out of </span>
          {DecoratedPrice(paidAmount)}
        </span>
      </div>

      <div className="flex flex-col justify-center items-center gap-2">
        <img src={paymentRecored} alt="payment-recored" />
        <span className="text-lg font-semibold">{STRINGS.paymentRecorded}</span>
      </div>
      <div className="flex gap-6  h-[50px]">
        {/* <Button
          customClass="w-[170px]"
          label={STRINGS.addCustomer}
          onClick={() => {}}
        /> */}
        <Button
          customClass="w-[170px]"
          label={STRINGS.newOrder}
          onClick={onNewOrder}
          type="secondary"
        />
      </div>
    </div>
  );
}
function LeftComponent() {
  const ref = useRef(null);
  const [isPaymentDone, setIsPaymentDone] = useState(false);
  const {
    paymentMethod,
    totalAmount,
    subTotal,
    tax,
    discount,
    mergedItems,
    paidAmount,
    tip,
    changedAmount,
    taxInvoiceNumber,
    cartItems,
    totalWithTip,
    customDeliveryCharges,
  } = useAppSelector((state) => state.cart);
  const dispatch = useAppDispatch();
  const { createdOrder: order } = useAppSelector((state) => state.order);
  const { store, employee } = useAppSelector((state) => state.store);
  const paidAdvanceParkedModify = useAppSelector(
    (state) => state.menu.paidAdvanceParkedModify,
  );
  const { customer, customerLabel } = useAppSelector((state) => state.customer);
  const onNoReciept = async () => {
    const storeData = await window.app.getFromStorage('store-config');
    dispatch(setCustomerLabel(''));
    dispatch(setIsParkOrderAsComplete(false));
    dispatch(setPaidAdvanceParkedModify(null));
    setIsPaymentDone(true);
  };
  const { discountSavedValue, savedByFreeItems } = useRedeemLoyaltyPoints();
  const [emailState, setEmailState] = useState({
    value: customer.email || '',
    modalOpen: false,
  });
  const [sendEmail] = useSendEmailReceiptMutation();
  const [kitchenPrint] = useKitchPrinterMutation();
  const [printThisOrder] = usePrintOrderByIdMutation();
  const [printerDataGenerator] = usePrintOrderByOrderDetailsMutation();
  const [customerLabelPrinter] = useCustomerLabelPrinterMutation();
  const [printRecount] = useUpdateReprintCountByOrderMutation();
  const { defaultPrints, labelPrint } = useAppSelector(
    (state) => state.store.internalSetting,
  );
  const thisTerminal = useAppSelector((state) => state.store.terminal) as any;
  const {
    config: { priceExclusiveTax },
  } = store;

  const paidModifyDiff =
    paidAdvanceParkedModify != null
      ? totalWithTip -
        discountSavedValue -
        paidAdvanceParkedModify.baselineTotal
      : null;
  console.log(paidModifyDiff);
  const resolvedChangedAmount =
    paidModifyDiff !== null && paidModifyDiff > 0
      ? order?.accumulatedPayment?.changedAmount || 0
      : paidModifyDiff !== null && paidModifyDiff < 0
        ? paidModifyDiff
        : changedAmount;

  const handlePrint = (isEmail: boolean) => {
    return new Promise(async () => {
      const payment = {
        total: totalAmount,
        subTotal,
        tax,
        discount,
        paidAmount,
        tip: tip,
        deliveryCharges: customDeliveryCharges,
        changedAmount: resolvedChangedAmount,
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
      ] = getTaxesList({ items: cartItems }) || {};

      const storeDataJSON = await window.app.getFromStorage('store-config');
      const storeData = JSON.parse(storeDataJSON);
      const receipt = storeData.reciept;
      const vatNumber = storeData.vat_number;
      const logoUrl = await window.app.getLocalURL({ type: 'logo' });
      console.log(order);

      await PrintOrderDetailsByOrderId({
        templateData: {
          products: Object?.values(mergedItems),
          taxes,
          defaultPrints,
          payment,
          paymentMethod: paymentMethod?.name,
          order: order as ORDER_ENTITY & { id: number },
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
        isMasterDevice: thisTerminal?.isMaster,
        kitchenPrint,
        printThisOrder,
        printerDataGenerator,
        printRecount,
        sendEmail,
        priceExclusiveTax,
        isEmail,
        email: isEmail ? emailState.value : undefined,
      }).then((res: any) => {
        onNoReciept();
      });
    });
  };

  return isPaymentDone ? (
    <PaymentConfirm />
  ) : (
    <div
      className="w-full flex flex-col items-center justify-center gap-8 h-full bg-white overflow-auto px-6"
      ref={ref}
    >
      <div className="flex flex-col items-center text-center gap-4 bg-white shadow-lg rounded-2xl px-10 py-8 w-[500px]">
        <span className="text-[40px] font-bold text-gray-800">
          {resolvedChangedAmount + discountSavedValue === 0
            ? 'No Change'
            : `${STRINGS.change} ${DecoratedPrice(resolvedChangedAmount + discountSavedValue)}`}
        </span>

        <span className="text-[26px] text-gray-700">
          <span className="text-[18px] text-gray-500">Out of </span>
          {DecoratedPrice(paidAmount, false)}
        </span>

        {discountSavedValue > 0 && (
          <span className="text-[24px] text-green-600 font-semibold">
            🎉 You saved {DecoratedPrice(discountSavedValue + savedByFreeItems)}{' '}
            with Loyalty!
          </span>
        )}
      </div>

      <span className="text-lg font-semibold">{STRINGS.recievePrint}</span>
      <div className="w-[70%] grid grid-cols-2 gap-4">
        <BtnContainer
          icon={printer}
          label={STRINGS.printReceipt}
          onClick={() => handlePrint(false)}
        />
        <BtnContainer label={STRINGS.noReceipt} onClick={onNoReciept} />
        {labelPrint && (
          <BtnContainer
            label={STRINGS.printCustomerLabel}
            onClick={async () => {
              customerLabelPrinter({
                customerLabel:
                  customerLabel || customer.firstName + ' ' + customer.lastName,
              });
            }}
          />
        )}
        <BtnContainer
          label={STRINGS.sendEmailToCustomer}
          icon={email}
          onClick={async () => {
            if (emailState.value && emailState.value !== '') {
            } else setEmailState({ ...emailState, modalOpen: true });
          }}
        />
        {emailState.modalOpen && (
          <EmailModal
            onChangeValue={(val: string) => {
              setEmailState({ ...emailState, value: val });
            }}
            emailValue={emailState.value}
            onCloseModal={async (isConfirmed) => {
              if (isConfirmed) {
                handlePrint(true);
              }
              setEmailState({ ...emailState, modalOpen: false });
            }}
          />
        )}
      </div>
    </div>
  );
}

function PrintReciept() {
  return (
    <LeftRightContainer
      LeftContainer={LeftComponent}
      RightContainer={RightComponent}
    />
  );
}

export default PrintReciept;
