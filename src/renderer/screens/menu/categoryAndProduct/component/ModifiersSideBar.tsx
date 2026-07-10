import { useEffect, useMemo, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { useFetchModifiersForSeedingQuery } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import { getModifierColorTheme } from 'renderer/utils/categoryColorTheme';
import NotesModal from 'renderer/screens/cart/component/NotesModal';
import { updateProductNotes } from 'renderer/screens/cart/cart.slice';
import {
  ModifierState,
  seedModifiersInState,
  setModifier,
  setSelectionNotes,
} from '../../menu.slice';
import { STRINGS } from 'utils/language/en';

const COMBO_MODIFIER_NAME = 'make it a combo';
const COMBO_DEPENDENT_MODIFIERS = ['upgrade drink options'];

function ModifierSidebar() {
  const dispatch = useAppDispatch();
  const product = useAppSelector(
    (state) => state.menu.currentSelection.product,
  );
  const itemGroup = useAppSelector(
    (state) => state.menu.currentSelection.itemGroup,
  );

  const selectionNotes = useAppSelector(
    (state) => state.menu.currentSelection.notes,
  );

  const { priceExclusiveTax } = useAppSelector(
    (state) => state.store.store.config,
  );
  const activeModifier = useAppSelector((state) => state.menu.activeModifier);
  // const existingModifiers = useAppSelector(
  //   (state) => state.menu.currentSelection.modifiers,
  // );
  const editedProduct = useAppSelector((state) =>
    state.cart.cartItems.find((c) => c.internalId === state.cart.editedId),
  );
  const existingModifiers = editedProduct?.modifiers ?? [];
  const editedId = useAppSelector((state) => state.cart.editedId);
  const selectedCartItemIds = useAppSelector(
    (state) => state.cart.selectedCartItemIds,
  );
  const cartItems = useAppSelector((state) => state.cart.cartItems) as any[];

  const multiEditApplicableModifierNames = useAppSelector(
    (state) => state.menu.multiEditApplicableModifierNames,
  );

  const [notesModal, setNotesModal] = useState(false);

  const isMultiEdit = String(editedId ?? '').startsWith('multi_');

  const notesTargetProducts = useMemo(() => {
    if (isMultiEdit) {
      return selectedCartItemIds
        .map((id) => cartItems.find((c: any) => c.internalId === id))
        .filter(Boolean);
    }
    if (!editedId) return [];
    const item = cartItems.find((c: any) => c.internalId === editedId);
    return item ? [item] : [];
  }, [isMultiEdit, selectedCartItemIds, cartItems, editedId]);

  const handleSaveNote = (note: string) => {
    if (notesTargetProducts.length > 0) {
      notesTargetProducts.forEach((target: any) => {
        dispatch(
          updateProductNotes({
            internalId: target.internalId,
            notes: note,
            exclusiveTax: priceExclusiveTax,
          }),
        );
      });
    } else {
      dispatch(setSelectionNotes(note));
    }
  };

  const notesModalProduct =
    notesTargetProducts[0] ??
    (product?.id ? { ...product, notes: selectionNotes } : undefined);

  const { data: seedingData } = useFetchModifiersForSeedingQuery(
    product?.id
      ? { productId: product.id, variantId: 0, compulsory: false }
      : skipToken,
    { refetchOnMountOrArgChange: true },
  );

  const isBurgersGroup = useMemo(() => {
    const groupName = String(
      product?.itemGroupName ?? itemGroup?.name ?? '',
    ).toLowerCase();
    return groupName === 'burgers' || groupName.includes('burger');
  }, [product?.itemGroupName, itemGroup?.name]);

  // Resolve the active cart item being edited (single or multi).
  const activeEditItems = useMemo(() => {
    if (isMultiEdit) {
      return selectedCartItemIds
        .map((id) => cartItems.find((c: any) => c.internalId === id))
        .filter(Boolean);
    }
    if (editedId) {
      const item = cartItems.find((c: any) => c.internalId === editedId);
      return item ? [item] : [];
    }
    return [];
  }, [isMultiEdit, editedId, selectedCartItemIds, cartItems]);

  // "Make it a Combo" is considered active if ANY of the active items has at least one value selected in that group.
  const hasCombo = useMemo(() => {
    if (!isBurgersGroup) return false;
    return activeEditItems.some((item: any) =>
      (item?.modifiers ?? []).some(
        (m: any) =>
          String(m.name ?? '').toLowerCase() === COMBO_MODIFIER_NAME &&
          (m.modifersValues ?? []).some((v: any) => v.parentId === 0),
      ),
    );
  }, [activeEditItems, isBurgersGroup]);

  const allModifiers: any[] = useMemo(
    () => (Array.isArray(seedingData) ? seedingData : []),
    [seedingData],
  );

  /**
   * Modifier groups visible in the sidebar.
   * Multi-edit: filtered by the backend-computed intersection stored in Redux.
   * Single edit / fresh: all groups from the fetched seeding data.
   */
  // const modifiersData = useMemo(() => {
  //   if (!isMultiEdit || multiEditApplicableModifierNames === null)
  //     return allModifiers;
  //   const nameSet = new Set(multiEditApplicableModifierNames);
  //   return allModifiers.filter((mod: any) =>
  //     nameSet.has(String(mod?.name ?? '').toLowerCase()),
  //   );
  // }, [allModifiers, isMultiEdit, multiEditApplicableModifierNames]);

  const modifiersData = useMemo(() => {
    let mods =
      !isMultiEdit || multiEditApplicableModifierNames === null
        ? allModifiers
        : (() => {
            const nameSet = new Set(multiEditApplicableModifierNames);
            return allModifiers.filter((mod: any) =>
              nameSet.has(String(mod?.name ?? '').toLowerCase()),
            );
          })();

    // Burgers-specific: hide combo-dependent modifiers until "Make it a Combo" is selected.
    if (isBurgersGroup) {
      mods = mods.filter((mod: any) => {
        const name = String(mod?.name ?? '').toLowerCase();
        if (COMBO_DEPENDENT_MODIFIERS.includes(name)) return hasCombo;
        return true;
      });

      // Move Bun Choice to the first position
      mods = [
        ...mods.filter(
          (mod: any) => String(mod?.name ?? '').toLowerCase() === 'bun choice',
        ),
        ...mods.filter(
          (mod: any) => String(mod?.name ?? '').toLowerCase() !== 'bun choice',
        ),
      ];
    }

    return mods;
  }, [
    allModifiers,
    isMultiEdit,
    multiEditApplicableModifierNames,
    isBurgersGroup,
    hasCombo,
  ]);

  if (!product.hasModifiers) return <div />;
  if (modifiersData.length === 0) return <div />;

  useEffect(() => {
    if (allModifiers.length === 0) return;
    allModifiers.forEach((modi: any) => {
      if (existingModifiers[`${modi?.id}`]?.name) return;
      const modifier: ModifierState = {
        id: modi?.id,
        modifierId: modi?.id,
        name: modi?.name,
        compulsory: modi?.compulsory,
        allowedSelection: modi?.maxSelectionAllowed,
      };
      dispatch(seedModifiersInState(modifier));
    });
    dispatch(setModifier(modifiersData[0]?.id ?? allModifiers[0]?.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedingData, isMultiEdit, multiEditApplicableModifierNames]);

  // Re-select first modifier whenever activeModifier resets to 0 (e.g. after cart reset).
  useEffect(() => {
    if (activeModifier || modifiersData.length === 0) return;
    dispatch(setModifier(modifiersData[0]?.id));
  }, [activeModifier, modifiersData, dispatch]);

  return (
    <div className="flex gap-2 overflow-x-auto px-3 py-2.5 shrink-0 bg-[#F3F4F6] border-b border-gray-200">
      {modifiersData.map((modifier: any) => {
        const isActive = activeModifier === modifier?.id;
        const theme = getModifierColorTheme(modifier?.name ?? '');
        const accentColor = theme.isDefault ? '#1D4ED8' : theme.bg;
        const selectedCount = isMultiEdit
          ? 0
          : existingModifiers?.filter((mod: any) => mod.id === modifier?.id)[0]
              ?.modifersValues?.length ?? 0;
        return (
          <button
            key={modifier.id}
            type="button"
            onClick={() => dispatch(setModifier(modifier?.id))}
            className="flex shrink-0 min-w-[100px] flex-col items-center justify-center gap-1 rounded-xl px-3 py-2.5 text-[14px] font-bold leading-tight transition-all duration-150 select-none"
            style={
              isActive
                ? {
                    backgroundColor: accentColor,
                    color: '#fff',
                    boxShadow: `0 4px 12px ${accentColor}55, 0 0 0 2px ${accentColor}44`,
                  }
                : {
                    backgroundColor: `${accentColor}26`,
                    color: '#1F2937',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                  }
            }
          >
            <span className="line-clamp-1">{modifier?.name}</span>
            {selectedCount > 0 && (
              <span
                className="flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[11px] font-bold"
                style={
                  isActive
                    ? {
                        backgroundColor: 'rgba(255,255,255,0.25)',
                        color: '#fff',
                      }
                    : { backgroundColor: accentColor, color: '#fff' }
                }
              >
                {selectedCount}
              </span>
            )}
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => setNotesModal(true)}
        className="bg-primary text-white flex shrink-0 min-w-[100px] flex-col items-center justify-center gap-1 rounded-xl px-4 py-2.5 text-[16px] font-bold leading-tight transition-all duration-150 select-none"
      >
        {STRINGS.addNotes}
      </button>

      {notesModal && notesModalProduct && (
        <NotesModal
          onCloseModal={() => {
            setNotesModal(false);
          }}
          product={notesModalProduct}
          products={isMultiEdit ? notesTargetProducts : undefined}
          onSaveNote={handleSaveNote}
        />
      )}
    </div>
  );
}

export default ModifierSidebar;
