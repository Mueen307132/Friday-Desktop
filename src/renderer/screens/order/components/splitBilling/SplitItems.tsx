import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { showAlert } from 'renderer/utils/alert';
import {
  addToBillCart,
  moveProductBetweenBills,
  setSplitBilling,
  setSplitByItemsParts,
  setSplitType,
} from '../../order.slice';
import { arrowBack, iconUndo } from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import { useEffect, useState } from 'react';
import SplitBillingButtons from './SplitButtons';
import AddItemModal from './AddItemModal';
import { DndContext } from '@dnd-kit/core';
import Draggable from './Draggable';
import Droppable from './Droppable';

function SplitBillingByItems() {
  const dispatch = useAppDispatch();
  const { mergedItems } = useAppSelector((state) => state.cart);
  const { splitBillingDetails } = useAppSelector((state) => state.order);
  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);
  const [itemsState, setItemsState] = useState(mergedItems);
  const [parts, setParts] = useState(2);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [modal, setModal] = useState(false);

  const onClickCancel = () => {
    dispatch(setSplitBilling(0));
  };

  const splitByItems = () => {
    const unsplitItem = Object.values(itemsState)?.find(
      (item: any) => item.totalCount !== 0,
    );
    if (!unsplitItem) {
      dispatch(setSplitBilling(3));
    } else {
      showAlert('Please Split Full Bill');
    }
  };

  useEffect(() => {
    dispatch(setSplitByItemsParts(2));
  }, [dispatch]);

  const handleDragEnd = ({ over, active }: any) => {
    if (over?.id) {
      const item = active?.data?.current;
      if (item.currentPlace === 0) {
        dispatch(
          addToBillCart({ uniqueId: over.id, data: item, priceExclusiveTax }),
        );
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
      } else if (item.currentPlace !== over.id) {
        dispatch(
          moveProductBetweenBills({
            targetId: over.id,
            sourceId: item.currentPlace,
            data: item,
            priceExclusiveTax,
          }),
        );
      }
    }
  };

  return (
    <div className="h-full max-[1000px]:hidden overflow-hidden">
      <div className="flex px-8 pt-4 items-center bg-white h-[10%]">
        <div
          className="cursor-pointer hover:shadow-sm border-2 border-gray-300 p-2"
          onClick={() => {
            dispatch(setSplitType({ id: 0, name: '' }));
            dispatch(setSplitBilling(0));
          }}
          aria-hidden
        >
          <img src={arrowBack} alt="Go Back" />
        </div>
        <span
          className="cursor-pointer px-6 flex items-center font-bold h-[40px] my-2"
          onClick={() => {
            dispatch(setSplitBilling(0));
          }}
        >
          {STRINGS.splitByItem}
        </span>
      </div>
      <div className="flex h-[90%] justify-between w-full">
        <DndContext onDragEnd={handleDragEnd}>
          <div className="w-[20%] bg-white">
            <div className="text-center font-medium">{STRINGS.cartItems}</div>
            {Object.values(itemsState).map((item: any) =>
              Array.from({ length: item.totalCount }, (_, index) => (
                <Draggable
                  key={`${item.internalId}-${index}`}
                  id={`${index}_${item.dealInternalId ? item.dealInternalId : item.internalId}`}
                  data={{ ...item, currentPlace: 0 }}
                >
                  <div
                    className="flex justify-between py-2 cursor-pointer border-b-2 border-gray-300 px-4"
                    onClick={() => {
                      setSelectedItem(item);
                      setModal(true);
                    }}
                  >
                    <span>{item.name || item.dealName}</span>
                    <span>{item.salePrice || item.dealPrice}</span>
                  </div>
                </Draggable>
              )),
            )}
          </div>
          <div className="w-[60%] flex overflow-x-scroll h-full">
            {splitBillingDetails.bills?.map((bill: any) => (
              <Droppable key={bill.uniqueId} id={bill.uniqueId}>
                <div className="flex flex-col min-w-[300px] h-full border-r-2 border-gray-400 py-2">
                  <div className="text-center font-medium">
                    Bill No {bill.uniqueId}
                  </div>
                  {bill.cartItems?.map((item: any) =>
                    Array.from({ length: item.totalCount }, (_, index) => (
                      <Draggable
                        key={`${item.internalId}-${index}`}
                        id={`${index}_${bill.uniqueId}+${item.dealInternalId ? item.dealInternalId : item.internalId}`}
                        data={{ ...item, currentPlace: bill.uniqueId }}
                      >
                        <div
                          key={`${item.internalId}-${index}`}
                          className="flex justify-between py-2 cursor-pointer border-b-2 border-gray-300 px-2"
                        >
                          <span>{item.name || item.dealName}</span>
                          <span>{item.salePrice || item.dealPrice}</span>
                        </div>
                      </Draggable>
                    )),
                  )}
                </div>
              </Droppable>
            ))}
          </div>
        </DndContext>

        <div className="w-[20%] bg-white">
          <div className="flex justify-between px-6 py-4">
            <span
              className="bg-gray-400 px-4 py-2 font-bold text-lg cursor-pointer"
              onClick={() => {
                if (parts > 2) {
                  const updatedParts = parts - 1;
                  setParts(updatedParts);
                  dispatch(setSplitByItemsParts(updatedParts));
                  setItemsState(mergedItems);
                }
              }}
            >
              -
            </span>
            <span className="px-4 py-2 font-bold text-lg">{parts}</span>
            <span
              className="bg-gray-400 px-4 py-2 font-bold text-lg cursor-pointer"
              onClick={() => {
                const updatedParts = parts + 1;
                setParts(updatedParts);
                dispatch(setSplitByItemsParts(updatedParts));
                setItemsState(mergedItems);
              }}
            >
              +
            </span>
            <span
              className="bg-gray-400 px-4 py-2 font-bold text-lg cursor-pointer"
              onClick={() => {
                setParts(2);
                setItemsState(mergedItems);
              }}
            >
              <img src={iconUndo} alt="Reset" className="w-4 h-4 mt-1" />
            </span>
          </div>
          <SplitBillingButtons
            onCancel={onClickCancel}
            onAccept={splitByItems}
            forItems
          />
        </div>
      </div>

      {modal && (
        <AddItemModal
          onCloseModal={() => setModal(false)}
          item={selectedItem}
          setItemsState={setItemsState}
          itemsState={itemsState}
        />
      )}
    </div>
  );
}

export default SplitBillingByItems;
