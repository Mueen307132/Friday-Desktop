import { useAppSelector } from 'renderer/hooks/useRedux';
import { DecoratedPrice, getDiscountsList, getTaxesList } from 'utils/helper';
import { btnClose } from 'utils/icons';
import { STRINGS } from 'utils/language/en';

function DiscountDetailsModal({
  onCloseModal,
  totalDiscount,
}: {
  onCloseModal: () => void;
  totalDiscount: number;
}) {
  const { cartItems } = useAppSelector((state) => state.cart);
  const discounts: {
    [key: string]: {
      discount: number;
      discountId: number;
      discountName: string;
      discountNature: number;
      natureValue: string;
      type: number;
    };
  } = getDiscountsList({ items: cartItems }) || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-fade">
      <div className="absolute bg-stone-100 p-4 rounded-lg h-[450px] w-[420px]">
        <div className="flex flex-col space-y-5 static">
          <div className="w-full text-center">
            <p className="font-medium uppercase">{STRINGS.discount}</p>
          </div>
          <div className="py-2 flex flex-col text-center h-[320px]">
            {Object?.values(discounts ?? {})?.map(
              (value: {
                discount: number;
                discountId: number;
                discountName: string;
                discountNature: number;
                natureValue: string;
                type: number;
              }) => {
                return (
                  <div
                    className="py-2 flex justify-between text-center w-full"
                    key={value.discountName}
                  >
                    <div className="font-medium">
                      {value.discountName}{' '}
                      <span className="text-sm">
                        {`(${value?.discountNature === 1 ? `${value.natureValue}%` : `${DecoratedPrice(value.natureValue)}`})`}
                      </span>
                    </div>
                    <div className="font-medium ">
                      {DecoratedPrice(value.discount)}
                    </div>
                  </div>
                );
              },
            )}
          </div>

          <div className="py-2 flex justify-between text-center w-[100%] border-t-2">
            <div className="font-medium">{STRINGS.total}</div>
            <div className="font-medium ">{DecoratedPrice(totalDiscount)}</div>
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

export default DiscountDetailsModal;
