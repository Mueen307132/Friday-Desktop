import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { setPaymentMethod } from 'renderer/screens/cart/cart.slice';
import { STRINGS } from 'utils/language/en';
import { PAYMENT_METHOD } from 'utils/types';

function ItemContainer({
  onSelect,
  value,
  active,
}: {
  onSelect: () => void;
  value: string;
  active: boolean;
}) {
  return (
    <div
      className={`bg-gray min-w-[120px] rounded p-2 min-w cursor-pointer border border-gray hover:shadow-sm text-center ${active ? 'bg-primary-light border border-primary' : ''}`}
      onClick={onSelect}
      aria-hidden
    >
      <span className="text-sm font-semibold text-primary">{value}</span>
    </div>
  );
}

function PaymentMethodSelection() {
  const dispatch = useAppDispatch();
  const { paymentMethods } = useAppSelector((state) => state.store);
  const current = useAppSelector((state) => state.cart.paymentMethod);
  const taxes = useAppSelector((state) => state.store.taxes);
  const priceExclusiveTax = useAppSelector(
    (state) => state.store.store.config.priceExclusiveTax,
  );

  const onSelectPaymentMethod = (method: PAYMENT_METHOD) => {
    dispatch(
      setPaymentMethod({
        paymentMethod: method,
        storeTaxes: taxes,
        exclusiveTax: priceExclusiveTax,
      }),
    );
  };

  return (
    <>
      <span className="text-xl font-bold w-[70%]">
        {STRINGS.selectPaymentMethod}
      </span>
      <div className="grid grid-flow-col auto-cols-max gap-4 w-[70%] h-[50%] overflow-auto">
        {paymentMethods.map((method) => (
          <ItemContainer
            key={method.name}
            value={method.name}
            onSelect={() => {
              onSelectPaymentMethod(method);
            }}
            active={current.id === method.id}
          />
        ))}
      </div>
    </>
  );
}

export default PaymentMethodSelection;
