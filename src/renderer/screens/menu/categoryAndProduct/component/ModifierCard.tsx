import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { menuMasterSlaveApi } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import {
  changeProductModifiers,
  setEditedProductId,
} from 'renderer/screens/cart/cart.slice';
import { DecoratedPrice } from 'utils/helper';
import { getUniqueId } from 'renderer/utils/helper';
import { getModifierColorTheme } from 'renderer/utils/categoryColorTheme';
import { ModifierValueState } from '../../menu.slice';

function isQuantityGroup(name: string): boolean {
  const n = String(name ?? '').toLowerCase();
  return (
    (n.includes('additional') && n.includes('patt')) ||
    n.includes('additional patt') ||
    (n.includes('premium') && n.includes('topping'))
  );
}

/** Count how many times a value appears in a specific modifier group of a cart item. */
function countValueInCartItem(
  item: any,
  activeModifier: number,
  valId: number,
): number {
  const mod = (item?.modifiers ?? []).find(
    (m: any) => Number(m.id ?? m.modifierId) === Number(activeModifier),
  );
  return (mod?.modifersValues ?? []).filter(
    (v: any) => Number(v.id) === Number(valId) && v.parentId === 0,
  ).length;
}

/** Build updated modifiers array for a cart item with one value toggled. */
function toggleValueInItem(
  item: any,
  activeModifier: number,
  modifierValue: ModifierValueState,
  groupInfo: any,
): any[] {
  const mods: any[] = item?.modifiers ?? [];
  const idx = mods.findIndex(
    (m: any) => Number(m.id ?? m.modifierId) === Number(activeModifier),
  );

  if (idx >= 0) {
    const grp = mods[idx];
    const vals: any[] = grp.modifersValues ?? [];
    const exists = vals.some(
      (v: any) => Number(v.id) === Number(modifierValue.id) && v.parentId === 0,
    );
    const newVals = exists
      ? vals.filter(
          (v: any) =>
            !(Number(v.id) === Number(modifierValue.id) && v.parentId === 0),
        )
      : [...vals, modifierValue];
    return mods.map((m: any, i: number) =>
      i === idx
        ? {
            ...m,
            modifersValues: newVals,
            selectedCount: newVals.filter((v: any) => v.parentId === 0).length,
          }
        : m,
    );
  }
  return [
    ...mods,
    {
      id: activeModifier,
      modifierId: activeModifier,
      name: groupInfo?.name ?? '',
      compulsory: groupInfo?.compulsory ?? false,
      allowedSelection: groupInfo?.allowedSelection,
      modifersValues: [modifierValue],
      selectedCount: 1,
    },
  ];
}

/** Add one instance of a value to the cart item (for quantity modifiers). */
function addValueToItem(
  item: any,
  activeModifier: number,
  modifierValue: ModifierValueState,
  groupInfo: any,
): any[] {
  const mods: any[] = item?.modifiers ?? [];
  const idx = mods.findIndex(
    (m: any) => Number(m.id ?? m.modifierId) === Number(activeModifier),
  );
  if (idx >= 0) {
    const grp = mods[idx];
    const newVals = [...(grp.modifersValues ?? []), modifierValue];
    return mods.map((m: any, i: number) =>
      i === idx
        ? {
            ...m,
            modifersValues: newVals,
            selectedCount: newVals.filter((v: any) => v.parentId === 0).length,
          }
        : m,
    );
  }
  return [
    ...mods,
    {
      id: activeModifier,
      modifierId: activeModifier,
      name: groupInfo?.name ?? '',
      compulsory: groupInfo?.compulsory ?? false,
      allowedSelection: groupInfo?.allowedSelection,
      modifersValues: [modifierValue],
      selectedCount: 1,
    },
  ];
}

