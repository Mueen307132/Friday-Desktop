/* eslint-disable import/no-cycle */
import { DecoratedPrice, GetVariantText } from 'utils/helper';
import { STRINGS } from 'utils/language/en';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { useContext, useState } from 'react';
import { StaticCartContext } from 'renderer/lib/context/StaticCartContext';
import { boolean } from 'yup';
import CartButton from './CartBtn';
import { ModifierState, ModifierValueState } from '../types';
import {
  clearCartItemSelection,
  setEditedProductId,
  toggleCartItemSelection,
} from '../cart.slice';
import {
  clearMultiEditValues,
  resetModifierState,
  resetProductState,
  seedDefaultModifiers,
  setCategory,
  setItemGroup,
  setMultiEditApplicableModifierNames,
  setProduct,
} from 'renderer/screens/menu/menu.slice';
import { menuMasterSlaveApi } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import DealView from './DealView';
import NotesModal from './NotesModal';
import {
  CartModifierExpandProvider,
  useCartModifierExpand,
} from './CartModifierExpandContext';

export function GridHeader({ options }: { options?: boolean }) {
  const expandCtx = useCartModifierExpand();

  return (
    <div className="relative flex items-center px-2 pb-1.5 pt-1 text-[11px] font-bold uppercase leading-tight tracking-wide xl:pb-2 xl:pt-1.5 xl:text-xs">
      <div className="flex min-h-[18px] min-w-0 flex-1 items-center justify-between gap-2 pr-1 xl:min-h-5">
        <span className="min-w-0 truncate">{STRINGS.cartGridItem}</span>
        {expandCtx && (
          <button
            type="button"
            role="switch"
            aria-checked={expandCtx.allModifierDetailsOpen}
            onClick={expandCtx.toggleAllModifierDetails}
            title={
              expandCtx.allModifierDetailsOpen
                ? 'Hide modifier details for all items'
                : 'Show modifier details for all items'
            }
            className={`relative h-[18px] w-[38px] shrink-0 cursor-pointer rounded-full p-[3px] shadow-inner transition-colors duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45 focus-visible:ring-offset-1 focus-visible:ring-offset-[#f3f4f6] xl:h-5 xl:w-[42px] ${
              expandCtx.allModifierDetailsOpen
                ? 'bg-primary'
                : 'bg-slate-400/90 hover:bg-slate-500/90'
            }`}
          >
            <span
              aria-hidden
              className={`pointer-events-none absolute top-[3px] left-[3px] block h-[12px] w-[12px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.22)] ring-1 ring-black/[0.06] transition-transform duration-200 ease-[cubic-bezier(0.4,0,0.2,1)] xl:h-[14px] xl:w-[14px] ${
                expandCtx.allModifierDetailsOpen
                  ? 'translate-x-[20px] xl:translate-x-[22px]'
                  : 'translate-x-0'
              }`}
            />
          </button>
        )}
      </div>
      <span className="flex min-h-[18px] w-[132px] items-center justify-center xl:min-h-5">
        {STRINGS.quntity}
      </span>
      <span className="flex min-h-[18px] w-[68px] items-center justify-end text-right xl:min-h-5">
        Price
      </span>
      {options && (
        <span className="flex min-h-[18px] w-5 items-center justify-end xl:min-h-5" />
      )}
    </div>
  );
}

function accumulateNameAndSalePrice(data: ModifierValueState[]): {
  id: number;
  name: string;
  salePrice: number;
}[] {
  const parentMap = new Map();
  // Iterate through the data
  data.forEach((item) => {
    if (item.parentId === 0) {
      // If it's a parent item
      parentMap.set(item.id, {
        // Initialize the entry in the map
        id: item.id,
        name: item.name,
        salePrice: item.salePrice,
      });
    } else {
      // If it's a child item
      const parent = parentMap.get(item.parentId); // Get the corresponding parent
      if (parent) {
        parent.name += ` (${item.name})`; // Concatenate the child name to parent name
        parent.salePrice += item.salePrice; // Accumulate the salePrice
      }
    }
  });

  // Convert the map values to an array of objects
  const result = Array.from(parentMap.values());
  return result;
}


