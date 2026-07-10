import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { addToCart, removeDealFromCart } from '../cart.slice';
import { edit } from 'utils/icons';

type CartBtnProps = {
  current: number;
  dealId: string;
  showEdit?: boolean;
  onEdit?: () => void;
};
function DealButton({
  current,
  dealId,
  showEdit = false,
  onEdit,
}: CartBtnProps) {
  const dispatch = useAppDispatch();
  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);
  const storeTaxes = useAppSelector((state) => state.store.taxes);
  const { mergedItems } = useAppSelector((state) => state.cart);
  const noOfReprints = useAppSelector((state) => state.store.noOfReprints);

  const increment = () => {
    Object.values(mergedItems[dealId].products)?.map((item: any) => {
      Array(item.quantity)
        ?.fill(1)
        .map(() => {
          dispatch(
            addToCart({
              cartItem: {
                ...item,
                dealCount: item.dealCount ? item.dealCount + 1 : null,
              },
              storeTaxes,
              exclusiveTax: priceExclusiveTax,
            }),
          );
          return true;
        });
      return true;
    });
  };

  const decrement = () => {
    if (current > 0) {
      dispatch(
        removeDealFromCart({
          id: dealId,
          count: current,
          storeTaxes,
          exclusiveTax: priceExclusiveTax,
        }),
      );
    }
  };

  return (
    <div className="flex items-center justify-center h-full gap-px">
      {/* {showEdit && onEdit ? (
    
           <button
                  className="flex h-9 w-9 items-center justify-center rounded-lg p-0 text-[#2E76BE] hover:bg-gray-100"
                  onClick={onEdit}
                  type="button"
                  disabled={noOfReprints > 0}
                  aria-label="Edit item"
                >
                  <img src={edit} alt="" className="h-full w-full shrink-0" />
                </button>
      ) : ( */}
      <div className="h-9 w-9 shrink-0" aria-hidden />
      {/* )} */}
      <button
        className="h-8 w-8 rounded-lg border-2 border-gray-dark px-1 pb-1"
        onClick={decrement}
        type="button"
        disabled={noOfReprints > 0}
      >
        -
      </button>
      <span className="w-7 text-center text-[11px] font-semibold">
        {current}
      </span>
      <button
        className="h-8 w-8 rounded-lg border-2 border-gray-dark px-1 pb-1"
        onClick={increment}
        type="button"
      >
        +
      </button>
    </div>
  );
}

export default DealButton;
