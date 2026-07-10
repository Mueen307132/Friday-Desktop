import { useState } from 'react';
import { useAppSelector } from 'renderer/hooks/useRedux';
import NotesModal from './NotesModal';
import { ModifierList } from './CartBody';
import { DecoratedPrice, GetVariantText } from 'utils/helper';

const SelectedProd = () => {
  const {
    currentSelection: { modifiers, product, category, itemGroup, variant },
  } = useAppSelector((state) => state.menu);

  const TotalPrice = product.salePrice;
  const [notesModal, setNotes] = useState(false);

  const DiscountedPrice = product.productDiscount
    ? product.productDiscount.productPrice -
      product.productDiscount.discountedPrice
    : 0;
  const updatedModifiers = Object.keys(modifiers).map((key: string) => {
    return {
      ...modifiers[key],
      modifersValues: modifiers[key].modifersValues
        ? modifiers[key].modifersValues
        : [],
    };
  });
  return (
    <div className="flex flex-col p-1.5 xl:p-2 border border-gray rounded-md ">
      <div className="flex justify-between items-center">
        <div
          className="w-[42%] min-w-0"
          onClick={() => {
            setNotes(true);
          }}
        >
          <span className="font-medium text-xs xl:text-sm break-words block line-clamp-2">
            {product.name}
          </span>
          <span className="font-medium text-[10px] xl:text-xs text-gray-dark py-0 break-words block">
            {GetVariantText(variant)}
          </span>
        </div>
        <div className="w-[17%] text-center">
          <span className="text-[10px] xl:text-sm">{DecoratedPrice(product.salePrice)}</span>
        </div>
        <div className="w-[17%] text-center">
          <span className="text-[10px] xl:text-sm">{DecoratedPrice(product.salePrice)}</span>
        </div>

        <div className="w-[17%] text-right">
          <span className="text-[10px] xl:text-sm">{DecoratedPrice(TotalPrice)}</span>
        </div>
      </div>
      {product.productDiscount && (
        <div className="flex justify-between items-center w-[78%] px-2 mt-[-5px]">
          <div className="flex gap-1 items-center">
            <svg
              className="w-[18px] h-[18px] text-gray-700"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M18 3h-5.7a2 2 0 0 0-1.4.6L3.6 11a2 2 0 0 0 0 2.8l6.6 6.6a2 2 0 0 0 2.8 0l7.4-7.5a2 2 0 0 0 .6-1.4V6a3 3 0 0 0-3-3Zm-2.4 6.4a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z" />
            </svg>
          </div>
          <div className="text-right">
            <span className="text-[10px] xl:text-xs text-red">
              -{DecoratedPrice(DiscountedPrice, false)}
            </span>
          </div>
        </div>
      )}
      <div className="bg-gray-light">
        {Object.keys(modifiers).length > 0 &&
          !product.name.toLowerCase().includes('slice') && (
            <ModifierList modifiers={updatedModifiers} />
          )}
      </div>
      {notesModal && (
        <NotesModal
          onCloseModal={() => {
            setNotes(false);
          }}
          product={product}
        />
      )}
    </div>
  );
};
export default SelectedProd;
