import { useEffect, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { socketInternal } from 'renderer/lib/socket';
import { EMIT_CART_TO_CDS, ORDER_COMPLETE_CDS } from 'utils/SocketEvents';
import Cartitems from './components/Cartitems';
import OrderDetails from './components/OrderDetails';
import { resetCart, setCartForCustomer } from '../cart/cart.slice';
import OrderCompleted from './components/OrderCompletion';
import { setCustomerLoyalty } from '../customer/customer.slice';
import { setInternalSettings } from '../store/store.slice';

function CustomerDisplay() {
  const dispatch = useAppDispatch();
  const [orderComplete, setOrderComplete] = useState(false);
  const { enableLoyalty } = useAppSelector(
    (state) => state.store.internalSetting,
  );
  const [paymentState, setIsPaymentState] = useState({
    paid: '0',
    change: '0',
    loyaltySaved: '0',
  });
  const enableLoyaltyRef = useRef(enableLoyalty);
  useEffect(() => {
    enableLoyaltyRef.current = enableLoyalty;
  }, [enableLoyalty]);

  useEffect(() => {
    socketInternal.on(
      EMIT_CART_TO_CDS,
      ({ cart, customer, enableLoyalty: main }: any) => {
        dispatch(setCartForCustomer(cart));
        dispatch(setCustomerLoyalty(customer));
        if (main && enableLoyaltyRef.current === false) {
          dispatch(setInternalSettings('enableLoyalty'));
        }
        // If the thank-you screen is showing, a new cart update means a new
        // order has started — dismiss it immediately.
        setOrderComplete(false);
      },
    );

    socketInternal.on(ORDER_COMPLETE_CDS, ({ paid, change, loyaltySaved }) => {
      setIsPaymentState({ paid, change, loyaltySaved });
      dispatch(resetCart());
      setOrderComplete(true);
    });
  }, []);

  useEffect(() => {
    if (orderComplete) {
      setTimeout(() => {
        setOrderComplete(false);
        setIsPaymentState({ paid: '0', change: '0', loyaltySaved: '0' });
      }, 15000);
    }
  }, [orderComplete]);

  return (
    <div className="grid grid-cols-12 h-screen max-[1000px]:hidden bg-[#D6D8DC]">
      {orderComplete ? (
        <div className="col-span-12">
          <OrderCompleted paymentState={paymentState} />
        </div>
      ) : (
        <>
          <div className="col-span-7 h-full overflow-hidden border-r border-gray-200">
            <Cartitems />
          </div>
          <div className="col-span-5">
            <OrderDetails />
          </div>
        </>
      )}
    </div>
  );
}

export default CustomerDisplay;
