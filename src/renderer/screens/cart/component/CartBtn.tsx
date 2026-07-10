import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { removeOneFromCart, repeatFromCart } from '../cart.slice';
import { duplicate } from 'utils/icons';
type CartBtnProps = {
  current: number;
  prodId: string;
  customQty?: number;
  product?: any;
};
function CartButton({
  current,
  prodId,
  customQty,
  product,
}: CartBtnProps) {
  const dispatch = useAppDispatch();
  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);
  const storeTaxes = useAppSelector((state) => state.store.taxes);

  const { customerLoyalty } = useAppSelector((state) => state.customer);
  const { loyaltyPointsUsed } = useAppSelector((state) => state.cart);
  const disabled =
    loyaltyPointsUsed + (customQty || 0) - customerLoyalty.loyaltyPoints >= 0;

  const isUtensils = (product?.category?.name ?? product?.categoryName ?? '')
    .toLowerCase()
    .includes('utensil');
  const step = isUtensils ? 5 : 1;

  const increment = (isDuplicate?: boolean) => {
    for (let i = 0; i < step; i++) {
      dispatch(
        repeatFromCart({
          id: prodId,
          exclusiveTax: priceExclusiveTax,
          storeTaxes,
          isDuplicate: isDuplicate,
        }),
      );
    }
  };
  
  const decrement = () => {
    if (current > 0) {
      const times = Math.min(step, current);
      for (let i = 0; i < times; i++) {
        dispatch(
          removeOneFromCart({
            id: prodId,
            exclusiveTax: priceExclusiveTax,
            storeTaxes,
          }),
        );
      }
    }
  };

  return (
    <div className="flex h-full items-center justify-center gap-px">
      {product?.modifiers?.length > 0 ? (
 <button
        className="h-8 w-8 rounded-lg border-2 border-gray-dark p-1 mr-1"
        onClick={()=>increment(true)}
        type="button"
      >
        <img src={duplicate} alt="Duplicate" />
      </button>      ) : <div className="h-8 w-8 mr-1"
></div>}
      <button
        className="h-8 w-8 rounded-lg border-2 border-gray-dark px-1 pb-1"
        onClick={decrement}
        type="button"
      >
        -
      </button>
      <span className="w-5 text-center text-[11px] font-semibold">
        {current}
      </span>
      <button
        className="h-8 w-8 rounded-lg border-2 border-gray-dark px-1 pb-1"
        onClick={() => increment(false)}
        style={{
          backgroundColor:
            prodId.includes('Loyalty') && disabled ? '#D3D3D3' : '',
        }}
        disabled={prodId.includes('Loyalty') && disabled}
        type="button"
      >
        +
      </button>
    </div>
  );
}

export default CartButton;

export function modifiersArrayToObject(modifiers: any[]) {
  return modifiers.reduce((acc: any, modifier) => {
    acc[modifier.id] = modifier;
    return acc;
  }, {});
}