function formatItems(data: any) {
  const optimizedModifiers = data?.map((modifier: any) => {
    // Group modifiers into base items and sub-values
    const groupedItems = (
      modifier?.modifersValues || modifier.orderProductModifierValues
    )?.reduce((acc: any, value: any) => {
      if (value.parentId === 0) {
        // Base item
        acc[value.id || value.modifierValueId] = {
          name: value.name || value.modifierValueName,
          basePrice: value.salePrice || value.price || 0,
          subValues: [],
          totalPrice: value.salePrice || value.price || 0,
        };
      } else {
        // Sub-value
        const parent = acc[value.parentId];
        if (parent) {
          parent.subValues.push({
            name: value.name || value.modifierValueName,
            price: value.salePrice || value.price || 0,
          });
          // Update total price
          parent.totalPrice += value.salePrice || value.price || 0;
        }
      }
      return acc;
    }, {});

    // Combine all grouped items into a single string and calculate total price
    const combinedName = Object.values(groupedItems)
      .map((item: any) => {
        const subNames = item.subValues.map((sub: any) => sub.name).join(', ');
        return `${item.name}${subNames ? ` (${subNames})` : ''}`;
      })
      .join(', ');

    const totalPrice = Object.values(groupedItems).reduce(
      (sum, item: any) => sum + item.totalPrice,
      0,
    );

    return {
      name: `${modifier.name || modifier.modifierName} - ${combinedName}`,
      id: data.id,
      price: totalPrice,
    };
  });
  return optimizedModifiers.flat() ?? [];
}

// Same layout as VariantAndModifier right panel: Left | Right columns + Full below, value names only
type ModifierDisplayItem = {
  modifierName: string;
  valueName: string;
  subValueName?: string;
  salePrice?: number;
  count: number;
};

function modifierPriority(name: string): number {
  const n = (name || '').toLowerCase();
  if (n.includes('upgrade combo')) return 0;
  if (n.includes('combo')) return 1;
  if (n.includes('additional')) return 2;
  if (n.includes('sauce')) return 3;
  if (n.includes('premium topping')) return 5;
  if (n.includes('topping')) return 4;
  if (n.includes('upgrade drink')) return 6;
  return 99;
}

function sortAndInjectNoCheese(
  items: ModifierDisplayItem[],
): ModifierDisplayItem[] {
  return [...items].sort((a, b) => {
    const p =
      modifierPriority(a.modifierName) - modifierPriority(b.modifierName);
    if (p !== 0) return p;
    const m = a.modifierName.localeCompare(b.modifierName);
    if (m !== 0) return m;
    return a.valueName.localeCompare(b.valueName);
  });
}

function getSideFromValueName(name: string): 'left' | 'right' | 'full' {
  if (!name) return 'full';
  const n = name.toLowerCase();
  if (n.includes('no sauce')) return 'full';
  if (n.includes('left')) return 'left';
  if (n.includes('right')) return 'right';
  return 'full';
}

function stripSideFromValueName(name: string): string {
  if (!name) return '';
  return name
    .replace(/\s*-\s*full\s*$/i, '')
    .replace(/\s*-\s*left\s*half\s*$/i, '')
    .replace(/\s*-\s*right\s*half\s*$/i, '')
    .replace(/\s+full\s*$/i, '')
    .replace(/\s+left\s*half\s*$/i, '')
    .replace(/\s+right\s*half\s*$/i, '')
    .trim();
}

function getDisplaySubValue(subValueName?: string): string | undefined {
  if (!subValueName) return undefined;
  const filtered = subValueName
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.toLowerCase() !== 'regular')
    .join(', ');
  return filtered || undefined;
}

