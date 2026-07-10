import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { setSelectedBill } from 'renderer/screens/menu/menu.slice';
import { STRINGS } from 'utils/language/en';
import { GridHeader } from 'renderer/screens/cart/component/CartBody';
import CartHeader from 'renderer/screens/cart/component/CartHeader';
import { DecoratedPrice, GetVariantText } from 'utils/helper';
import { setTipVal } from 'renderer/screens/cart/cart.slice';
import CartFooter from 'renderer/screens/cart/component/CartFooter';

const SplitBillingVal = ({ bill }: any) => {
  const dispatch = useAppDispatch();
  const { selectedBillVal } = useAppSelector((state) => state.menu);

  return (
    <div
      className={`py-2 px-1 relative cursor-pointer mb-2 border-[3px] bg-[#F1F1F1] rounded-lg hover:border-[#2E76BE] hover:bg-[#F0F9FF] ${selectedBillVal === bill?.uniqueId && 'border-[#2E76BE]'}`}
      onClick={() => {
        dispatch(setSelectedBill(bill?.uniqueId));
      }}
    >
      <div className="font-bold">Bill {bill?.uniqueId}</div>
      <div className="flex justify-between">
        <div>{STRINGS.subTotal}</div>
        <div>{DecoratedPrice(bill?.payment?.subTotal?.toFixed(2))}</div>
      </div>
      {bill?.payment?.tip ? (
        <div className="flex justify-between">
          <div>{STRINGS.tip}</div>
          <div>{DecoratedPrice((bill?.payment?.tip || 0)?.toFixed(2))}</div>
        </div>
      ) : (
        <></>
      )}

      <div className="flex justify-between">
        <div>{STRINGS.paid}</div>
        <div>
          {DecoratedPrice((bill?.payment?.chargedAmount || 0)?.toFixed(2))}
        </div>
      </div>
      <div className="flex justify-between">
        <div>{STRINGS.Tax}</div>
        <div>{DecoratedPrice(bill?.payment?.tax?.toFixed(2))}</div>
      </div>
      {bill?.payment?.discount ? (
        <div className="flex justify-between">
          <div>{STRINGS.discount}</div>
          <div>{DecoratedPrice(bill?.payment?.discount?.toFixed(2))}</div>
        </div>
      ) : (
        <></>
      )}
      <div className="flex justify-between">
        <div>{STRINGS.total}</div>
        <div>
          {DecoratedPrice(
            (bill?.payment?.total + (bill?.payment?.tip || 0))?.toFixed(2),
          )}
        </div>
      </div>
      {bill?.status === 1 && (
        <div className="absolute top-[25%] left-[40%] text-primary font-[700] text-[30px] rotate-[325deg] border-2 border-primary p-4 rounded-lg">
          PAID
        </div>
      )}
    </div>
  );
};
const SplitByItems = ({ bill, type }: any) => {
  const dispatch = useAppDispatch();
  const { selectedBillVal } = useAppSelector((state) => state.menu);

  return (
    <div
      className={`py-2 px-1 relative cursor-pointer mb-2 border-[3px] bg-[#F1F1F1] rounded-lg hover:border-[#2E76BE] hover:bg-[#F0F9FF]  ${selectedBillVal === bill?.uniqueId && 'border-[#2E76BE]'}`}
      onClick={() => {
        dispatch(setSelectedBill(bill?.uniqueId));
      }}
    >
      <div className="font-bold">Bill {bill?.uniqueId}</div>

      {bill?.cartItems?.map((item: any) => {
        const TotalPrice = (item.price || item.dealPrice) * item.totalCount;

        return (
          <div className="flex my-1 border rounded py-1 px-3">
            <div className="w-[30%]" onClick={() => {}}>
              <span className="font-medium text-sm line-clamp-2">
                {item.name || item.dealName}
              </span>
              <span className="font-medium text-xs text-gray-dark py-0">
                {GetVariantText(item.variant)}
              </span>
            </div>
            <div className="w-[30%] text-center">
              <span className="font-semibold text-sm ">{item.totalCount}</span>
            </div>
            <div className="w-[20%] text-center">
              <span className="text-sm">
                {DecoratedPrice(item.salePrice || item.dealPrice)}
              </span>
            </div>

            <div className="w-[20%] text-right">
              <span className="text-sm">{DecoratedPrice(TotalPrice)}</span>
            </div>
          </div>
        );
      })}
      <div className="p-4 mt-4">
        <div className="flex justify-between">
          <div>{STRINGS.subTotal}</div>
          <div>{DecoratedPrice(bill?.payment?.subTotal?.toFixed(2))}</div>
        </div>
        {bill?.payment?.tip ? (
          <div className="flex justify-between">
            <div>{STRINGS.tip}</div>
            <div>{DecoratedPrice((bill?.payment?.tip || 0)?.toFixed(2))}</div>
          </div>
        ) : (
          <></>
        )}

        <div className="flex justify-between">
          <div>{STRINGS.paid}</div>
          <div>{bill?.payment?.chargedAmount || 0}</div>
        </div>
        <div className="flex justify-between">
          <div>{STRINGS.Tax}</div>
          <div>{DecoratedPrice(bill?.payment?.tax?.toFixed(2))}</div>
        </div>
        {bill?.payment?.discount ? (
          <div className="flex justify-between">
            <div>{STRINGS.discount}</div>
            <div>{DecoratedPrice(bill?.payment?.discount?.toFixed(2))}</div>
          </div>
        ) : (
          <></>
        )}
        <div className="flex justify-between">
          <div>{STRINGS.total}</div>
          <div>
            {DecoratedPrice(
              (bill?.payment?.total + (bill?.payment?.tip || 0))?.toFixed(2),
            )}
          </div>
        </div>
      </div>
      {bill?.status === 1 && (
        <div className="absolute top-[25%] left-[40%] text-primary font-[700] text-[30px] rotate-[335deg] border-2 border-primary p-4  rounded-lg">
          PAID
        </div>
      )}
    </div>
  );
};

