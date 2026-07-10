import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { showAlert } from 'renderer/utils/alert';
import {
  setSplitBilling,
  setSplitByAmount,
  setSplitByEqual,
} from '../../order.slice';
import { STRINGS } from 'utils/language/en';
import { useState } from 'react';
import SplitBillingButtons from './SplitButtons';

function SplitBillingByAmount() {
  const dispatch = useAppDispatch();
  const [price, setPrice] = useState('');
  const { subTotal, totalAmount, tax, discount } = useAppSelector(
    (state) => state.cart,
  );

  const { splitBillingDetails } = useAppSelector((state) => state.order);

  const handleOnChange = (e: { target: { value: string } }) => {
    const formattedAmount = e.target.value
      .replace(/[^0-9.]/g, '')
      .replace(/(\..*)\./g, '$1');
    if (formattedAmount.split('.')[1]?.length > 2) {
      setPrice(
        parseFloat(formattedAmount)
          .toFixed(2)
          .replace(/\d(?=(\d{3})+\.)/g, '$&,'),
      );
    } else {
      setPrice(formattedAmount);
    }
  };
  const alreadyPaid = splitBillingDetails?.bills?.reduce(
    (count: number, item: any) => {
      return count + item.payment.total;
    },
    0,
  );
  const onClickCancel = () => {
    dispatch(setSplitBilling(0));
  };
  const addBill = () => {
    if (alreadyPaid + parseFloat(price) <= parseFloat(totalAmount.toFixed(2))) {
      const bill = {
        cartItems: {},
        status: 0,
        uniqueId: splitBillingDetails?.bills?.length + 1 || 1,
        payment: {
          total: parseFloat(price),
          subTotal: (subTotal * parseFloat(price)) / totalAmount,
          tax: (tax * parseFloat(price)) / totalAmount,
          discount: (discount * parseFloat(price)) / totalAmount,
          paidAmount: 0,
          totalWithTip: parseFloat(price),
          changedAmount: 0,
        },
      };
      setPrice('');
      dispatch(setSplitByAmount(bill));
    }
  };
  const splitByAmount = () => {
    if (alreadyPaid.toFixed(2) === totalAmount.toFixed(2)) {
      dispatch(setSplitBilling(3));
    } else {
      showAlert('Please Split Full Bill');
    }
  };

  return (
    <div className="mx-auto w-[50%]  py-6">
      <div className="px-14">
        <div className="font-medium">{STRINGS.splitByAmount}</div>
        <div className="flex  justify-between my-4">
          <div className=" flex border rounded border-gray-400 w-[80%] p-2">
            <input
              className="w-full outline-none"
              value={price}
              placeholder={STRINGS.amount}
              onChange={handleOnChange}
            />
          </div>
          <button
            className="bg-blue-600 py-2 px-4 font-medium rounded-md text-white"
            onClick={addBill}
          >
            {STRINGS.add}
          </button>
        </div>
      </div>
      <SplitBillingButtons onCancel={onClickCancel} onAccept={splitByAmount} />
    </div>
  );
}

export default SplitBillingByAmount;