/** Remove one instance of a value from the cart item (for quantity modifiers). */
function removeOneValueFromItem(
  item: any,
  activeModifier: number,
  valId: number,
): any[] {
  const mods: any[] = item?.modifiers ?? [];
  return mods.map((m: any) => {
    if (Number(m.id ?? m.modifierId) !== Number(activeModifier)) return m;
    const vals: any[] = m.modifersValues ?? [];
    const lastIdx = vals.reduce(
      (acc: number, v: any, i: number) =>
        Number(v.id) === Number(valId) && v.parentId === 0 ? i : acc,
      -1,
    );
    if (lastIdx < 0) return m;
    const newVals = [...vals.slice(0, lastIdx), ...vals.slice(lastIdx + 1)];
    return {
      ...m,
      modifersValues: newVals,
      selectedCount: newVals.filter((v: any) => v.parentId === 0).length,
    };
  });
}

const EMPTY_VARIANT = {
  id: 0,
  name: '',
  salePrice: 0,
  taxId: 0,
  productDiscount: null,
  selection: {},
};

function effectivePriceForItem(
  item: any,
  activeModifier: number,
  baseSalePrice: number,
  modifierValueId: number,
  compulsoryValueIds?: number[],
): number {
  const mod = (item?.modifiers ?? []).find(
    (m: any) => Number(m.id ?? m.modifierId) === Number(activeModifier),
  );
  const existingVals: any[] = mod?.modifersValues ?? [];
  if (!compulsoryValueIds?.includes(modifierValueId)) return baseSalePrice;
  const alreadyAdded = existingVals.some(
    (v: any) => Number(v.id) === Number(modifierValueId),
  );
  return alreadyAdded ? baseSalePrice : 0;
}

// TODO: need to move this to the backend via a boolean check
/** Modifier groups that enforce single-selection (replacing the previous value on pick). */
const SINGLE_SELECT_MODIFIER_NAMES: string[] = [
  'choice of bottled juice drinks',
  'funnel cake flavor',
  'bun choice',
  'make it a combo',
  'upgrade drink options',
  // add more names here as needed
];

function isSingleSelectGroup(name: string): boolean {
  const n = String(name ?? '')
    .toLowerCase()
    .trim();
  return SINGLE_SELECT_MODIFIER_NAMES.includes(n);
}

