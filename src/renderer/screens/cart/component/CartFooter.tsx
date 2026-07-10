import { createPortal } from 'react-dom';
import Button from 'renderer/components/Button';
import { useCallback, useState } from 'react';
import { STRINGS } from 'utils/language/en';
import { useAppDispatch } from 'renderer/hooks/useRedux';
import { setAdvancedOrderFlow } from 'renderer/screens/menu/menu.slice';
import AdvanceOrderScheduleModal from 'renderer/screens/menu/categoryAndProduct/views/AdvanceOrderScheduleModal';
import AddCustomer from 'renderer/screens/customer/AddCustomer';
import PhoneNumberModal from './PhoneNumberModal';
import CustomerAddressesModal from './CustomerAddressesModal';
import TerminalSelectionModal from './TerminalSelectionModal';
import LabelModal from './CustomerLabel';
import AmountContainer from './AmountContainer';
import MoreModal from './MoreModal';
import { useCartFooterLogic } from './useCartFooterLogic';
import DiscountModal from './DiscountModal';

function CartFooter({ isStatic, custom }: any) {
  const dispatch = useAppDispatch();

  const {
    totalItems,
    isAdvancedOrder,
    paymentMethods,
    gwTerminals,
    disable,
    labelModal,
    setLabelModal,
    addressModalOpen,
    setAddressModalOpen,
    moreModalVisible,
    setMoreModalVisible,
    advancePhoneModalOpen,
    setAdvancePhoneModalOpen,
    advanceAddCustomerOpen,
    setAdvanceAddCustomerOpen,
    advanceScheduleOpen,
    setAdvanceScheduleOpen,
    showTerminalModal,
    setShowTerminalModal,
    gatewayPendingPaymentType,
    setGatewayPendingPaymentType,
    onPay,
    onParkOrder,
    onPayOrPlace,
    onCreateOrder,
    onAdvanceOrderClick,
    customer,
  } = useCartFooterLogic();

  const [discountModalVisible, setDiscountModalVisible] = useState(false);

  const onCloseModal = useCallback(
    () => setDiscountModalVisible((prev) => !prev),
    [],
  );

  const canPayWith = (type: number) =>
    totalItems > 0 && !disable && paymentMethods.some((m) => m.type === type);

  if (isStatic) {
    return <AmountContainer modal={true} custom={custom} />;
  }

  return (
    <div>
      <AmountContainer modal={true} custom={custom} />

      <div className="grid grid-cols-3 gap-1 px-3 pb-3 pt-0">
        {/* ── Left: More / Print Last ── */}
        <div className="flex flex-col justify-between h-full gap-1">
          <Button
            label={`${STRINGS.more} +`}
            onClick={() => setMoreModalVisible(true)}
            customClass="h-[50%]"
          />
          <Button
            label={STRINGS.discount}
            onClick={() => setDiscountModalVisible(true)}
            customClass="h-[50%]"
            disabled={totalItems === 0}
          />
        </div>

        {/* ── Middle: Save / Advance Order ── */}
        <div className="flex flex-col justify-between h-full gap-1">
          <Button
            label={STRINGS.save}
            onClick={onParkOrder}
            customClass="h-[50%]"
            disabled={totalItems === 0 || disable}
          />
          <Button
            label={isAdvancedOrder ? 'Advance Order ✓' : 'Advance Order'}
            onClick={onAdvanceOrderClick}
            customClass="h-[50%] !bg-[#FFD166] !text-[#1f2937] font-semibold"
            type="secondary"
            disabled={disable}
          />
        </div>

        {/* ── Right: Cash / Card ── */}
        <div className="flex flex-col justify-between h-full gap-1">
          <Button
            label={STRINGS.cash}
            onClick={() => onPayOrPlace(1)}
            customClass="text-xl xl:text-[28px] h-[100%]"
            disabled={!canPayWith(1)}
          />
          <Button
            label={STRINGS.card}
            onClick={() => onPayOrPlace(2)}
            customClass="text-xl xl:text-[28px] h-[100%]"
            disabled={!canPayWith(2)}
          />
        </div>
      </div>

      {/* ── Modals ── */}
      {showTerminalModal && (
        <TerminalSelectionModal
          terminals={gwTerminals}
          onClose={() => {
            setShowTerminalModal(false);
            setGatewayPendingPaymentType(null);
          }}
          onConfirm={(terminalId) => {
            setShowTerminalModal(false);
            const pending = gatewayPendingPaymentType;
            setGatewayPendingPaymentType(null);
            if (pending !== null) onPay(pending, terminalId);
          }}
        />
      )}
      {moreModalVisible && (
        <MoreModal onCloseModal={() => setMoreModalVisible(false)} />
      )}
      {advancePhoneModalOpen && (
        <PhoneNumberModal
          onCloseModal={() => setAdvancePhoneModalOpen(false)}
          onAdvanceOrderCustomerFound={() => setAdvanceScheduleOpen(true)}
          onAdvanceOrderNeedNewCustomer={() => setAdvanceAddCustomerOpen(true)}
        />
      )}
      {advanceAddCustomerOpen && (
        <AddCustomer
          embeddedAsModal
          onModalComplete={() => {
            setAdvanceAddCustomerOpen(false);
            setAdvanceScheduleOpen(true);
          }}
          onModalCancel={() => {
            setAdvanceAddCustomerOpen(false);
            dispatch(setAdvancedOrderFlow({ active: false }));
          }}
        />
      )}
      {advanceScheduleOpen && (
        <AdvanceOrderScheduleModal
          onClose={() => setAdvanceScheduleOpen(false)}
        />
      )}
      {labelModal && (
        <LabelModal
          onCloseModal={() => setLabelModal(false)}
          sendOrder={onCreateOrder}
        />
      )}
      {addressModalOpen &&
        createPortal(
          <CustomerAddressesModal
            initialAddress={customer?.address ?? ''}
            onClose={() => setAddressModalOpen(false)}
          />,
          document.body,
        )}

      {discountModalVisible && (
        <DiscountModal
          closeMoreModal={onCloseModal}
          onCloseModal={() => {
            setDiscountModalVisible(false);
          }}
        />
      )}
    </div>
  );
}

export default CartFooter;
