import { useEffect, useState } from 'react';
import Button from 'renderer/components/Button';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { STRINGS } from 'utils/language/en';
import {
  resetVoucherLevelDiscount,
  setVoucherLevelDiscount,
} from '../cart.slice';
import { useValidVoucherDiscountQuery } from 'renderer/hooks/masterSlaveHooksSlices/discount/discount.api';
import { AnyARecord } from 'dns';

function VoucherDicsount({ onCloseModal }: { onCloseModal: () => void }) {
  const dispatch = useAppDispatch();
  const [vouchers, setVouchers] = useState([]);
  const [discountCodeInput, setDiscountCodeInput] = useState('');
  const [error, setError] = useState('');
  const storeTaxes = useAppSelector((state) => state.store.taxes);
  const voucherLevelDiscount = useAppSelector(
    (state) => state.cart.voucherLevelDiscountObject,
  );

  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);
  const {
    data: voucherDiscounts,
    isLoading,
    isFetching,
  } = useValidVoucherDiscountQuery(0, { refetchOnMountOrArgChange: true });

  useEffect(() => {
    if (voucherDiscounts?.length) {
      setVouchers(voucherDiscounts);
    }
  }, [voucherDiscounts, isLoading, isFetching]);

  if (vouchers.length === 0)
    return <span className="text-gray-lighter">{STRINGS.noVochuers}</span>;

  const onApply = () => {
    const matchedVoucher: any = vouchers.find(
      (voucher: any) =>
        voucher.discountCode &&
        voucher.discountCode.toLowerCase() ===
          discountCodeInput.trim().toLowerCase(),
    );
    if (matchedVoucher) {
      setError('');
      const data = {
        discountId: matchedVoucher?.discountId,
        discountName: matchedVoucher.name,
        discountNature: matchedVoucher.discountNature,
        discountRate: matchedVoucher.natureValue,
        maxAllowedTax: matchedVoucher.upperLimit,
        minimumAmountForOrder: matchedVoucher.lowerLimit,
        natureValue: matchedVoucher.natureValue,
        discountType: matchedVoucher.type,
      };
      dispatch(
        setVoucherLevelDiscount({
          orderLevelDiscount: data,
          storeTaxes,
          exclusiveTax: priceExclusiveTax,
        }),
      );
      onCloseModal();
    } else {
      setError('No voucher matched this code.');
    }
  };

  const onReset = () => {
    dispatch(resetVoucherLevelDiscount({ storeTaxes, priceExclusiveTax }));
    setDiscountCodeInput('');
    setError('');
  };

  return (
    <div className="p-4 w-[100%]">
      <div className="grid grid-cols-2 gap-4 mx-auto max-h-[200px] overflow-y-auto">
        {vouchers.map(
          (voucher: { name: string; id: number; discountCode?: string }) => (
            <div
              key={voucher.id}
              className="bg-gray-300 border-2 border-gray-350 w-[100%] p-2"
            >
              <span className="text-sm font-bold">{voucher?.name}</span>
              <br />
            </div>
          ),
        )}
      </div>

      <div className="col-span-2 my-6 py-4 bg-white w-[90%] text-2xl mx-auto font-extrabold flex flex-col items-center">
        <input
          type="text"
          value={discountCodeInput}
          onChange={(e) => setDiscountCodeInput(e.target.value)}
          placeholder="Enter voucher code"
          className="border border-gray-300 rounded px-4 py-2 text-lg w-[80%] mb-2"
        />
        {error && <span className="text-red-500 text-sm">{error}</span>}
      </div>

      <Button
        label={STRINGS.apply}
        onClick={onApply}
        customClass="w-[70%]"
        disabled={!discountCodeInput}
      />
      <Button
        label={STRINGS.resetVoucher}
        onClick={onReset}
        customClass="w-[70%] mt-4"
        disabled={!voucherLevelDiscount.discountId && !discountCodeInput}
      />
    </div>
  );
}

export default VoucherDicsount;