function ModifierCard({ modifier }: { modifier: any }) {
  const dispatch = useAppDispatch();

  const modifiers = useAppSelector(
    (state) => state.menu.currentSelection.modifiers,
  );
  const activeModifier = useAppSelector((state) => state.menu.activeModifier);
  const groupInfo = modifiers[`${activeModifier}`];

  const editedId = useAppSelector((state) => state.cart.editedId);
  const selectedCartItemIds = useAppSelector(
    (state) => state.cart.selectedCartItemIds,
  );
  const cartItems = useAppSelector((state) => state.cart.cartItems) as any[];

  const product = useAppSelector(
    (state) => state.menu.currentSelection.product,
  );
  const storeTaxes = useAppSelector((state) => state.store.taxes);
  const { priceExclusiveTax } = useAppSelector(
    (state) => state.store.store.config,
  );
  const fullState = useAppSelector((state) => state);

  // Read compulsory IDs directly from RTK Query cache — no hook subscription, no extra API calls.
  const compulsoryValueIds: number[] = (() => {
    if (!product?.id) return [];
    const result = menuMasterSlaveApi.endpoints.fetchModifiersForSeeding.select(
      {
        productId: product.id,
        variantId: 0,
        compulsory: false,
      },
    )(fullState as any);
    const groups: any[] = Array.isArray(result.data) ? result.data : [];
    const group = groups.find((m: any) => m.id === activeModifier);
    return (
      group?.modifierValues
        ?.filter((v: any) => Number(v.isCompulsory) === 1)
        ?.map((v: any) => Number(v.modifierValueId ?? v.id)) ?? []
    );
  })();

  /** Read compulsory value IDs from RTK Query cache for a specific cart item's product. */
  const getCompulsoryIdsForItem = (item: any): number[] => {
    const selector =
      menuMasterSlaveApi.endpoints.fetchModifiersForSeeding.select({
        productId: item.id,
        variantId: 0,
        compulsory: false,
      });
    const result = selector(fullState as any);
    const groups: any[] = Array.isArray(result.data) ? result.data : [];
    const group = groups.find((m: any) => m.id === activeModifier);
    return (
      group?.modifierValues
        ?.filter((v: any) => Number(v.isCompulsory) === 1)
        ?.map((v: any) => Number(v.modifierValueId ?? v.id)) ?? []
    );
  };

  const modifierValueId: number = modifier?.modifierValueId ?? modifier?.id;
  const name: string = modifier?.name ?? '';
  const salePrice: number = Number(modifier?.salePrice ?? 0);
  const groupName: string = groupInfo?.name ?? '';
  const theme = getModifierColorTheme(groupName);
  const selBg = theme.isDefault ? '#1D4ED8' : theme.bg;

  const isMultiEdit = String(editedId ?? '').startsWith('multi_');
  const isSingleEdit = Boolean(editedId) && !isMultiEdit;

  const showQuantityControls =
    isQuantityGroup(groupName) && (isSingleEdit || isMultiEdit);

  // Single-edit: the specific cart item being edited.
  const editedItem = isSingleEdit
    ? cartItems.find((c: any) => c.internalId === editedId) ?? null
    : null;

  // Multi-edit: all selected cart items.
  const selectedItems = isMultiEdit
    ? selectedCartItemIds
        .map((id) => cartItems.find((c: any) => c.internalId === id))
        .filter(Boolean)
    : [];

  // Quantity: single-edit reads from cart item; multi-edit reads from first selected item.
  const firstSelectedItem =
    isMultiEdit && selectedItems.length > 0 ? selectedItems[0] : null;
  const quantity = editedItem
    ? countValueInCartItem(editedItem, activeModifier, modifierValueId)
    : firstSelectedItem
      ? countValueInCartItem(firstSelectedItem, activeModifier, modifierValueId)
      : 0;

  /** Base modifier value — price may be overridden to 0 for the first slot in a compulsory group. */
  const modifierValue: ModifierValueState = {
    id: modifierValueId,
    name,
    salePrice,
    parentId: 0,
  };

  /** Returns modifierValue with price adjusted for the free-first-slot rule of compulsory groups.
   *  In multi-edit each item uses its own product's compulsory IDs from the RTK Query cache. */
  const modifierValueFor = (item: any): ModifierValueState => {
    const ids = isMultiEdit
      ? getCompulsoryIdsForItem(item)
      : compulsoryValueIds;
    return {
      ...modifierValue,
      salePrice: effectivePriceForItem(
        item,
        activeModifier,
        salePrice,
        modifierValueId,
        ids,
      ),
    };
  };

  const modifierValueForQuantity = (item: any): ModifierValueState => {
    const ids = isMultiEdit
      ? getCompulsoryIdsForItem(item)
      : compulsoryValueIds;
    return {
      ...modifierValue,
      salePrice: effectivePriceForItem(
        item,
        activeModifier,
        salePrice,
        modifierValueId,
        ids,
      ),
    };
  };

  /** Dispatch changeProductModifiers for a single item and return the new internalId.
   *  In multi-edit (`keepId=true`) the item's internalId is preserved so the cart
   *  always looks up the right item regardless of modifier content. */
  const applyModsToItem = (
    item: any,
    updatedMods: any[],
    keepId = false,
  ): string => {
    const relevant = updatedMods.filter(
      (m: any) => (m.modifersValues?.length ?? 0) > 0,
    );
    const newInternalId = keepId
      ? item.internalId
      : relevant.length > 0
        ? `custom${getUniqueId(relevant)}_${item.id}`
        : `product_${item.id}`;
    dispatch(
      changeProductModifiers({
        internalId: item.internalId,
        newInternalId,
        modifiers: relevant,
        variant: item.variant ?? EMPTY_VARIANT,
        storeTaxes,
        name: item.name,
        exclusiveTax: priceExclusiveTax,
      }),
    );
    return newInternalId;
  };

  /** Single-edit: apply updated mods and update editedId. */
  const applyToCartItem = (updatedMods: any[]) => {
    if (!editedItem || !editedId) return;
    const newInternalId = applyModsToItem(editedItem, updatedMods);
    dispatch(setEditedProductId(newInternalId));
  };

  /** Multi-edit: apply a per-item modifier transform to ALL selected items.
   *  Return null from the callback to skip an item with no change.
   *  Items are looked up and updated by their own internalId (keepId=true). */
  const applyToAllSelected = (getUpdatedMods: (item: any) => any[] | null) => {
    const ids = [...selectedCartItemIds]; // snapshot before dispatches mutate the array
    ids.forEach((id) => {
      const item = cartItems.find((c: any) => c.internalId === id);
      if (!item) return;
      const updatedMods = getUpdatedMods(item);
      if (updatedMods === null) return;
      applyModsToItem(item, updatedMods, true);
    });
  };

  // Multi-edit visual state derived from actual cart data.
  const itemsWithValue = isMultiEdit
    ? selectedItems.filter(
        (item: any) =>
          countValueInCartItem(item, activeModifier, modifierValueId) > 0,
      ).length
    : 0;

  const allHaveValue =
    isMultiEdit &&
    selectedItems.length > 0 &&
    itemsWithValue === selectedItems.length;

  const isSingleSelected = isSingleEdit ? quantity > 0 : false;
  const showSelected = isMultiEdit ? allHaveValue : isSingleSelected;
  const showPartial = false;

  // ── Quantity card ─────────────────────────────────────────────────────────
  if (showQuantityControls) {
    // For multi-edit, atMax = true if ANY selected item is at max (most conservative).

    const onRemove = () => {
      if (isSingleEdit) {
        if (quantity > 0)
          applyToCartItem(
            removeOneValueFromItem(editedItem, activeModifier, modifierValueId),
          );
      } else {
        applyToAllSelected((item) => {
          const cnt = countValueInCartItem(
            item,
            activeModifier,
            modifierValueId,
          );
          return cnt > 0
            ? removeOneValueFromItem(item, activeModifier, modifierValueId)
            : null;
        });
      }
    };

    const onAdd = () => {
      if (isSingleEdit) {
        applyToCartItem(
          addValueToItem(
            editedItem,
            activeModifier,
            modifierValueForQuantity(editedItem),
            groupInfo,
          ),
        );
      } else {
        // If some items have none yet, add only to those (bring 0→1 first).
        // Once all have at least one, increment all that are below max.
        const someHaveNone = selectedItems.some(
          (item: any) =>
            countValueInCartItem(item, activeModifier, modifierValueId) === 0,
        );

        applyToAllSelected((item) => {
          const cnt = countValueInCartItem(
            item,
            activeModifier,
            modifierValueId,
          );
          if (someHaveNone) {
            return cnt === 0
              ? addValueToItem(
                  item,
                  activeModifier,
                  modifierValueForQuantity(item),
                  groupInfo,
                )
              : null;
          }
          return addValueToItem(
            item,
            activeModifier,
            modifierValueForQuantity(item),
            groupInfo,
          );
        });
      }
    };

    return (
      <div
        className="relative flex min-h-[88px] w-full select-none overflow-hidden rounded-lg border"
        style={{
          borderColor: showSelected ? selBg : `${selBg}55`,
          backgroundColor: `${selBg}18`,
        }}
      >
        <button
          type="button"
          onClick={onRemove}
          className="relative flex w-1/2 overflow-hidden active:brightness-90"
          style={{
            backgroundColor: showSelected ? `${selBg}25` : `${selBg}10`,
          }}
        >
          <span
            className="pointer-events-none absolute bottom-0 left-2 select-none font-black leading-none"
            style={{ fontSize: 48, color: selBg, opacity: 0.9 }}
          >
            −
          </span>
        </button>
        <button
          type="button"
          onClick={onAdd}
          className="relative flex w-1/2 overflow-hidden active:brightness-90 disabled:cursor-not-allowed"
          style={{ backgroundColor: `${selBg}30`, opacity: 1 }}
        >
          <span
            className="pointer-events-none absolute bottom-0 right-2 select-none font-black leading-none"
            style={{ fontSize: 48, color: selBg, opacity: 0.9 }}
          >
            +
          </span>
        </button>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-1 text-center">
          <span
            className="text-[14px] font-extrabold leading-tight line-clamp-3"
            style={{ color: '#1F2937' }}
          >
            {name}
          </span>
          {!isMultiEdit && quantity > 0 ? (
            <span
              className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold"
              style={{ backgroundColor: selBg, color: '#fff' }}
            >
              {quantity}
            </span>
          ) : salePrice > 0 ? (
            <span
              className="text-[14px] font-extrabold tabular-nums"
              style={{ color: selBg }}
            >
              +{DecoratedPrice(salePrice)}
            </span>
          ) : null}
        </div>
      </div>
    );
  }

  // ── Standard toggle card ──────────────────────────────────────────────────
  const onToggle = () => {
    if (isSingleEdit && editedItem) {
      if (isSingleSelectGroup(groupName)) {
        const mods: any[] = editedItem?.modifiers ?? [];
        const groupExists = mods.some(
          (m: any) => Number(m.id ?? m.modifierId) === Number(activeModifier),
        );

        if (groupExists) {
          const updatedMods = mods.map((m: any) => {
            if (Number(m.id ?? m.modifierId) !== Number(activeModifier))
              return m;

            const vals: any[] = m.modifersValues ?? [];
            const alreadySelected = vals.some(
              (v: any) =>
                Number(v.id) === Number(modifierValueId) && v.parentId === 0,
            );

            if (alreadySelected) {
              // Same value tapped again → deselect (clear the group).
              return { ...m, modifersValues: [], selectedCount: 0 };
            }

            // Different value tapped → replace with the new one.
            const val = modifierValueFor(editedItem);
            return { ...m, modifersValues: [val], selectedCount: 1 };
          });

          applyToCartItem(updatedMods);
          return;
        }
      }
      applyToCartItem(
        toggleValueInItem(
          editedItem,
          activeModifier,
          modifierValueFor(editedItem),
          groupInfo,
        ),
      );
    } else if (isMultiEdit) {
      // If all selected items already have this value, remove it from all.
      // Otherwise add it to any that are missing it.
      const shouldRemove = allHaveValue;
      applyToAllSelected((item) => {
        if (shouldRemove) {
          // All have it → remove from all.
          return removeOneValueFromItem(item, activeModifier, modifierValueId);
        }
        // Some/none have it → add to items that are missing it, skip items that already have it.
        const alreadyHas =
          countValueInCartItem(item, activeModifier, modifierValueId) > 0;
        if (alreadyHas) return null;
        return toggleValueInItem(
          item,
          activeModifier,
          modifierValueFor(item),
          groupInfo,
        );
      });
    }
  };

  return (
    <div
      onClick={onToggle}
      aria-hidden="true"
      className="relative flex min-h-[88px] w-full cursor-pointer select-none flex-col items-center justify-center gap-0.5 rounded-lg border px-2 py-2 text-center transition-all duration-150"
      style={
        showSelected
          ? {
              backgroundColor: selBg,
              borderColor: selBg,
              boxShadow: `0 0 0 3px ${selBg}33`,
            }
          : showPartial
            ? {
                backgroundColor: `${selBg}26`,
                borderColor: selBg,
                borderStyle: 'dashed',
              }
            : { backgroundColor: `${selBg}40`, borderColor: `${selBg}65` }
      }
    >
      {itemsWithValue > 0 && !allHaveValue && (
        <span
          className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold"
          style={{ backgroundColor: selBg, color: '#fff' }}
        >
          {itemsWithValue}
        </span>
      )}
      <span
        className="text-[16px] font-black leading-tight line-clamp-3"
        style={{ color: showSelected ? '#ffffff' : '#1F2937' }}
      >
        {name}
      </span>
      <span
        className="text-[10px] font-semibold tabular-nums"
        style={{
          color: showSelected ? 'rgba(255,255,255,0.85)' : selBg,
          visibility: salePrice > 0 ? 'visible' : 'hidden',
        }}
      >
        +{DecoratedPrice(salePrice)}
      </span>
    </div>
  );
}

export default ModifierCard;
