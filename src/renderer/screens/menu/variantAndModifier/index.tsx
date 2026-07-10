import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import VariantSelectionView from './component/VariantSelectionView';
import Modal from './component/ModifiersModal';
import {
  resetModifierState,
  resetProductState,
  resetVariantState,
  setModifierViewVisible,
  setProductConfigStep,
} from '../menu.slice';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  exitVariantFlowToQuickAccessMenu,
  readFromQuickAccessCustomize,
} from '../variantQuickAccessNavigation';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import CustomModifiersScreen from './customModifiers';
import { DecoratedPrice } from 'utils/helper';
import { setEditedProductId } from 'renderer/screens/cart/cart.slice';
import ModifierSidebar from '../categoryAndProduct/component/ModifiersSideBar';
import ModifierSelectionView from '../categoryAndProduct/component/ModifierSelectionView';
import { useMemo, useState } from 'react';
import { getPizzaSideFromParentName } from '../menu.helper';

type ModifierDisplayItem = {
  modifierName: string;
  valueName: string;
  subValueName?: string;
  price: number;
};

const MODIFIER_ORDER = ['sauce', 'cheese', 'vegetable'];

function modifierPriority(name: string): number {
  const n = name.toLowerCase();
  const idx = MODIFIER_ORDER.findIndex((k) => n.includes(k));
  return idx === -1 ? 99 : idx;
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

function stripSideFromValueName(name: string): string {
  if (!name) return '';
  return name
    .replace(/\s*[-–—]\s*full\s*$/i, '')
    .replace(/\s*[-–—]\s*left(?:\s+half)?\s*$/i, '')
    .replace(/\s*[-–—]\s*right(?:\s+half)?\s*$/i, '')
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

function sumSeededModifierPrices(
  modifiers: { [key: string]: any } | undefined,
) {
  return Object.values(modifiers || {}).reduce(
    (total: number, modifier: any) => {
      if (!modifier?.modifersValues) return total;
      return (
        total +
        modifier.modifersValues.reduce(
          (sum: number, value: any) => sum + (Number(value?.salePrice) || 0),
          0,
        )
      );
    },
    0,
  );
}

function groupModifiersBySide(modifiers: { [key: string]: any }): {
  left: ModifierDisplayItem[];
  right: ModifierDisplayItem[];
  full: ModifierDisplayItem[];
} {
  const left: ModifierDisplayItem[] = [];
  const right: ModifierDisplayItem[] = [];
  const full: ModifierDisplayItem[] = [];

  const getPrice = (v: any) => Number(v?.salePrice ?? v?.price ?? 0) || 0;

  Object.values(modifiers || {}).forEach((mod: any) => {
    const values = mod?.modifersValues || [];
    const parentValues = values.filter((v: any) => v.parentId === 0);

    parentValues.forEach((pv: any) => {
      const side = getPizzaSideFromParentName(pv.name);
      const subValues = values.filter(
        (v: any) => v.parentId === pv.id || v.parentId === pv.modifierValueId,
      );
      const subValueName =
        subValues.length > 0
          ? subValues.map((s: any) => s.name).join(', ')
          : undefined;
      const salePrice =
        getPrice(pv) +
        subValues.reduce((sum: number, s: any) => sum + getPrice(s), 0);
      const item: ModifierDisplayItem = {
        modifierName: mod.name || '',
        valueName: stripSideFromValueName(pv.name || ''),
        subValueName,
        price: salePrice,
      };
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

/** Compact one-line preview of seeded modifiers for the Toppings card. */
function buildModifiersPreviewSummary(
  modifiers: { [key: string]: any } | undefined,
) {
  const parts: string[] = [];
  Object.values(modifiers || {}).forEach((mod: any) => {
    const values = mod?.modifersValues || [];
    const parents = values.filter((v: any) => v.parentId === 0);
    parents.forEach((pv: any) => {
      const label = stripSideFromValueName(pv.name || '');
      const subs = values.filter(
        (v: any) => v.parentId === pv.id || v.parentId === pv.modifierValueId,
      );
      const subStr = subs
        .map((s: any) => s.name)
        .filter((n: string) => n && String(n).toLowerCase() !== 'regular')
        .join(', ');
      parts.push(subStr ? `${label} (${subStr})` : label);
    });
  });
  return parts.filter(Boolean).join(' · ');
}

function VariantAndModifier() {
  const [resetToDefaultModifiers, setResetToDefaultModifiers] = useState<
    (() => void) | null
  >(null);
  const [showClearConfirmModal, setShowClearConfirmModal] = useState(false);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { editedId, selectedCartItemIds, cartItems } = useAppSelector((state) => state.cart);
  const itemGroup = useAppSelector(
    (state) => state.menu.currentSelection.itemGroup,
  );
  const { currentSelection, productConfigStep } = useAppSelector(
    (state) => state.menu,
  );
  const product = currentSelection.product;
  const isCalzone = String(product?.name ?? '')
    .toLowerCase()
    .includes('calzone');

  const modifiersBySide = useMemo(
    () => groupModifiersBySide(currentSelection?.modifiers || {}),
    [currentSelection?.modifiers],
  );

  /** Include deals (`itemGroup.id === 0`) so variant + modifiers flow matches regular menu. */
  const showVariantStep =
    productConfigStep === 'variant' &&
    itemGroup?.id != null &&
    product.hasVariants;
  const isModifierSelectionLoading =
    Boolean(currentSelection?.product?.id) &&
    (Boolean(currentSelection?.product?.hasVariants) ||
      Boolean(currentSelection?.product?.hasModifiers) ||
      showVariantStep) &&
    Object.keys(currentSelection?.modifiers || {}).length === 0;

  /** Right panel: variant step uses larger text; modifiers stay compact. */
  const pd = {
    wrap: showVariantStep ? 'space-y-1.5' : 'space-y-1',
    h4: showVariantStep
      ? 'mb-1 text-[13px] font-bold text-gray-900 [@media(min-width:1400px)_and_(max-width:1700px)]:hidden'
      : 'mb-0.5 text-[12px] font-bold text-gray-900 [@media(min-width:1400px)_and_(max-width:1700px)]:hidden',
    body: showVariantStep
      ? 'min-w-0 flex-1 break-words text-[14px] font-bold leading-snug text-gray-900'
      : 'min-w-0 flex-1 break-words text-[13px] font-bold leading-snug text-gray-900',
    priceInline: showVariantStep
      ? 'shrink-0 whitespace-nowrap text-right text-[14px] font-bold tabular-nums leading-snug text-gray-900'
      : 'shrink-0 whitespace-nowrap text-right text-[13px] font-bold tabular-nums leading-snug text-gray-900',
    bodyMin: showVariantStep
      ? 'min-h-[16px] break-words text-[14px] font-bold leading-snug text-gray-900'
      : 'min-h-[16px] break-words text-[13px] font-bold leading-snug text-gray-900',
    modH: showVariantStep
      ? 'mb-0.5 text-[14px] font-semibold leading-tight text-gray-900'
      : 'mb-0.5 text-[14px] font-semibold leading-tight text-gray-900',
    modCol: showVariantStep
      ? 'text-[13px] font-semibold uppercase tracking-wider leading-tight text-gray-600'
      : 'text-[13px] font-semibold uppercase tracking-wider leading-tight text-gray-600',
    modRow: showVariantStep
      ? 'rounded bg-gray-100 px-1.5 py-1 text-[14px] font-normal leading-snug text-gray-900'
      : 'rounded bg-gray-100 px-1.5 py-1 text-[14px] font-normal leading-snug text-gray-900',
    modStrong: 'font-normal',
    modEmpty: showVariantStep
      ? 'text-[13px] font-normal text-gray-400'
      : 'text-[13px] font-normal text-gray-400',
  };

  const displayTotalPrice = useMemo(() => {
    const basePrice =
      currentSelection.variant?.salePrice ||
      currentSelection.product?.salePrice ||
      0;
    const discount =
      currentSelection.variant?.productDiscount?.discountedPrice ||
      currentSelection.product?.productDiscount?.discountedPrice ||
      null;
    const productPrice = discount !== null ? discount : basePrice;

    const modifierPrice = Object.values(
      currentSelection?.modifiers || {},
    ).reduce((total: number, modifier: any) => {
      if (!modifier?.modifersValues) return total;
      return (
        total +
        modifier.modifersValues?.reduce(
          (sum: number, value: any) => sum + (Number(value?.salePrice) || 0),
          0,
        )
      );
    }, 0);
    return DecoratedPrice(Math.max(0, productPrice + modifierPrice));
  }, [
    currentSelection.variant?.salePrice,
    currentSelection.variant?.productDiscount,
    currentSelection.variant?.id,
    currentSelection.product?.salePrice,
    currentSelection.product?.productDiscount,
    currentSelection?.modifiers,
  ]);

  const seededModifiersTotal = useMemo(
    () => sumSeededModifierPrices(currentSelection?.modifiers),
    [currentSelection?.modifiers],
  );

  const toppingsPreviewText = useMemo(
    () => buildModifiersPreviewSummary(currentSelection?.modifiers),
    [currentSelection?.modifiers],
  );

  const isMultiEdit = String(editedId ?? '').startsWith('multi_');

  const MULTI_EDIT_KEYWORDS = ['sauce', 'topping'];
  const matchesMultiEditGroup = (name: string) =>
    MULTI_EDIT_KEYWORDS.some((k) => String(name ?? '').toLowerCase().includes(k));

  /** Common sauce/topping modifier values across all selected cart items. */
  const multiEditCommonModifiers = useMemo(() => {
    if (!isMultiEdit || selectedCartItemIds.length === 0) return [];
    const selItems = selectedCartItemIds
      .map((id) => (cartItems as any[]).find((c: any) => c.internalId === id))
      .filter(Boolean);
    if (selItems.length === 0) return [];
    const firstItem = selItems[0];
    const result: Array<{ groupName: string; values: string[] }> = [];
    (firstItem.modifiers ?? []).forEach((mod: any) => {
      if (!matchesMultiEditGroup(mod?.name)) return;
      const parentVals: any[] = (mod.modifersValues ?? []).filter(
        (v: any) => v.parentId === 0,
      );
      const commonVals = parentVals
        .filter((val: any) =>
          selItems.every((item: any) =>
            (item.modifiers ?? []).some(
              (m: any) =>
                Number(m.id ?? m.modifierId) === Number(mod.id ?? mod.modifierId) &&
                (m.modifersValues ?? []).some(
                  (v: any) => Number(v.id) === Number(val.id) && v.parentId === 0,
                ),
            ),
          ),
        )
        .map((val: any) => String(val.name ?? ''));
      if (commonVals.length > 0) {
        result.push({ groupName: String(mod.name ?? ''), values: commonVals });
      }
    });
    return result;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMultiEdit, selectedCartItemIds, cartItems]);

  return (
    <div className="h-full bg-white">
      <div className="h-full overflow-hidden">
        <Modal
          onClose={() => {
            dispatch(setEditedProductId(null));
            dispatch(clearMultiEditValues());
            if (currentSelection.variant.id) {
              dispatch(setModifierViewVisible(false));
            } else {
              dispatch(resetProductState());
              dispatch(resetModifierState());
              dispatch(resetVariantState());
              if (readFromQuickAccessCustomize(location.state)) {
                exitVariantFlowToQuickAccessMenu(dispatch, navigate);
              } else {
                navigate(APP_ROUTES.menuFullPath);
              }
              dispatch(setModifierViewVisible(false));
            }
          }}
          showDualModal={true}
          embedded={true}
          variantSelectionLayout={showVariantStep}
          rightModalContent={
            <div className={pd.wrap}>
              <div>
                <div className="flex items-start justify-between gap-3">
                  <p className={pd.body}>{currentSelection.product.name}</p>
                  <p className={pd.priceInline}>
                    {isModifierSelectionLoading ? (
                      <span className="inline-block h-4 w-16 rounded bg-gray-300 animate-pulse" />
                    ) : (
                      displayTotalPrice
                    )}
                  </p>
                </div>
                {isMultiEdit && (
                  <p className="mt-0.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wide">
                    Editing {selectedCartItemIds.length} items
                  </p>
                )}
              </div>

              {/* ── Multi-edit: common sauce / topping modifiers ── */}
              {isMultiEdit && (
                <div className="pt-1">
                  <h4 className={pd.modH}>In All Items</h4>
                  {multiEditCommonModifiers.length === 0 ? (
                    <p className={pd.modEmpty}>No common sauce or topping selections</p>
                  ) : (
                    <div className="space-y-1.5">
                      {multiEditCommonModifiers.map((group) => (
                        <div key={group.groupName}>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-0.5">
                            {group.groupName}
                          </p>
                          <div className="space-y-0.5">
                            {group.values.map((val) => (
                              <div
                                key={val}
                                className="flex items-center gap-1.5 rounded-md bg-primary/10 px-2 py-1"
                              >
                                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary">
                                  <svg className="h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" stroke="#fff" strokeWidth={3}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                  </svg>
                                </span>
                                <span className="text-[13px] font-semibold text-gray-900">{val}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {!isMultiEdit && isModifierSelectionLoading && (
                <div className="pt-1">
                  <h4 className={pd.modH}>Selected Modifiers</h4>
                  <div className="space-y-1 animate-pulse">
                    <div className="space-y-0.5 border-b border-gray-300 pb-1">
                      <div className="h-3 rounded bg-gray-300 w-5/6 mx-auto" />
                      <div className="h-3 rounded bg-gray-300 w-3/4 mx-auto" />
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <div className="space-y-0.5 border-r border-gray-300 pr-1">
                        <p className={pd.modCol}>Left</p>
                        <div className="h-3 rounded bg-gray-300 w-11/12" />
                        <div className="h-3 rounded bg-gray-300 w-3/4" />
                      </div>
                      <div className="space-y-0.5 pl-1">
                        <p className={pd.modCol}>Right</p>
                        <div className="h-3 rounded bg-gray-300 w-11/12" />
                        <div className="h-3 rounded bg-gray-300 w-3/4" />
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {!isMultiEdit && (modifiersBySide.left.length > 0 ||
                modifiersBySide.right.length > 0 ||
                modifiersBySide.full.length > 0) && (
                <div className="pt-1">
                  <h4 className={pd.modH}>Selected Modifiers</h4>
                  <div className="space-y-0.5">
                    {modifiersBySide.full.length > 0 && (
                      <div
                        className={`space-y-0.5 ${
                          modifiersBySide.left.length > 0 ||
                          modifiersBySide.right.length > 0
                            ? 'border-b border-gray-600 pb-1'
                            : ''
                        }`}
                      >
                        <div className="space-y-0.5">
                          {modifiersBySide.full.map((item, i) => (
                            <div
                              key={`full-${i}`}
                              className={pd.modRow}
                            >
                              <span className={pd.modStrong}>
                                {item.valueName}
                              </span>
                              {getDisplaySubValue(item.subValueName) && (
                                <span className="font-normal text-gray-600">
                                  {' '}
                                  ({getDisplaySubValue(item.subValueName)})
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {/* Left | Right columns below */}
                    {(modifiersBySide.left.length > 0 ||
                      modifiersBySide.right.length > 0) && (
                      <div className="grid grid-cols-2 gap-1">
                        <div className="space-y-0.5 border-r border-gray-600 pr-1">
                          <p className={pd.modCol}>Left</p>
                          {modifiersBySide.left.length === 0 ? (
                            <p className={pd.modEmpty}>—</p>
                          ) : (
                            modifiersBySide.left.map((item, i) => (
                              <div key={`left-${i}`} className={pd.modRow}>
                                <span className={pd.modStrong}>
                                  {item.valueName}
                                </span>
                                {getDisplaySubValue(item.subValueName) && (
                                  <span className="font-normal text-gray-600">
                                    {' '}
                                    ({getDisplaySubValue(item.subValueName)})
                                  </span>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                        <div className="space-y-0.5 pl-1">
                          <p className={pd.modCol}>Right</p>
                          {modifiersBySide.right.length === 0 ? (
                            <p className={pd.modEmpty}>—</p>
                          ) : (
                            modifiersBySide.right.map((item, i) => (
                              <div key={`right-${i}`} className={pd.modRow}>
                                <span className={pd.modStrong}>
                                  {item.valueName}
                                </span>
                                {getDisplaySubValue(item.subValueName) && (
                                  <span className="font-normal text-gray-600">
                                    {' '}
                                    ({getDisplaySubValue(item.subValueName)})
                                  </span>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          }
        >
          <div className="flex h-full min-h-0 flex-col">
            <div className="min-h-0 flex-1 overflow-hidden">
              {showVariantStep ? (
                <CustomModifiersScreen
                  onRegisterResetToDefault={setResetToDefaultModifiers}
                  variantSection={<VariantSelectionView />}
                  showModifiersList={false}
                  toppingsSection={
                    <div className="mt-0.5 border-t border-gray-100 pt-1">
                      <div className="p-0.5">
                        <div className="mb-0.5 text-[12px] font-semibold uppercase tracking-wide text-amber-800">
                          Toppings
                        </div>
                        <div className="container mx-auto">
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                dispatch(setProductConfigStep('modifiers'))
                              }
                              className="flex w-full min-h-[88px] min-[1800px]:min-h-[118px] cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-orange-600 bg-gradient-to-br from-amber-400 via-orange-400 to-orange-500 p-1 shadow-md transition duration-300 min-[1800px]:p-1.5 min-[1800px]:lg:p-2 hover:border-orange-700 hover:from-amber-500 hover:via-orange-500 hover:to-orange-600 hover:shadow-lg active:brightness-95"
                            >
                              <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-1 px-0.5 py-0.5 text-center min-[1800px]:gap-1.5 min-[1800px]:py-1">
                                <span className="line-clamp-2 w-full break-words text-[12px] font-semibold leading-tight text-white drop-shadow-sm">
                                  {isModifierSelectionLoading ? (
                                    <span className="inline-block h-4 w-40 rounded bg-white/45 animate-pulse" />
                                  ) : (
                                    toppingsPreviewText ||
                                    'Choose toppings & modifiers'
                                  )}
                                </span>
                                <span className="text-[13px] font-semibold tabular-nums leading-tight text-amber-50">
                                  {isModifierSelectionLoading ? (
                                    <span className="inline-block h-4 w-14 rounded bg-white/45 animate-pulse" />
                                  ) : (
                                    DecoratedPrice(
                                      Math.max(0, seededModifiersTotal),
                                    )
                                  )}
                                </span>
                              </div>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  }
                />
              ) : (
                /* Modifier step: tabs row on top, values grid below */
                <div className="flex h-full min-h-0 flex-col">
                  <ModifierSidebar />
                  <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3">
                    <ModifierSelectionView />
                  </div>
                </div>
              )}
            </div>
          </div>
        </Modal>
      </div>
      {showClearConfirmModal ? (
        <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-2xl">
            <h3 className="text-lg font-bold text-gray-900">
              Reset selections?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">
              This will clear your current modifier and preference selections
              and restore default values.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowClearConfirmModal(false)}
                className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={() => {
                  resetToDefaultModifiers?.();
                  setShowClearConfirmModal(false);
                }}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700"
              >
                Yes, Reset
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default VariantAndModifier;
