import { useState } from 'react';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { DecoratedPrice } from 'utils/helper';
import { STRINGS } from 'utils/language/en';
import { ORDER_TYPE } from 'utils/types';
import { btnClose } from 'utils/icons';
import TaxModal from './TaxModal';
import { ORDER_SOURCE_TYPE } from '../constant';
import { setNotes } from '../cart.slice';
// eslint-disable-next-line import/no-cycle
import DiscountDetailsModal from './DiscountDetailsModal';
import arrowDown from '../../../../../assets/icons/down-arrow-icon.png';
import useEarnLoyaltyPoints from 'renderer/hooks/useEarnLoyaltyPoints';
import useRedeemLoyaltyPoints from 'renderer/hooks/useLoyaltyRedeemPoints';

function AmountItem({
  label,
  amount,
  onClick = () => {
    return true;
  },
}: {
  label: string;
  amount: number;
  onClick?: () => void;
}) {
  return (
    <div
      className="flex justify-between"
      onClick={onClick}
      onKeyDown={onClick}
      role="button"
      tabIndex={0}
    >
      <span className="text-sm font-medium">{label}</span>
      <span className="text-sm font-medium">{DecoratedPrice(amount)}</span>
    </div>
  );
}

function Notes() {
  const dispatch = useAppDispatch();
  const notes = useAppSelector((state) => state.cart.notes);
  const onRemoveNotes = () => {
    dispatch(setNotes(''));
  };

  if (notes === '') return <div />;

  return (
    <div className="flex justify-between items-center bg-white">
      <div className="w-[95%]">
        <span className="text-gray-600 text-xs line-clamp-2">
          {STRINGS.notes}: {notes}
        </span>
      </div>
      <div
        className="cursor-pointer hover:shadow-sm w-[25px]"
        onClick={onRemoveNotes}
        aria-hidden
      >
        <img src={btnClose} alt="close-btn" />
      </div>
    </div>
  );
}
function AmountContainer({
  modal = true,
  custom,
  useCDSLocale = false,
  overrideTotals,
}: {
  modal: boolean;
  custom?: { tip: number };
  useCDSLocale?: boolean;
  overrideTotals?: {
    subTotal?: number;
    discount?: number;
    deliveryCharges?: number;
    tip?: number;
    tax?: number;
    total?: number;
  };
}) {
  const { totalItems, customDeliveryCharges, loyaltyPointsUsed } =
    useAppSelector((state) => state.cart);

  const [taxModalVisible, setTaxModalVisible] = useState(false);
  const [discountModalVisible, setDiscountModalVisible] = useState(false);
  const [showAmount, setShowAmount] = useState(false);

  const onCloseModal = () => {
    setTaxModalVisible(false);
    setDiscountModalVisible(false);
  };
  const onTaxModalVisible = () => {
    if (totalItems !== 0 && modal) {
      setTaxModalVisible(true);
    }
  };
  const onDiscountModalVisible = () => {
    if (totalItems !== 0 && modal) {
      setDiscountModalVisible(true);
    }
  };
  const {
    store: { deliveryCharges },
  } = useAppSelector((state) => state.store);
  const orderType = useAppSelector((state) => state.cart.orderType);
  const orderSourceType = useAppSelector((state) => state.cart.orderSourceType);
  const orderNotes = useAppSelector((state) => state.cart.notes);

  const taxStore = useAppSelector((state) => state.cart.tax);
  const totalWithTipStore = useAppSelector((state) => state.cart.totalWithTip);
  const discountStore = useAppSelector((state) => state.cart.discount);
  const subTotalStore = useAppSelector((state) => state.cart.subTotal);
  const { tip: tipStore } = useAppSelector((state) => state.cart);
  const { calculatePoints } = useEarnLoyaltyPoints();
  const earnedPoints = calculatePoints();
  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);
  const { loyaltyTerm } = useAppSelector((state) => state.customer);
  const { discountSavedValue } = useRedeemLoyaltyPoints();

  const paidAdvanceParkedModify = useAppSelector(
    (state) => state.menu.paidAdvanceParkedModify,
  );

  const tax = overrideTotals?.tax ?? taxStore;
  const discount = overrideTotals?.discount ?? discountStore;
  const subTotal = overrideTotals?.subTotal ?? subTotalStore;
  const tip = overrideTotals?.tip ?? tipStore;

  const finalTotalAmount =
    overrideTotals?.total != null
      ? Number(overrideTotals.total) -
        (discountSavedValue > 0 ? discountSavedValue : 0)
      : totalWithTipStore - (discountSavedValue > 0 ? discountSavedValue : 0);
  const paidModifyDiff =
    paidAdvanceParkedModify != null
      ? finalTotalAmount - paidAdvanceParkedModify.baselineTotal
      : null;

  return (
    <>
      {!showAmount && (
        <div className="relative z-1 flex w-full flex-col gap-2 border-t bg-white px-3 pb-2 pt-3">
          {earnedPoints > 0 && (
            <div className="text-green-500">
              {earnedPoints} {loyaltyTerm} will be Added to Your Account
            </div>
          )}
          {loyaltyPointsUsed > 0 && (
            <div className="text-red">
              {loyaltyPointsUsed} {loyaltyTerm} will be used
            </div>
          )}

          <div
            className="flex justify-between cursor-pointer"
            onClick={() => {
              setShowAmount(!showAmount);
            }}
          >
            <div className=" flex items-center ">
              <img
                src={arrowDown}
                className={`w-4 ${showAmount ? '' : 'rotate-[180deg]'}`}
                alt="img"
              />
              <span className="text-sm font-medium pl-1">{STRINGS.total}</span>
            </div>
            <span className="min-w-0 flex items-center justify-end gap-2 text-sm font-medium">
              {orderNotes?.trim() ? (
                <span
                  className="max-w-[220px] truncate text-xs font-semibold text-green-600"
                  title={orderNotes}
                >
                  {orderNotes}
                </span>
              ) : null}
              <span className="shrink-0 text-sm font-medium pr-2">
                {custom
                  ? DecoratedPrice(finalTotalAmount + custom.tip)
                  : DecoratedPrice(finalTotalAmount)}
              </span>
            </span>
          </div>
          {paidModifyDiff != null && paidModifyDiff !== 0 && (
            <div
              className={`flex justify-between text-base font-semibold ${
                paidModifyDiff < 0 ? 'text-red-600' : 'text-green-600'
              }`}
            >
              <span>{STRINGS.changeFromOriginalPaidOrder}</span>
              <span className="tabular-nums">
                {paidModifyDiff > 0 ? '+' : ''}
                {DecoratedPrice(paidModifyDiff)}
              </span>
            </div>
          )}
        </div>
      )}
      {showAmount && (
        <div className="relative z-1 flex w-full flex-col gap-2 bg-white px-3 pb-2 pt-3">
          {earnedPoints > 0 && (
            <div className="text-green-500">
              {useCDSLocale &&
                `${earnedPoints} Loyalty Points will be Added to Your Account`}
            </div>
          )}
          {loyaltyPointsUsed > 0 && (
            <div className="text-red">
              {useCDSLocale &&
                `${loyaltyPointsUsed} Loyalty Points will be used`}
            </div>
          )}

          <Notes />
          <div className="border-b border-gray" />
          <AmountItem label={STRINGS.subTotal} amount={subTotal} />
          <div className="border-b border-gray" />
          <AmountItem
            label={STRINGS.discount}
            amount={discount}
            onClick={onDiscountModalVisible}
          />
          <div className="border-b border-gray" />

          {discountSavedValue > 0 && (
            <AmountItem
              label={STRINGS.loyaltyDiscount}
              amount={discountSavedValue}
            />
          )}
          {custom?.tip || tip ? (
            <>
              <div className="border-b border-gray" />
              <AmountItem
                label={STRINGS.tip}
                amount={custom?.tip ? custom?.tip || 0 : tip}
                onClick={onDiscountModalVisible}
              />
            </>
          ) : null}

          <div className="border-b border-gray" />
          <AmountItem
            label={priceExclusiveTax ? STRINGS.Tax : STRINGS.inclusiveTax}
            amount={tax}
            onClick={onTaxModalVisible}
          />
          {orderType === ORDER_TYPE.Delivery && (
            <>
              <div className="border-b border-gray" />
              <AmountItem
                label={STRINGS.deliveryCharges}
                amount={customDeliveryCharges || 0}
                onClick={onTaxModalVisible}
              />
            </>
          )}
          {taxModalVisible && (
            <TaxModal onCloseModal={onCloseModal} totalTax={tax} />
          )}
          {discountModalVisible && (
            <DiscountDetailsModal
              onCloseModal={onCloseModal}
              totalDiscount={discount}
            />
          )}
          <div className="border-b border-gray-drark" />
          <div
            className="flex justify-between cursor-pointer"
            onClick={() => {
              setShowAmount(!showAmount);
            }}
          >
            <div className=" flex items-center ">
              <img
                src={arrowDown}
                className={`w-4 ${showAmount ? '' : 'rotate-[180deg]'}`}
                alt="img"
              />
              <span className="text-sm font-medium pl-1">{STRINGS.total}</span>
            </div>
            <span className="min-w-0 flex items-center justify-end gap-2 text-sm font-medium">
              {orderNotes?.trim() ? (
                <span
                  className="max-w-[220px] truncate text-xs font-semibold text-green-600"
                  title={orderNotes}
                >
                  {orderNotes}
                </span>
              ) : null}
              <span className="shrink-0 text-sm font-medium pr-2">
                {custom
                  ? DecoratedPrice(finalTotalAmount + custom.tip)
                  : DecoratedPrice(finalTotalAmount)}
              </span>
            </span>
          </div>
          {paidModifyDiff != null && paidModifyDiff !== 0 && (
            <>
              <div className="border-b border-gray" />
              <div
                className={`flex justify-between text-base font-semibold ${
                  paidModifyDiff < 0 ? 'text-red-600' : 'text-green-600'
                }`}
              >
                <span>{STRINGS.changeFromOriginalPaidOrder}</span>
                <span className="tabular-nums">
                  {paidModifyDiff > 0 ? '+' : ''}
                  {DecoratedPrice(paidModifyDiff)}
                </span>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}

export default AmountContainer;

AmountItem.defaultProps = { onClick: () => {} };
