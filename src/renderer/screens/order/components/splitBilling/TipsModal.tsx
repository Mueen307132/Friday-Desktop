import { useState } from 'react';
import Button from 'renderer/components/Button';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { setTipVal } from 'renderer/screens/cart/cart.slice';
import {
  DecoratedPrice,
  GetDefaultCurrencySymbol,
  getTaxesList,
} from 'utils/helper';
import { btnClose } from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import { setTipValForBill } from '../../order.slice';

function TipsModal({
  onCloseModal,
  splitBill,
}: {
  onCloseModal: () => void;
  splitBill?: number;
}) {
  const dispatch = useAppDispatch();
  const [tip, setTip] = useState<any>({ val: '', type: 'val' });
  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);
  const storeTaxes = useAppSelector((state) => state.store.taxes);
  const addTip = () => {
    if (!splitBill && splitBill !== 0) {
      dispatch(
        setTipVal({
          tip: { ...tip, val: parseFloat(tip.val || 0) },
          storeTaxes,
          exclusiveTax: priceExclusiveTax,
        }),
      );
    } else {
      dispatch(
        setTipValForBill({
          uniqueId: splitBill,
          data: { ...tip, val: parseFloat(tip.val) },
        }),
      );
    }
    onCloseModal();
  };
  const defaultCurrency = GetDefaultCurrencySymbol() || 'Rs.';

  const handleDelete = () => {
    setTip({ ...tip, val: tip.val.slice(0, -1) });
  };
  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-fade">
      <div className="absolute bg-stone-100 p-4 rounded-lg w-[420px]">
        <div className="flex flex-col justify-between h-full ">
          <div className="w-full text-center">
            <p className="font-medium uppercase">{STRINGS.tip}</p>
          </div>
          <div className="flex justify-center gap-4 my-2">
            <button
              type="button"
              onClick={() => {
                setTip({ val: '', type: 'val' });
              }}
              className={`${tip.type === 'per' ? 'bg-white text-blue-400' : 'bg-blue-400 hover:bg-blue-400 text-white'} font-semibold py-2 px-12 border border-blue-400  rounded-l`}
            >
              {defaultCurrency}
            </button>
            <button
              type="button"
              onClick={() => {
                setTip({ val: '', type: 'per' });
              }}
              className={`${tip.type === 'per' ? 'bg-blue-400 hover:bg-blue-400 text-white' : 'bg-white text-blue-400'} font-semibold py-2 px-12 border border-blue-400 rounded-r`}
            >
              %
            </button>
          </div>
          <div className="flex flex-col gap-2">
            <input
              type="text"
              value={tip.val}
              placeholder="Enter Tip Value"
              className="bg-gray-200 h-[50px] px-4"
              onChange={(e) => {
                let inputValue = e.target.value;

                const formattedAmount = inputValue
                  .replace(/[^0-9.]/g, '') // Remove invalid characters
                  .replace(/^(\d*\.?\d{0,2}).*/g, '$1'); // Limit to two decimal places
                setTip({
                  ...tip,
                  val: formattedAmount,
                });
              }}
            />
            <div className="grid grid-cols-3 bg-gray-200">
              {[7, 8, 9, 4, 5, 6, 1, 2, 3, 0, '.', '<-'].map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`bg-gray-300 py-2 rounded transition duration-300 text-2xl m-1`}
                  onClick={() => {
                    if (key === '<-') {
                      handleDelete();
                    } else {
                      let inputValue = `${tip.val}${key}`;

                      const formattedAmount = inputValue
                        .replace(/[^0-9.]/g, '') // Remove invalid characters
                        .replace(/^(\d*\.?\d{0,2}).*/g, '$1'); // Limit to two decimal places
                      setTip({
                        ...tip,
                        val: formattedAmount,
                      });
                    }
                  }}
                >
                  {key}
                </button>
              ))}
            </div>

            <Button label="Save" onClick={addTip} />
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

export default TipsModal;