function groupModifiersBySide(modifiers: ModifierState[] | any[]): {
  left: ModifierDisplayItem[];
  right: ModifierDisplayItem[];
  full: ModifierDisplayItem[];
} {
  const left: ModifierDisplayItem[] = [];
  const right: ModifierDisplayItem[] = [];
  const full: ModifierDisplayItem[] = [];

  const getPrice = (v: any) => Number(v?.salePrice ?? v?.price ?? 0) || 0;

  (modifiers || []).forEach((mod: any) => {
    const values = mod?.modifersValues || mod?.orderProductModifierValues || [];
    const parentValues = values.filter((v: any) => v.parentId === 0);
    const getId = (v: any) => v.id ?? v.modifierValueId;
    const getName = (v: any) => v.name ?? v.modifierValueName ?? '';

    // Group duplicate values (same id) so "Extra Patty ×3" shows instead of 3 rows.
    const grouped = new Map<
      string,
      { item: ModifierDisplayItem; side: 'left' | 'right' | 'full' }
    >();
    parentValues.forEach((pv: any) => {
      const side = getSideFromValueName(getName(pv));
      const parentId = getId(pv);
      const subValues = values.filter(
        (v: any) =>
          v.parentId === pv.id ||
          v.parentId === pv.modifierValueId ||
          v.parentId === parentId,
      );
      const subValueName =
        subValues.length > 0
          ? subValues.map((s: any) => getName(s)).join(', ')
          : undefined;
      const unitPrice =
        getPrice(pv) +
        subValues.reduce((sum: number, s: any) => sum + getPrice(s), 0);
      const key = `${side}|${parentId}`;
      if (grouped.has(key)) {
        const entry = grouped.get(key)!;
        entry.item.count += 1;
        entry.item.salePrice = (entry.item.salePrice ?? 0) + unitPrice;
      } else {
        grouped.set(key, {
          item: {
            modifierName: mod.name ?? mod.modifierName ?? '',
            valueName: stripSideFromValueName(getName(pv)),
            subValueName,
            salePrice: unitPrice || undefined,
            count: 1,
          },
          side,
        });
      }
    });
    grouped.forEach(({ item, side }) => {
      if (side === 'left') left.push(item);
      else if (side === 'right') right.push(item);
      else full.push(item);
    });
  });

  return {
    left: sortAndInjectNoCheese(left),
    right: sortAndInjectNoCheese(right),
    full: sortAndInjectNoCheese(full),
  };
}

function ModifierRow({ item, totalCount, discountMultiplier }: { item: ModifierDisplayItem; totalCount: number; discountMultiplier?: number }) {
  const price = item.salePrice != null && item.salePrice !== 0
    ? item.salePrice * totalCount
    : null;
  const discountedPrice = discountMultiplier != null && price != null ? price * discountMultiplier : null;
  return (
    <div className="flex items-center gap-1 text-xs xl:text-sm text-gray-700 bg-white rounded px-1.5 py-0.5 xl:px-2 xl:py-1">
      <span className="flex-1 min-w-0 font-medium break-words">
        {item.valueName}
        {item.count > 1 && (
          <span className="ml-1 font-bold text-primary">×{item.count}</span>
        )}
        {getDisplaySubValue(item.subValueName) && (
          <span className="text-gray-500"> ({getDisplaySubValue(item.subValueName)})</span>
        )}
      </span>
      {price != null && (
        discountedPrice != null ? (
          <div className="shrink-0 flex items-center gap-1">
            <span className="line-through text-red text-[10px] tabular-nums">{DecoratedPrice(price)}</span>
            <span className="tabular-nums text-right text-green-600">{DecoratedPrice(discountedPrice)}</span>
          </div>
        ) : (
          <span className="shrink-0 tabular-nums text-right">{DecoratedPrice(price)}</span>
        )
      )}
    </div>
  );
}

export function ModifierList({
  modifiers,
  totalCount = 1,
  discountMultiplier,
  discountFilter,
}: {
  modifiers: ModifierState[];
  totalCount?: number;
  discountMultiplier?: number;
  discountFilter?: (modifierName: string) => boolean;
}) {
  const { left, right, full } = groupModifiersBySide(modifiers || []);
  const hasAny = left.length > 0 || right.length > 0 || full.length > 0;

  if (!hasAny) return null;

  const resolveMultiplier = (modifierName: string) =>
    discountMultiplier != null && (discountFilter == null || discountFilter(modifierName))
      ? discountMultiplier
      : undefined;

  return (
    <div className="p-1.5 xl:p-2 space-y-2 xl:space-y-3">
      {full.length > 0 && (
        <div className={`space-y-1 ${left.length > 0 || right.length > 0 ? 'border-b border-gray-600 pb-2' : ''}`}>
          {full.map((item, i) => (
            <ModifierRow key={`full-${i}`} item={item} totalCount={totalCount} discountMultiplier={resolveMultiplier(item.modifierName)} />
          ))}
        </div>
      )}
      {(left.length > 0 || right.length > 0) && (
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1 border-r border-gray-600 pr-2">
            <p className="text-[11px] xl:text-xs font-medium text-gray-500 uppercase tracking-wider">Left</p>
            {left.length === 0
              ? <p className="text-[10px] xl:text-xs text-gray-400">-</p>
              : left.map((item, i) => <ModifierRow key={`left-${i}`} item={item} totalCount={totalCount} discountMultiplier={resolveMultiplier(item.modifierName)} />)
            }
          </div>
          <div className="space-y-1 pl-2">
            <p className="text-[11px] xl:text-xs font-medium text-gray-500 uppercase tracking-wider">Right</p>
            {right.length === 0
              ? <p className="text-[10px] xl:text-xs text-gray-400">-</p>
              : right.map((item, i) => <ModifierRow key={`right-${i}`} item={item} totalCount={totalCount} discountMultiplier={resolveMultiplier(item.modifierName)} />)
            }
          </div>
        </div>
      )}
    </div>
  );
}

