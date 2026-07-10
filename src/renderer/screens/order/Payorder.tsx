import Cart from 'renderer/screens/cart';
import LeftRightContainer from 'renderer/components/LeftRightContainer';
import { btnClose } from 'utils/icons';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import PaymentSelection from './components/PaymentSelection';
import { STRINGS } from 'utils/language/en';
import { useEffect, useState } from 'react';
import { resetSplitBilling, setSplitBilling } from './order.slice';
import SplitBilling from './components/splitBilling';
import SplitBillingByItems from './components/splitBilling/SplitItems';
import SplitPayment from './components/splitBilling/SplitPayment';
import SplitRight from './components/splitBilling/SplitRightSide';
import LoyaltyModal from '../loyalty/LoyaltyModal';
import useRedeemLoyaltyPoints from 'renderer/hooks/useLoyaltyRedeemPoints';
import { DecoratedPrice } from 'utils/helper';
import useEarnLoyaltyPoints from 'renderer/hooks/useEarnLoyaltyPoints';
/* eslint-disable no-undef */

function RightComponent() {
  return <Cart isStatic isPaid customerOnly />;
}

function LeftComponent() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [loyaltyModal, setLoyaltyModal] = useState(false);
  const { isParkOrderAsComplete, loyaltyPointsUsed } = useAppSelector(
    (state) => state.cart,
  );
  const { splitBill, enableLoyalty } = useAppSelector(
    (state) => state.store.internalSetting,
  );
  const { calculatePoints } = useEarnLoyaltyPoints();
  const pointsEarned = calculatePoints();

  // ✅ use loyalty discount hook
  const { discountSavedValue, savedByFreeItems } = useRedeemLoyaltyPoints();
  const onClose = () => navigate(APP_ROUTES.menuFullPath);
  return (
    <div className="bg-white h-full overflow-auto">
      <div className="flex px-8 pt-4 justify-between">
        {!isParkOrderAsComplete && (
          <div
            className="cursor-pointer hover:shadow-sm"
            onClick={onClose}
            aria-hidden
          >
            <img src={btnClose} alt="Flowbite Logo" className="w-10" />
          </div>
        )}
        {(discountSavedValue > 0 || savedByFreeItems > 0) && (
          <div className="text-blue-500">
            Saving Of {DecoratedPrice(discountSavedValue + savedByFreeItems)}{' '}
            with Loyalty
          </div>
        )}
        <div className="flex space-x-4">
          {enableLoyalty && (
            <span
              className="cursor-pointer border-2 border-gray-300 px-6 flex items-center font-bold h-[40px] my-2 rounded"
              onClick={() => {
                setLoyaltyModal(true);
              }}
            >
              {STRINGS.redeemPoints}
            </span>
          )}
          {splitBill && !loyaltyPointsUsed && !pointsEarned && (
            <span
              className="cursor-pointer border-2 border-gray-300 px-6 flex items-center font-bold h-[40px] my-2 rounded"
              onClick={() => {
                dispatch(setSplitBilling(1));
              }}
            >
              {STRINGS.splitBilling}
            </span>
          )}
        </div>
      </div>
      <PaymentSelection />
      {loyaltyModal && (
        <LoyaltyModal
          onCloseModal={() => {
            setLoyaltyModal(false);
          }}
        />
      )}
    </div>
  );
}

function PayOrderScreen() {
  const dispatch = useAppDispatch();
  const { splitBilling } = useAppSelector((state) => state.order);
  useEffect(() => {
    dispatch(resetSplitBilling());
    dispatch(setSplitBilling(0));
  }, []);

  return (
    <div className="h-full">
      {splitBilling === 2 ? (
        <SplitBillingByItems />
      ) : (
        <LeftRightContainer
          LeftContainer={
            splitBilling === 0
              ? LeftComponent
              : splitBilling === 3
                ? SplitPayment
                : SplitBilling
          }
          RightContainer={splitBilling === 0 ? RightComponent : SplitRight}
        />
      )}
    </div>
  );
}

export default PayOrderScreen;
