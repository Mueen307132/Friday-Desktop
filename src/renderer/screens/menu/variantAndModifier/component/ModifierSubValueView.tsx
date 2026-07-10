import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { btnClose } from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import { MODIFIER_SUB_VALUES } from 'utils/types';
import { useEffect, useState } from 'react';
import { DecoratedPrice } from 'utils/helper';
import { setModiferSubViewVisible, setModifierValue } from '../../menu.slice';

import { useFetchModifierSubValueQuery } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import { skipToken } from '@reduxjs/toolkit/query';

function ModifierValueItem({
  label,
  onSelect,
  price,
  // selected,
}: {
  label: string;
  price: number;
  onSelect: () => void;
  // selected: boolean;
}) {
  return (
    <div
      className="flex items-center justify-between cursor-pointer transition duration-500 hover:scale-105"
      onClick={onSelect}
      aria-hidden
    >
      <div className="flex items-center">
        <input
          type="checkbox"
          // checked={selected}
          readOnly
          className="w-4 h-4 text-primary bg-gray border-gray-300 rounded focus:ring-primary focus:ring-1"
        />
        <span className="mx-2 font-medium">{label}</span>
      </div>
      <span className="mx-2 font-medium">{DecoratedPrice(price, false)}</span>
    </div>
  );
}

function ModifierSubvalueView() {
  const dispatch = useAppDispatch();
  const modifierValue = useAppSelector(
    (state) => state.menu.activeModifierValue,
  );
  const modifier = useAppSelector((state) => state.menu.activeModifier);

  const { data: subValues } = useFetchModifierSubValueQuery(
    modifierValue?.id !== 0
      ? { modifierId: modifier, modifierValueId: modifierValue?.id }
      : skipToken,
    { refetchOnMountOrArgChange: true },
  );

  const onClose = () => {
    dispatch(
      setModiferSubViewVisible({
        modifierValue: {
          id: 0,
          name: '',
          salePrice: 0,
        },
        visible: false,
      }),
    );
  };

  const onDone = (selected: any) => {
    dispatch(setModifierValue({ ...modifierValue, subValue: selected }));
  };

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-fade">
      <div className="absolute bg-stone-100 p-4 rounded-lg w-[320px]">
        <div className="flex flex-col space-y-5">
          <div className="w-full text-center">
            <p className="font-medium uppercase">{modifierValue.name}</p>
          </div>
          <span className="text-sm text-gray-600">{STRINGS.selectOption}</span>
          {subValues?.map((modiSubValue: any) => {
            return (
              <ModifierValueItem
                key={modiSubValue?.id}
                label={modiSubValue?.name}
                onSelect={() => {
                  onDone(modiSubValue);
                }}
                price={modiSubValue?.salePrice}
                // selected={selected?.id === modiSubValue?.id}
              />
            );
          })}
          <div className="flex gap-4 justify-between">
            <button
              onClick={onClose}
              className="bg-red w-[50%] hover:shadow-sm text-white font-medium py-2 px-4 rounded"
              type="button"
            >
              {STRINGS.close}
            </button>
            {/* <button
              onClick={onDone}
              className="bg-primary w-[50%] hover:shadow-sm text-white font-medium py-2 px-4 rounded"
              type="button"
              disabled={selected === undefined}
            >
              {STRINGS.done}
            </button> */}
          </div>
        </div>
        <div
          className="cursor-pointer hover:shadow-sm absolute top-3 right-2 w-[30px]"
          onClick={onClose}
          aria-hidden
        >
          <img src={btnClose} alt="close-btn" />
        </div>
      </div>
    </div>
  );
}

export default ModifierSubvalueView;