function GridItem({
  product,
  prodId,
  customStatic = false,
}: {
  product: any;
  prodId: string;
  customStatic: boolean;
}) {
  const dispatch = useAppDispatch();
  const isStatic = useContext(StaticCartContext);
  const TotalPrice = product.price * product.totalCount;
  const [notesModal, setNotes] = useState(false);

  const expandCtx = useCartModifierExpand();
  const allModifierDetailsOpen = expandCtx?.allModifierDetailsOpen ?? true;
  const getDiscountedString = () => {
    if (product?.salePrice === 0 || product?.productDiscount === null)
      return '';
    return product?.productDiscount?.discountNature === 1
      ? `${product?.productDiscount?.natureValue}%`
      : `${DecoratedPrice(product?.productDiscount?.natureValue as string)}`;
  };
  const modsList: any[] = Array.isArray(product.modifiers)
    ? product.modifiers
    : Object.values(product.modifiers ?? {});
  const modifiersPrice = modsList.reduce((acc: number, modifier: any) => {
    const vals: any[] = Array.isArray(modifier.modifersValues)
      ? modifier.modifersValues
      : Object.values(modifier.modifersValues ?? {});
    return acc + vals.reduce((subAcc: number, value: any) => subAcc + (value.salePrice || 0), 0);
  }, 0);
  
  const DiscountedPrice = product.productDiscount
    ? product.productDiscount.productPrice -
      product.productDiscount.discountedPrice
    : 0;

  const activeDiscount: any = (product.discounts ?? []).find((d: any) => d.discount > 0) ?? null;
  const discountMultiplier = activeDiscount?.discountNature === 1 ? 1 - activeDiscount.natureValue / 100 : null;
  const isBurgerItem = product?.itemGroup?.name?.toLowerCase().includes('burger') || product?.itemGroupName?.toLowerCase().includes('burger');
  const baseDiscountMultiplier = isBurgerItem ? null : discountMultiplier;
  const modifierDiscountFilter = isBurgerItem ? (modName: string) => modName.toLowerCase().includes('patt') : undefined;

  const showModifierBlock =
    product.hasModifiers && !product.name.toLowerCase().includes('slice');

  const showModifiersList = showModifierBlock && allModifierDetailsOpen;

  const selectedCartItemIds = useAppSelector(
    (state) => state.cart.selectedCartItemIds,
  );
  const cartItemsList = useAppSelector(
    (state) => state.cart.cartItems,
  ) as any[];
  const showSelectCheckbox = showModifierBlock;
  const isSelected = selectedCartItemIds.includes(prodId);

  const onSelectForEdit = async () => {
    const isCurrentlySelected = selectedCartItemIds.includes(prodId);
    const newIds = isCurrentlySelected
      ? selectedCartItemIds.filter((id) => id !== prodId)
      : [...selectedCartItemIds, prodId];

    dispatch(toggleCartItemSelection(prodId));

    if (newIds.length === 0) {
      dispatch(clearMultiEditValues());
      dispatch(setEditedProductId(null));
      dispatch(setMultiEditApplicableModifierNames(null));
      dispatch(resetProductState());
      dispatch(resetModifierState());
      return;
    }

    const firstItem = cartItemsList.find(
      (c: any) => c.internalId === newIds[0],
    );
    if (!firstItem) return;

    dispatch(resetProductState());
    dispatch(resetModifierState());
    dispatch(
      setItemGroup({
        id: firstItem?.itemGroup?.id ?? firstItem?.itemGroupId ?? -1,
        name: firstItem?.itemGroup?.name ?? firstItem?.itemGroupName ?? '',
      }),
    );
    dispatch(setCategory(firstItem.category));
    dispatch(
      setProduct({
        id: firstItem.id,
        name: firstItem.name,
        salePrice: firstItem?.salePrice,
        taxId: firstItem?.taxId,
        hasModifiers: firstItem.hasModifiers,
        hasVariants: Boolean(firstItem.variant?.id),
        productDiscount: firstItem?.productDiscount,
        itemGroupName:
          firstItem?.itemGroup?.name ?? firstItem?.itemGroupName ?? '',
        itemGroupId: firstItem?.itemGroup?.id ?? firstItem?.itemGroupId ?? null,
      }),
    );
    const modsObj = (firstItem.modifiers ?? []).reduce((acc: any, m: any) => {
      acc[m.id] = m;
      return acc;
    }, {});
    dispatch(seedDefaultModifiers(modsObj));

    if (newIds.length === 1) {
      // Single item selected → use direct single-edit so ModifierCard writes changes to the cart item.
      dispatch(setEditedProductId(newIds[0]));
      dispatch(setMultiEditApplicableModifierNames(null));
      return;
    }

    // Multiple items selected → multi-edit path.
    dispatch(setEditedProductId(`multi_${newIds.join(',')}`));

    // Fetch applicable modifiers from backend for each unique product in the selection,
    // then store the intersection of group names so ModifiersSideBar can filter correctly.
    try {
      const uniqueProductIds = [
        ...new Set(
          newIds
            .map(
              (id) => cartItemsList.find((c: any) => c.internalId === id)?.id,
            )
            .filter(Boolean),
        ),
      ] as number[];

      const results = await Promise.all(
        uniqueProductIds.map((productId) =>
          dispatch(
            menuMasterSlaveApi.endpoints.fetchModifiersForSeeding.initiate({
              productId,
              variantId: 0,
              compulsory: false,
            }),
          ).unwrap(),
        ),
      );

      const nameSets = results.map(
        (data: any) =>
          new Set<string>(
            (Array.isArray(data) ? data : []).map((m: any) =>
              String(m?.name ?? '').toLowerCase(),
            ),
          ),
      );

      const intersection =
        nameSets.length === 0
          ? []
          : [...nameSets[0]].filter((name) =>
              nameSets.every((s) => s.has(name)),
            );

      dispatch(setMultiEditApplicableModifierNames(intersection));
    } catch {
      dispatch(setMultiEditApplicableModifierNames(null));
    }
  };

  return (
    <div
      className={`relative flex flex-col gap-1 rounded-md border p-1.5 xl:p-2 bg-white transition-colors ${
        isSelected ? 'border-primary ring-1 ring-primary/30' : 'border-gray-300'
      }`}
    >
      <div className="flex items-start gap-1">
        {showSelectCheckbox && (
          <button
            type="button"
            onClick={onSelectForEdit}
            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 transition-colors ${
              isSelected
                ? 'border-primary bg-primary text-white'
                : 'border-gray-300 bg-white'
            }`}
          >
            {isSelected && (
              <svg
                className="h-3 w-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={3}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            )}
          </button>
        )}
        <div className="relative min-w-0 flex-1">
          <div
            className="min-w-0"
            onClick={() => {
              setNotes(true);
            }}
          >
            <span className="block break-words text-sm font-bold xl:text-base">
              {product.name}
            </span>
            <span className="block break-words py-0 text-xs font-medium text-gray-900 xl:text-sm">
              {GetVariantText(product.variant)}
            </span>
            {product.unitOfMeasure && (
              <span className="block break-words py-0 text-xs font-medium text-gray-dark xl:text-sm">
                {product.customQty} ({product.unitOfMeasure})
              </span>
            )}
          </div>
        </div>
        <div className="w-[132px] flex-shrink-0 self-center text-center">
          {isStatic || customStatic === true ? (
            <span className="text-sm font-semibold xl:text-base">
              {product.totalCount}
            </span>
          ) : (
            <CartButton
              current={product?.totalCount}
              prodId={prodId}
              customQty={product.customQty}
              product={product}
            />
          )}
        </div>

        <div className={`${baseDiscountMultiplier != null ? 'w-[110px]' : 'w-[68px]'} flex-shrink-0 self-center text-right pr-1`}>
          {baseDiscountMultiplier != null ? (
            <div className="flex items-center justify-end gap-1 whitespace-nowrap">
              <span className="line-through text-red text-[10px] tabular-nums xl:text-xs">
                {DecoratedPrice(product.salePrice * product.totalCount)}
              </span>
              <span className="text-xs font-bold tabular-nums text-green-600 xl:text-sm">
                {DecoratedPrice(product.salePrice * baseDiscountMultiplier * product.totalCount)}
              </span>
            </div>
          ) : (
            <span className="text-xs font-bold tabular-nums xl:text-sm">
              {DecoratedPrice(TotalPrice - modifiersPrice * product.totalCount)}
            </span>
          )}
        </div>
      </div>
      {product.productDiscount && (
        <div className="mt-[-5px] flex w-full items-center gap-1 px-1.5 xl:px-2">
          <div className="flex min-w-0 flex-1 items-center gap-1">
            <svg
              className="h-3.5 w-3.5 shrink-0 text-gray-700 xl:h-[18px] xl:w-[18px]"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M18 3h-5.7a2 2 0 0 0-1.4.6L3.6 11a2 2 0 0 0 0 2.8l6.6 6.6a2 2 0 0 0 2.8 0l7.4-7.5a2 2 0 0 0 .6-1.4V6a3 3 0 0 0-3-3Zm-2.4 6.4a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z" />
            </svg>

            <span className="line-clamp-2 text-xs font-medium text-red xl:text-sm">
              {getDiscountedString()} ({product.productDiscount.name})
            </span>
          </div>
          <div className="w-[132px]" aria-hidden />
          <div className="w-[68px] text-right">
            <span className="text-xs text-red xl:text-sm">
              -{DecoratedPrice(DiscountedPrice, false)}
            </span>
          </div>
        </div>
      )}
      {product?.internalId?.includes('Loyalty') && (
        <div className="text-red font-bold">Redeemed with Loyalty</div>
      )}

      {product.notes && (
        <div className=" truncate text-xs font-semibold">
          {STRINGS.notes} :
          <span className=" truncate text-xs text-green-600">
            {product.notes}
          </span>
        </div>
      )}

      <div className="bg-gray-light">
        {showModifiersList && <ModifierList modifiers={product?.modifiers} totalCount={product.totalCount} discountMultiplier={discountMultiplier ?? undefined} discountFilter={modifierDiscountFilter} />}
      </div>
    </div>
  );
}

export function ItemsContainer({
  customStatic = false,
  useCDSLocale = false,
  itemsOverride,
}: {
  customStatic: boolean;
  useCDSLocale?: boolean;
  itemsOverride?: Array<{
    name?: string;
    nameAr?: string;
    totalCount?: number;
    price?: number;
    salePrice?: number;
  }>;
}) {
  const totalItemsStore = useAppSelector((state) => state.cart.totalItems);
  const ItemsStore = useAppSelector((state) => state.cart.mergedItems);
  const Items = itemsOverride
    ? itemsOverride.reduce((acc: any, p: any, idx: number) => {
        const key = `override-${idx}`;
        acc[key] = {
          id: key,
          name: p.name,
          nameAr: p.nameAr,
          totalCount: p.totalCount ?? 1,
          price: p.price ?? p.salePrice ?? 0,
          salePrice: p.price ?? p.salePrice ?? 0,
          productDiscount: null,
          hasModifiers: false,
          variant: null,
          internalId: '',
        };
        return acc;
      }, {})
    : ItemsStore;
  const totalItems = itemsOverride ? itemsOverride.length : totalItemsStore;

  if (totalItems === 0) {
    return (
      <div className="w-full text-center py-10">
        <span className="text-base xl:text-lg font-bold text-gray-dark">
          {useCDSLocale && 'NO ITEMS IN CART'}
        </span>
      </div>
    );
  }

  const keys = Object.keys(Items);

  return (
    <div className="flex flex-col gap-2 pb-2 pt-0">
      {Object.values(Items).map((product: any, index) => {
        return (
          <div>
            {!product.dealName ? (
              <GridItem
                product={product}
                key={product?.id}
                prodId={keys[index]}
                customStatic={customStatic}
              />
            ) : (
              <DealView
                deal={product}
                key={product?.id}
                customStatic={customStatic}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function CartBody({ customStatic = false }: { customStatic?: boolean }) {
  const isStatic = useContext(StaticCartContext);

  return (
    <CartModifierExpandProvider>
      <div className="px-2 pb-1.5 pt-1 xl:px-3 xl:pb-2 xl:pt-1.5">
        <div>
          <GridHeader />
          <ItemsContainer customStatic={customStatic} />
        </div>
      </div>
    </CartModifierExpandProvider>
  );
}

export default CartBody;

CartBody.defaultProps = { customStatic: boolean };
CartBody.defaultProps = { customStatic: boolean };
