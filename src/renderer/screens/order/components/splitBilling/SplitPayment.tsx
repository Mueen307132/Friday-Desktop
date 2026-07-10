import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import {
  setSplitBilling,
  setSplitPaymentState,
  setSplitType,
} from '../../order.slice';
import { DecoratedPrice } from 'utils/helper';
import { STRINGS } from 'utils/language/en';
import { PAYMENT_METHOD_TYPE } from 'utils/types';
import { getNextThreeNumbers, ItemContainer } from '../PaymentSelection';
import { useEffect, useState } from 'react';
import Button from 'renderer/components/Button';
import SplitReceipt from './PrintReceipt';
import TipsModal from './TipsModal';
import { setSelectedBill } from 'renderer/screens/menu/menu.slice';
import { arrowBack } from 'utils/icons';
import PaymentMethodSelection from '../PaymentMethodSelection';
import { setIsParkOrderAsComplete } from 'renderer/screens/cart/cart.slice';

function SplitPayment() {
  const dispatch = useAppDispatch();
  const [price, setPrice] = useState('');
  const [selectedBill, setBill] = useState({});
  const [printModal, setPrintModal] = useState(false);
  const [tipsModal, setTipsModal] = useState(false);
  const { selectedBillVal } = useAppSelector((state) => state.menu);
  const { paymentMethod } = useAppSelector((state) => state.cart);
  const { splitBillingDetails } = useAppSelector((state) => state.order);
  const { isParkOrderAsComplete } = useAppSelector((state) => state.cart);

  const bill =
    splitBillingDetails.bills?.find(
      (item: any) => item.uniqueId === selectedBillVal,
    ) || splitBillingDetails.bills?.find((item: any) => item.status === 0);

  useEffect(() => {
    dispatch(setSelectedBill(bill?.uniqueId));
  }, [bill]);
  const handleChange = (e: { target: { value: string } }) => {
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

  const handleDelete = () => {
    setPrice((prevPin) => prevPin.slice(0, -1));
  };
  const onSelectAmount = (selectedAmount: number) => {
    setBill({
      ...bill,
      payment: {
        paymentMethod,
        ...bill.payment,
        chargedAmount: selectedAmount,
        changedAmount: selectedAmount - bill?.payment.totalWithTip,
      },
    });
    dispatch(
      setSplitPaymentState({
        uniqueId: bill?.uniqueId,
        data: {
          paymentMethod,
          chargedAmount: selectedAmount,
          changedAmount: selectedAmount - bill?.payment.totalWithTip,
        },
      }),
    );
    const unpaidIndex = splitBillingDetails.bills?.find(
      (item: any) => item.status === 0 && item.uniqueId !== bill.uniqueId,
    );
    dispatch(setSelectedBill(unpaidIndex?.uniqueId || 1));
    setPrice('');
    dispatch(setIsParkOrderAsComplete(true));
    setPrintModal(true);
  };

  return (
    <div className="h-full bg-white">
      <div className="flex  px-8 pt-4">
        <div
          className="cursor-pointer hover:shadow-sm border-2 border-gray-300 p-2 "
          onClick={() => {
            if (!isParkOrderAsComplete)
              dispatch(
                setSplitBilling(
                  splitBillingDetails.type === 2 ? splitBillingDetails.type : 1,
                ),
              );
          }}
          aria-hidden
        >
          <img src={arrowBack} alt="Flowbite Logo" />
        </div>
      </div>
      {printModal ? (
        <SplitReceipt bill={selectedBill} setPrintModal={setPrintModal} />
      ) : (
        <div className=" flex flex-col w-full text-center">
          <span className="font-bold  text-[40px]">
            {DecoratedPrice(bill?.payment.totalWithTip)}
          </span>
          <span className="font-bold text-lg">
            Out of {DecoratedPrice(bill?.payment.totalWithTip)},{' '}
            {STRINGS.payment} {bill?.uniqueId} of{' '}
            {splitBillingDetails.bills?.length}
          </span>
          <div
            className={` w-[80%]   cursor-pointer hover:shadow-sm text-center ml-[10%] mt-2`}
          >
            <PaymentMethodSelection />
          </div>
          <div className="flex">
            <div
              className={` w-full  py-4 cursor-pointer border border-gray hover:shadow-sm text-center `}
              aria-hidden
            >
              {paymentMethod?.type !== PAYMENT_METHOD_TYPE.CASH && (
                <div className="w-[70%] flex justify-between items-center ml-[10%]">
                  <div className="flex gap-2">
                    <ItemContainer
                      value={DecoratedPrice(bill?.payment.totalWithTip, false)}
                      onSelect={() => {
                        onSelectAmount(parseFloat(bill?.payment.totalWithTip));
                      }}
                    />
                    <Button
                      label="Add Tip"
                      customClass="h-[50px] ml-4 px-6"
                      onClick={() => {
                        setTipsModal(true);
                      }}
                    />
                  </div>
                </div>
              )}
              {paymentMethod?.type === PAYMENT_METHOD_TYPE.CASH && (
                <div className="pl-[10%] pt-10">
                  <div className="w-[80%] flex justify-between">
                    <div className="flex justify-between items-center border border-2 border-gray-300 px-3 mr-2 rounded  text-xl font-semibold text-center placeholder-gray-dark w-[80%]">
                      <input
                        type="text"
                        className="w-[90%] focus:outline-none focus-visible:outline-none"
                        placeholder="0.00"
                        value={price}
                        onChange={handleChange}
                      />
                      {price ? (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth="1.5"
                          stroke="currentColor"
                          className="w-6 h-6 cursor-pointer"
                          onClick={() => handleDelete()}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 9.75 14.25 12m0 0 2.25 2.25M14.25 12l2.25-2.25M14.25 12 12 14.25m-2.58 4.92-6.374-6.375a1.125 1.125 0 0 1 0-1.59L9.42 4.83c.21-.211.497-.33.795-.33H19.5a2.25 2.25 0 0 1 2.25 2.25v10.5a2.25 2.25 0 0 1-2.25 2.25h-9.284c-.298 0-.585-.119-.795-.33Z"
                          />
                        </svg>
                      ) : (
                        <div className="w-[10%]" />
                      )}
                    </div>
                    <Button
                      onClick={() => {
                        onSelectAmount(parseFloat(price));
                      }}
                      customClass="h-[50px] w-[18%]"
                      label="Confirm"
                      disabled={
                        (price === '' ? 0 : parseFloat(price)) <
                        parseFloat(bill?.payment.totalWithTip?.toFixed(2))
                      }
                    />
                    <Button
                      label="Add Tip"
                      customClass="h-[50px] w-[18%] ml-4"
                      onClick={() => {
                        setTipsModal(true);
                      }}
                    />
                  </div>
                  <div className="w-[80%] flex  gap-4">
                    <div className="w-[20%] flex flex-col gap-2 p-2">
                      {paymentMethod?.type === PAYMENT_METHOD_TYPE.CASH &&
                        getNextThreeNumbers(bill?.payment.totalWithTip).map(
                          (current) => (
                            <ItemContainer
                              value={DecoratedPrice(current, false)}
                              onSelect={() => {
                                setPrice(current.toFixed(2).toString());
                              }}
                            />
                          ),
                        )}
                    </div>
                    <div className="w-[80%] grid grid-cols-3 gap-2 mx-auto bg-white p-2">
                      {[7, 8, 9, 4, 5, 6, 1, 2, 3, 0, '.'].map((key) => (
                        <button
                          key={key}
                          type="button"
                          className={`bg-gray hover:bg-gray-dark p-4 rounded transition duration-300 text-2xl ${key === 0 ? 'col-span-2' : ''}`}
                          onClick={() => {
                            let inputValue = `${price}${key}`;

                            const formattedAmount = inputValue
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
                          }}
                        >
                          {key}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {tipsModal && (
        <TipsModal
          onCloseModal={() => {
            setTipsModal(false);
          }}
          splitBill={bill.uniqueId}
        />
      )}
    </div>
  );
}

export default SplitPayment;
