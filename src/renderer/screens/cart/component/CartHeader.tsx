/* eslint-disable react/require-default-props */
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { delivery, email, takeaway } from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import { showAlert } from 'renderer/utils/alert';
import PhoneNumberModal from './PhoneNumberModal';
import { useState } from 'react';
import { ORDER_TYPE } from 'utils/types';
import CustomerAddressesModal from './CustomerAddressesModal';
import { createPortal } from 'react-dom';
import { setCustomDeliveryCharges, setOrderType } from '../cart.slice';

function CartHeader() {
  const orderType = useAppSelector((state) => state.cart.orderType);
  const cartItems = useAppSelector((state) => state.cart.cartItems);
  const { itemGroup, category } = useAppSelector(
    (state) => state.menu.currentSelection,
  );
  const igId = itemGroup?.id;
  const catId = category?.id;
  const isSelectedDeal = igId === 0 && catId != null && catId !== 0;

  const { customer } = useAppSelector((state) => state.customer);
  const dispatch = useAppDispatch();
  const { store: storeState, taxes: storeTaxes } = useAppSelector(
    (state) => state.store,
  );
  const priceExclusiveTax = storeState?.config?.priceExclusiveTax ?? false;

  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [phoneModal, setPhoneModal] = useState(false);

  const handleButtonClick = (type: number) => {
    const hasDeal = (cartItems as any[]).some((item) => item.dealId);
    if (hasDeal) {
      showAlert(
        'Please remove the current deal before changing the order type.',
      );
      return;
    }
    if (isSelectedDeal) {
      showAlert('Please return to Menu screen to change the Delivery type.');
      return;
    }
    if (orderType === 2 && type === 2) {
      if (!customer.phoneNumber) {
        setPhoneModal(true);
        return;
      }
      setAddressModalOpen(true);
    } // already on delivery
    else {
      dispatch(setOrderType(type));
      if (type === 2) {
        if (!customer.phoneNumber) {
          setPhoneModal(true);
        }
        dispatch(
          setCustomDeliveryCharges({
            charges: 3.99,
            storeTaxes: storeTaxes ?? [],
            exclusiveTax: priceExclusiveTax ?? false,
          }),
        );
      } else {
        dispatch(
          setCustomDeliveryCharges({
            charges: 0,
            storeTaxes: storeTaxes ?? [],
            exclusiveTax: priceExclusiveTax ?? false,
          }),
        );
      }
    }
  };
  return (
    <div className="border border-b-2 border-gray divide-x-2 divide-gray flex justify-between items-stretch min-h-0 shrink-0">
      {phoneModal && (
        <PhoneNumberModal
          onCloseModal={() => {
            setPhoneModal(false);
          }}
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
      <div
        className={`h-full cursor-pointer flex items-center justify-center p-2  w-full font-bold ${orderType === ORDER_TYPE.Collection ? 'border-b-4 border-primary bg-primary text-white rounded-md' : 'bg-white text-black'}`}
        onClick={() => {
          handleButtonClick(0);
        }}
      >
        <img src={takeaway} alt="takeaway" className="w-[28px] h-[28px] mx-4" />
        {STRINGS.pickup}
      </div>
      <div
        className={`h-full cursor-pointer flex items-center justify-center p-2  w-full font-bold ${orderType === ORDER_TYPE.Delivery ? 'border-b-4 border-primary bg-primary text-white' : 'bg-white text-black'}`}
        onClick={() => {
          handleButtonClick(2);
        }}
      >
        <img src={delivery} alt="delivery" className="w-[28px] h-[28px] mx-4" />
        {STRINGS.delivery}
      </div>
    </div>
  );
}

export default CartHeader;
