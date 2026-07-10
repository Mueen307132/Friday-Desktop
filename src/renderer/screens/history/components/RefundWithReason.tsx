// import { DecoratedPrice } from 'utils/helper';

import { useAppSelector } from 'renderer/hooks/useRedux';
import { DecoratedPrice } from 'utils/helper';
import { STRINGS } from 'utils/language/en';

const REASONS = [
  'Returned Goods',
  'Accidental Charge',
  'Canceled Order',
  'Fraudulent Charge',
  'Other',
];

function RefundWithReason({
  productsList,
  isProductLevel,
  selected,
  price,
  setReason,
  refundReason,
}: {
  productsList: any;
  price: number;
  selected: { id: number; internalId: string; qty: number }[];
  isProductLevel: boolean;
  refundReason: string;
  setReason: (value: string) => void;
}) {
  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);
  const products = productsList
    .flatMap((prod: any) => {
      const matchingSelection = selected.find(
        (sel) =>
          (sel.id === prod.productId && sel.internalId === prod.internalId) ||
          (sel.id === prod.dealId && sel.internalId === prod.dealInternalId),
      );
      if (matchingSelection) {
        return {
          ...prod,
          selquantity: matchingSelection.qty,
        };
      }
      return [];
    })
    .filter((prod: any) => prod);

  const total = isProductLevel
    ? products.reduce(
        (acc: number, prod: any) =>
          acc +
          prod.selquantity *
            (prod.discountedPrice +
              (priceExclusiveTax ? prod.tax / prod.quantity : 0)),
        0,
      )
    : price;

  return (
    <div className="py-2 flex flex-col gap-4 h-[82%] overflow-auto">
      <div className="bg-gray-200 py-2 text-center w-full">
        <span className="text-sm">{DecoratedPrice(total, false)} Remaing</span>
      </div>
      <div className="w-full px-2">
        <span className="text-sm font-semibold">{STRINGS.amountToRefund}</span>

        <div className="p-3 flex justify-between border border-gray-200 rounded mt-2">
          <span>{STRINGS.cash}</span>
          <span>{DecoratedPrice(total)}</span>
        </div>
      </div>

      <div className="w-full px-2">
        <span className="text-sm font-semibold">{STRINGS.reasonToRefund}</span>
        <div className=" flex flex-col divide-y-2 py-2">
          {REASONS.map((reason: string) => (
            <div
              className="flex py-[6px] gap-2 cursor-pointer"
              onClick={() => {
                setReason(reason);
              }}
              aria-hidden
            >
              <input
                type="radio"
                className="cursor-pointer"
                checked={refundReason === reason}
                readOnly
              />
              <span className="text-sm font-semibold" key={reason}>
                {reason}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default RefundWithReason;
