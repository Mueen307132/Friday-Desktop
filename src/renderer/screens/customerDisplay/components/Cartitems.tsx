import { useAppSelector } from 'renderer/hooks/useRedux';
import { DecoratedPrice } from 'utils/helper';
import { ORDER_TYPE } from 'utils/types';
import { brandLogo } from 'utils/icons';

// ─── Types ───────────────────────────────────────────────────────────────────

const ORDER_TYPE_LABEL: Record<number, string> = {
  [ORDER_TYPE.Collection]: 'Takeaway',
  [ORDER_TYPE.Dining]: 'Dine In',
  [ORDER_TYPE.Delivery]: 'Delivery',
  [ORDER_TYPE.Pickup]: 'Pickup',
};

const ORDER_TYPE_STYLE: Record<number, { badge: string; dot: string }> = {
  [ORDER_TYPE.Collection]: {
    badge: 'bg-amber-500 text-white shadow-amber-200',
    dot: 'bg-amber-200',
  },
  [ORDER_TYPE.Dining]: {
    badge: 'bg-emerald-500 text-white shadow-emerald-200',
    dot: 'bg-emerald-200',
  },
  [ORDER_TYPE.Delivery]: {
    badge: 'bg-blue-600 text-white shadow-blue-200',
    dot: 'bg-blue-200',
  },
  [ORDER_TYPE.Pickup]: {
    badge: 'bg-violet-600 text-white shadow-violet-200',
    dot: 'bg-violet-200',
  },
};

const INDEX_COLORS = [
  'bg-blue-600 text-white',
  'bg-violet-600 text-white',
  'bg-rose-500 text-white',
  'bg-amber-500 text-white',
  'bg-emerald-500 text-white',
  'bg-cyan-500 text-white',
  'bg-pink-500 text-white',
  'bg-indigo-500 text-white',
];

// ─── Modifier helpers (mirrors CartBody logic) ────────────────────────────────

type ModItem = {
  modifierName: string;
  valueName: string;
  subValueName?: string;
  side: 'left' | 'right' | 'full';
  salePrice?: number;
  count: number;
};

