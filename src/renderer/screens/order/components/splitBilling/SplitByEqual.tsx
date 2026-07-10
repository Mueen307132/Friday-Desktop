import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { showAlert } from 'renderer/utils/alert';
import { setSplitBilling, setSplitByEqual } from '../../order.slice';
import { STRINGS } from 'utils/language/en';
import { useState } from 'react';
import SplitBillingButtons from './SplitButtons';

function SplitBillingByEqual() {
  const dispatch = useAppDispatch();
  const [parts, setParts] = useState(0);
  const { subTotal, totalAmount, tax, discount } = useAppSelector(
    (state) => state.cart,
  );
  const onClickCancel = () => {
    dispatch(setSplitBilling(0));
  };
  const splitByEqual = () => {
    if (parts !== 0) {
      const bill = {
        cartItems: {},
        status: 0,
        payment: {
          total: totalAmount / parts,
          subTotal: subTotal / parts,
          tax: tax / parts,
          discount: discount / parts,
          paidAmount: 0,
          totalWithTip: totalAmount / parts,
          changedAmount: 0,
        },
      };
      const payload = Array(parts)
        .fill(1)
        .map((_, index: number) => {
          return { ...bill, uniqueId: index + 1 };
        });
      dispatch(setSplitByEqual(payload));
      dispatch(setSplitBilling(3));
    } else {
      showAlert('Please Select Proper Value');
    }
  };
  return (
    <div className="mx-auto w-[50%]  pt-6">
      <div className="px-14">
        <div className="font-medium">{STRINGS.splitByEqual}</div>
        <div className="flex">
          {Array(4)
            .fill(1)
            .map((_, index) => {
              return (
                <span
                  key={index}
                  className={` font-medium py-1 px-6 mx-1 my-2 cursor-pointer rounded flex items-center justify-center ${parts === index + 2 ? 'bg-gray-500 text-white' : 'bg-gray-200'}`}
                  onClick={() => {
                    setParts(index + 2);
                  }}
                >
                  {index + 2}
                </span>
              );
            })}

          <input
            type="text"
            placeholder="Enter"
            value={parts}
            className="border border-gray-300 w-[70px] h-[40px] my-2 px-2 mx-2 text-medium rounded text-center"
            onChange={(e) => {
              setParts(parseInt(e.target.value.replace(/[^0-9]/g, '')) || 0);
            }}
          />
        </div>
      </div>
      <SplitBillingButtons onCancel={onClickCancel} onAccept={splitByEqual} />
    </div>
  );
}

export default SplitBillingByEqual;
