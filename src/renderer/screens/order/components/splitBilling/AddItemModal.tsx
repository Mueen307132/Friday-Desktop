import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import CustomSelect from 'renderer/screens/shifts/components/Employee';
import {
  DecoratedPrice,
  getDiscountsList,
  getTaxesList,
  GetVariantText,
} from 'utils/helper';
import { btnClose } from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import { addToBillCart } from '../../order.slice';
import { ModifierList } from 'renderer/screens/cart/component/CartBody';

function AddItemModal({
  onCloseModal,
  item,
  setItemsState,
  itemsState,
}: {
  onCloseModal: () => void;
  item: any;
  setItemsState: any;
  itemsState: any;
}) {
  const dispatch = useAppDispatch();
  const { splitBillingDetails } = useAppSelector((state) => state.order);
  const options = splitBillingDetails.bills?.map((bill: any) => {
    return {
      id: bill.uniqueId,
      name: `Add to Bill ${bill.uniqueId}`,
    };
  });

  const handleClick = (value: { id: number; name: string }) => {
    dispatch(addToBillCart({ uniqueId: value.id, data: item }));
    onCloseModal();
    setItemsState({
      ...itemsState,
      [item.dealInternalId ? item.dealInternalId : item.internalId]: {
        ...itemsState[
          item.dealInternalId ? item.dealInternalId : item.internalId
        ],
        totalCount:
          itemsState[
            item.dealInternalId ? item.dealInternalId : item.internalId
          ].totalCount - 1,
      },
    });
  };

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-fade">
      <div className="absolute bg-stone-100 p-4 rounded-lg h-[450px] w-[420px]">
        <div className="flex flex-col h-full">
          <div className="flex flex-col space-y-5 static">
            <div className="w-full text-left">
              <p className="font-bold uppercase">
                {item.name || item.dealName}
              </p>

              <p className="text-sm"> {GetVariantText(item.variant)}</p>
            </div>
            <div className="py-2 flex justify-between text-center w-[100%] border-t-2">
              <div className="font-bold">{STRINGS.unitPrice}</div>
              <div className="font-medium">
                {item.salePrice || item.dealPrice}
              </div>
            </div>
            {item.dealInternalId &&
              Object.values(item.products)?.map((val: any) => {
                return (
                  <div className="py-2 flex flex-col text-center w-[100%] border-t-2 text-sm">
                    <div className="flex  justify-between">
                      <div className="font-bold">{val.name}</div>
                      <div className="font-bold">{val.salePrice}</div>
                    </div>
                    <p className="text-sm text-left">
                      {' '}
                      {GetVariantText(val.variant || {})}
                    </p>
                    <div className="bg-gray-light">
                      {val.hasModifiers && (
                        <ModifierList modifiers={val?.modifiers} />
                      )}
                    </div>
                  </div>
                );
              })}
            <div className="bg-gray-light">
              {item.hasModifiers && (
                <ModifierList modifiers={item?.modifiers} />
              )}
            </div>
          </div>
          <div className="py-2  text-center w-[100%] border-t-2">
            <CustomSelect
              placeHolder="Select Value"
              isMulti={false}
              onChange={handleClick}
              value={null}
              options={options}
            />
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

export default AddItemModal;