function modPriority(name: string): number {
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

function sortMods(items: ModItem[]): ModItem[] {
  return [...items].sort((a, b) => {
    const p = modPriority(a.modifierName) - modPriority(b.modifierName);
    if (p !== 0) return p;
    const m = a.modifierName.localeCompare(b.modifierName);
    if (m !== 0) return m;
    return a.valueName.localeCompare(b.valueName);
  });
}

function stripSide(name: string): string {
  return (name || '')
    .replace(/\s*-\s*full\s*$/i, '')
    .replace(/\s*-\s*(left|right)\s*half\s*$/i, '')
    .replace(/\s+(full|left\s*half|right\s*half)\s*$/i, '')
    .trim();
}

function getSide(name: string): 'left' | 'right' | 'full' {
  const n = (name || '').toLowerCase();
  if (n.includes('no sauce')) return 'full';
  if (n.includes('left')) return 'left';
  if (n.includes('right')) return 'right';
  return 'full';
}

function flattenModifiers(modifiers: any): {
  left: ModItem[];
  right: ModItem[];
  full: ModItem[];
} {
  const left: ModItem[] = [],
    right: ModItem[] = [],
    full: ModItem[] = [];
  if (!modifiers) return { left, right, full };

  const mods: any[] = Array.isArray(modifiers)
    ? modifiers
    : Object.values(modifiers);

  const getPrice = (v: any) => Number(v?.salePrice ?? v?.price ?? 0) || 0;
  const getId = (v: any) => v?.id ?? v?.modifierValueId;
  const getName = (v: any) => v?.name ?? v?.modifierValueName ?? '';

  for (const mod of mods) {
    if (!mod) continue;
    const modName: string = mod.name ?? mod.modifierName ?? '';
    const values: any[] =
      mod.modifersValues ??
      mod.orderProductModifierValues ??
      (Array.isArray(mod.selection)
        ? mod.selection
        : Object.values(mod.selection ?? {})) ??
      [];

    const roots = values.filter((v) => (v?.parentId ?? 0) === 0);
    const grouped = new Map<string, { item: ModItem; side: 'left' | 'right' | 'full' }>();

    for (const rv of roots) {
      const rawName = getName(rv);
      const id = getId(rv);
      const side = getSide(rawName);
      const subs = values.filter(
        (s) => s.parentId === id || s.parentId === rv.id || s.parentId === rv.modifierValueId,
      );
      const subNames = subs
        .map((s) => getName(s))
        .filter((n) => n && n.toLowerCase() !== 'regular')
        .join(', ');
      const unitPrice = getPrice(rv) + subs.reduce((sum, s) => sum + getPrice(s), 0);
      const key = `${side}|${id}`;

      if (grouped.has(key)) {
        const entry = grouped.get(key)!;
        entry.item.count += 1;
        entry.item.salePrice = (entry.item.salePrice ?? 0) + unitPrice;
      } else {
        grouped.set(key, {
          item: {
            modifierName: modName,
            valueName: stripSide(rawName),
            subValueName: subNames || undefined,
            side,
            salePrice: unitPrice || undefined,
            count: 1,
          },
          side,
        });
      }
    }

    grouped.forEach(({ item, side }) => {
      if (side === 'left') left.push(item);
      else if (side === 'right') right.push(item);
      else full.push(item);
    });
  }

  return { left: sortMods(left), right: sortMods(right), full: sortMods(full) };
}

// ─── Modifier display component ───────────────────────────────────────────────

function SubChips({
  subValueName,
  chipCls,
}: {
  subValueName?: string;
  chipCls: string;
}) {
  const chips = (subValueName ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && s.toLowerCase() !== 'regular');
  if (chips.length === 0) return null;
  return (
    <>
      {chips.map((chip, i) => (
        <span
          key={i}
          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${chipCls}`}
        >
          {chip}
        </span>
      ))}
    </>
  );
}

function ModifierDisplay({
  modifiers,
  indent = true,
  totalCount = 1,
  discountMultiplier,
  discountFilter,
}: {
  modifiers: any;
  indent?: boolean;
  totalCount?: number;
  discountMultiplier?: number;
  discountFilter?: (modifierName: string) => boolean;
}) {
  const { left, right, full } = flattenModifiers(modifiers);
  const all = sortMods([...full, ...left, ...right]);
  if (all.length === 0) return null;

  const resolveMultiplier = (modifierName: string) =>
    discountMultiplier != null && (discountFilter == null || discountFilter(modifierName))
      ? discountMultiplier
      : null;

  return (
    <div className="mt-2">
      <div className="flex items-center flex-wrap gap-1.5 bg-gray-50 border-l-4 border-gray-300 rounded-r-lg px-3 py-1.5">
        {all.map((item, i) => {
          const rawPrice = item.salePrice != null && item.salePrice !== 0 ? item.salePrice * totalCount : null;
          const mult = resolveMultiplier(item.modifierName);
          const discountedPrice = rawPrice != null && mult != null ? rawPrice * mult : null;
          return (
            <span key={i} className="flex items-center gap-1 flex-wrap">
              <span className="text-[14px] font-extrabold text-gray-800">
                {item.valueName}
              </span>
              {item.count > 1 && (
                <span className="text-[13px] font-black text-blue-600">
                  ×{item.count}
                </span>
              )}
              <SubChips
                subValueName={item.subValueName}
                chipCls="bg-gray-200 text-gray-700"
              />
              {rawPrice != null && (
                discountedPrice != null ? (
                  <span className="flex items-center gap-0.5">
                    <span className="text-[12px] font-bold line-through text-red">
                      {DecoratedPrice(rawPrice)}
                    </span>
                    <span className="text-[13px] font-bold text-green-600">
                      {DecoratedPrice(discountedPrice)}
                    </span>
                  </span>
                ) : (
                  <span className="text-[13px] font-bold text-gray-500">
                    {DecoratedPrice(rawPrice)}
                  </span>
                )
              )}
              {i < all.length - 1 && <span className="text-gray-400">·</span>}
            </span>
          );
        })}
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

function CartItems() {
  const {
    mergedItems,
    orderType,
    subTotal,
    discount,
    tax,
    tip,
    totalWithTip,
    customDeliveryCharges,
  } = useAppSelector((state) => state.cart);

  const entries = Object.values(mergedItems ?? {});
  const typeStyle = ORDER_TYPE_STYLE[orderType] ?? {
    badge: 'bg-gray-500 text-white shadow-gray-200',
    dot: 'bg-gray-200',
  };
  const orderLabel = ORDER_TYPE_LABEL[orderType] ?? 'Order';
  const hasDiscount = discount > 0;
  const hasTip = tip > 0;
  const deliveryCharge =
    parseFloat(customDeliveryCharges?.toString() || '') || 0;
  const hasDeliveryCharge = deliveryCharge > 0;

  let rowIndex = 0;

  return (
    <div className="relative flex flex-col h-full min-h-0 bg-[#D6D8DC] overflow-hidden">
      {/* Brand watermark */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
        <img
          src={brandLogo}
          alt=""
          className="w-[55%] opacity-[0.04] select-none"
          style={{ filter: 'grayscale(1)' }}
        />
      </div>

      {/* Top accent bar */}
      <div className="relative z-10 h-1.5 shrink-0 bg-gradient-to-r from-blue-600 via-violet-500 to-pink-500" />

      {/* Column headers — sit directly above the list */}
      <div className="relative z-10 shrink-0 flex items-center mx-5 mt-5 mb-2 px-4">
        <span className="flex-1 text-sm font-black uppercase tracking-[0.18em] text-gray-500">
          Item
        </span>
        <span className="w-[14%] shrink-0 text-left text-sm font-black px-6 uppercase tracking-[0.18em] text-gray-500">
          Qty
        </span>
        <span className="w-[14%] text-center content-center text-sm font-black uppercase tracking-[0.18em] text-gray-500">
          Price
        </span>
      </div>

      {/* Items list */}
      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto px-5 pb-2 space-y-2">
        {entries.length > 0 ? (
          entries.map((entry: any) => {
            /* ── Deal row ── */
            if (entry.products) {
              const dealProducts: any[] = Object.values(entry.products);
              const dealIdx = rowIndex++;
              const indexColor = INDEX_COLORS[dealIdx % INDEX_COLORS.length];

              return (
                <div
                  key={entry.dealInternalId}
                  className="bg-white rounded-xl shadow-sm border border-amber-200 overflow-hidden"
                >
                  {/* Deal header row */}
                  <div className="flex items-center justify-between bg-amber-50 px-4 py-3 border-b border-amber-100">
                    <div className="flex items-center gap-2.5">
                      <div>
                        <span className="text-xs font-extrabold uppercase tracking-widest text-amber-500">
                          Deal
                        </span>
                        <p className="text-2xl font-black text-gray-900 leading-tight tracking-tight">
                          {entry.dealName}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-amber-500 text-white text-xl font-black shadow-sm shadow-amber-200">
                        {entry.totalCount ?? 1}
                      </span>
                      {entry.dealPrice != null && (
                        <span className="w-[14%] shrink-0 text-2xl font-black text-gray-900 tracking-tight">
                          {DecoratedPrice(
                            Number(entry.dealPrice) * (entry.totalCount ?? 1),
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Deal products */}
                  <div className="divide-y divide-gray-50 px-4">
                    {dealProducts.map((prod: any, pi: number) => (
                      <div key={prod.internalId ?? pi} className="py-2.5">
                        {/* Top row: dot | name | ×qty */}
                        <div className="flex items-center gap-2">
                          <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-amber-400" />
                          <p className="flex-1 text-sm font-extrabold text-gray-900 leading-snug">
                            {prod.name}
                          </p>
                          {prod.variantName && (
                            <span className="text-xs text-gray-500 font-bold">
                              {prod.variantName}
                            </span>
                          )}
                          <span className="w-[14%] text-sm font-extrabold text-gray-500">
                            ×{prod.quantity ?? 1}
                          </span>
                        </div>
                        {/* Modifiers below, full width */}
                        <ModifierDisplay
                          modifiers={prod.modifiers}
                          indent={false}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              );
            }

            /* ── Regular item row ── */
            const itemName = entry.name || entry.nameAr || 'Item';
            const itemPrice = entry.price ?? 0;
            const itemQty = entry.totalCount ?? entry.count ?? 1;
            const modsArray: any[] = Array.isArray(entry.modifiers)
              ? entry.modifiers
              : Object.values(entry.modifiers ?? {});
            const modsUnitPrice = modsArray.reduce((acc: number, mod: any) => {
              const vals: any[] = Array.isArray(mod.modifersValues)
                ? mod.modifersValues
                : Object.values(mod.modifersValues ?? {});
              return acc + vals.reduce((s: number, v: any) => s + Number(v.salePrice ?? v.price ?? 0), 0);
            }, 0);
            const lineTotal = (itemPrice - modsUnitPrice) * itemQty;
            const activeDiscount: any = (entry.discounts ?? []).find((d: any) => d.discount > 0) ?? null;
            const discountMultiplier = activeDiscount?.discountNature === 1 ? 1 - activeDiscount.natureValue / 100 : null;
            const isBurgerItem = entry?.itemGroup?.name?.toLowerCase().includes('burger') || entry?.itemGroupName?.toLowerCase().includes('burger');
            const baseDiscountMultiplier = isBurgerItem ? null : discountMultiplier;
            const modifierDiscountFilter = isBurgerItem ? (modName: string) => modName.toLowerCase().includes('patt') : undefined;
            const baseSalePrice = entry.salePrice ?? (itemPrice - modsUnitPrice);
            const idx = rowIndex++;
            const indexColor = INDEX_COLORS[idx % INDEX_COLORS.length];

            return (
              <div
                key={entry.internalId ?? entry.id ?? idx}
                className="bg-white rounded-xl shadow-sm border border-gray-100 px-4 py-4"
              >
                {/* Top row: name | qty | price */}
                <div className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-2xl font-black text-gray-900 leading-snug tracking-tight">
                      {itemName}
                    </p>
                    {entry.variant?.name && (
                      <p className="text-base text-gray-600 font-bold">
                        {entry.variant.name}
                      </p>
                    )}
                  </div>
                  <div className="w-[14%] shrink-0 flex justify-center">
                    <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-blue-600 text-white text-xl font-black shadow-sm shadow-blue-200">
                      {itemQty}
                    </span>
                  </div>
                  <div className="w-[14%] flex flex-wrap items-center justify-end gap-2">
                    {baseDiscountMultiplier != null ? (
                      <>
                        <span className="text-lg font-black line-through text-red tracking-tight">
                          {DecoratedPrice(baseSalePrice * itemQty)}
                        </span>
                        <span className="text-2xl font-black text-green-600 tracking-tight">
                          {DecoratedPrice(baseSalePrice * baseDiscountMultiplier * itemQty)}
                        </span>
                      </>
                    ) : (
                      <span className="text-2xl font-black text-gray-900 tracking-tight">
                        {DecoratedPrice(lineTotal)}
                      </span>
                    )}
                  </div>
                </div>
                <ModifierDisplay modifiers={entry.modifiers} totalCount={itemQty} discountMultiplier={discountMultiplier ?? undefined} discountFilter={modifierDiscountFilter} />
              </div>
            );
          })
        ) : (
          <div className="flex flex-col items-center justify-center h-48 gap-3">
            <div className="w-16 h-16 rounded-2xl bg-white border border-gray-200 shadow-sm flex items-center justify-center">
              <svg
                className="w-8 h-8 text-gray-300"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
            </div>
            <p className="text-gray-400 text-sm font-semibold">
              Waiting for items…
            </p>
          </div>
        )}
      </div>

      {/* Totals card */}
      <div className="relative z-10 shrink-0 mx-5 mb-5 mt-2">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-4 py-4 space-y-3">
            {[
              {
                label: 'Subtotal',
                value: DecoratedPrice(subTotal || 0),
                color: 'text-gray-500',
                priceColor: 'text-gray-800',
                show: true,
              },
              {
                label: 'Discount',
                value: `− ${DecoratedPrice(discount)}`,
                color: 'text-emerald-600',
                priceColor: 'text-emerald-600',
                show: hasDiscount,
              },
              {
                label: 'Tax',
                value: DecoratedPrice(tax),
                color: 'text-gray-500',
                priceColor: 'text-gray-800',
                show: tax > 0,
              },
              {
                label: 'Delivery',
                value: DecoratedPrice(deliveryCharge),
                color: 'text-gray-500',
                priceColor: 'text-gray-800',
                show: hasDeliveryCharge,
              },
              {
                label: 'Tip',
                value: DecoratedPrice(tip),
                color: 'text-gray-500',
                priceColor: 'text-gray-800',
                show: hasTip,
              },
            ]
              .filter((r) => r.show)
              .map(({ label, value, color, priceColor }) => (
                <div key={label} className="flex items-center">
                  <span className={`w-[86%] text-2xl font-black ${color}`}>
                    {label}
                  </span>
                  <span
                    className={`w-[14%] text-2xl font-black tabular-nums ${priceColor}`}
                  >
                    {value}
                  </span>
                </div>
              ))}
          </div>

          <div className="bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-4 flex items-center">
            <span className="w-[86%] text-2xl font-black text-white">
              Total
            </span>
            <span className="w-[14%] text-2xl font-black tabular-nums text-white">
              {DecoratedPrice(totalWithTip || 0)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CartItems;