const SplitRight = () => {
  const dispatch = useAppDispatch();
  const { splitBillingDetails } = useAppSelector((state) => state.order);
  const Items = useAppSelector((state) => state.cart.mergedItems);
  const [tip, setTip] = useState({ tip: 0 });
  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);
  const storeTaxes = useAppSelector((state) => state.store.taxes);

  useEffect(() => {
    const tipVal = splitBillingDetails.bills?.reduce(
      (acc: any, item: any) => {
        return {
          tip: acc.tip + (item?.payment?.tip || 0),
        };
      },
      { tip: 0 },
    );
    dispatch(
      setTipVal({
        tip: tipVal.tip,
        storeTaxes,
        exclusiveTax: priceExclusiveTax,
      }),
    );
    setTip(tipVal);
  }, [splitBillingDetails]);

  return (
    <div className="overflow-y-auto flex flex-col absolute top-0 left-0 right-0 bottom-0">
      <div className="flex-1 flex flex-col overflow-y-auto">
        <CartHeader isPaid />
        {splitBillingDetails.type === 1 || splitBillingDetails.type === 3 ? (
          <></>
        ) : (
          <GridHeader />
        )}
        {splitBillingDetails.bills.map((bill: any) => {
          if (
            splitBillingDetails.type === 1 ||
            splitBillingDetails.type === 3
          ) {
            return (
              <div className="px-1">
                <SplitBillingVal bill={bill} />
              </div>
            );
          } else {
            return (
              <div className="px-1">
                <SplitByItems bill={bill} type={splitBillingDetails.type} />
              </div>
            );
          }
        })}
      </div>
      <CartFooter isStatic={true} custom={tip} />
    </div>
  );
};
export default SplitRight;
