/* eslint-disable react/require-default-props */
import { useContext, useEffect } from 'react';
import {
  StaticCartDispatchContext,
  StaticCartProvider,
} from 'renderer/lib/context/StaticCartContext';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import CartFooter from './component/CartFooter';
import CartHeader from './component/CartHeader';
import CartBody from './component/CartBody';
import { setOrderLevelDiscount } from './cart.slice';
import { OrderLevelDiscountType } from './types';
import { useValidOrderDiscountQuery } from 'renderer/hooks/masterSlaveHooksSlices/discount/discount.api';

type CartType = {
  isStatic?: boolean;
  isPaid?: boolean;
  customerOnly?: boolean;
};


function CartWithContext({
  isStatic = false,
  isPaid,
  customerOnly = false,
}: CartType) {
  const dispatch = useAppDispatch();
  const setStaticCart = useContext(StaticCartDispatchContext);
  const { data: validOrderDiscount } = useValidOrderDiscountQuery(0, {
    refetchOnMountOrArgChange: true,
  });

  useEffect(() => {
    const validDiscountExecute = async () => {
      if (validOrderDiscount && validOrderDiscount?.length > 0) {
        // valid order discount from local db
        const discount = validOrderDiscount[0];
        const orderLevelDiscount: OrderLevelDiscountType = {
          discountId: discount.discountId,
          discountName: discount.name,
          discountNature: discount.discountNature,
          natureValue: discount.natureValue,
          discountType: discount.type,
          maxAllowedTax: discount.upperLimit,
          minimumAmountForOrder: discount.lowerLimit,
        };
        dispatch(setOrderLevelDiscount(orderLevelDiscount));
      }
    };
    setStaticCart(isStatic);
    validDiscountExecute();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    // <div className="h-[calc(100vh-113px)] overflow-y-auto flex flex-col">
    <div className="overflow-y-auto flex flex-col absolute top-0 left-0 right-0 bottom-0">
      <div className="flex-1 flex flex-col overflow-y-auto bg-[#ECEAEA]">
        <CartHeader isPaid={isPaid} customerOnly={customerOnly} />
        <div className="flex-1">
          <CartBody />
        </div>
      </div>
      <CartFooter isStatic={isStatic} />
    </div>
  );
}

function Cart({
  isStatic = false,
  isPaid = false,
  customerOnly = false,
}: CartType) {
  return (
    <StaticCartProvider>
      <CartWithContext
        isStatic={isStatic}
        isPaid={isPaid}
        customerOnly={customerOnly}
      />
    </StaticCartProvider>
  );
}

export default Cart;
