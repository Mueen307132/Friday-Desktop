/* eslint-disable guard-for-in */
/* eslint-disable no-restricted-syntax */
/* eslint-disable no-unsafe-optional-chaining */
import { segregateDataByVariantName } from 'renderer/hooks/useFetchVariants';
import { CartItemState } from 'renderer/screens/cart/types';
import {
  PRODUCT_WITH_DISCOUNT,
  VARIANT,
  VARIANT_WITH_VALUES,
} from 'utils/types';

export const isArrayTrue = (arr: boolean[]) => {
  // eslint-disable-next-line no-plusplus
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] !== true) {
      return false;
    }
  }
  return true;
};

export const getValidVariant = (
  selection: {
    [key: string]: { id: number; originalValueId: number; name: string };
  },
  variants: VARIANT_WITH_VALUES[],
): VARIANT | null => {
  const validVariant = variants.filter((variant) => {
    const filteredList = variant.variantValues.map((variantValue) => {
      return Object.values(selection).some(
        (variantObj: { originalValueId: number }) =>
          variantObj?.originalValueId === variantValue?.originalValueId,
      );
    });

    if (isArrayTrue(filteredList)) {
      return variant;
    }
    return null;
  });
  return validVariant.length > 0 ? validVariant[0] : null;
};

export const filterVariants = (
  selected: any,
  variant: any,
  data: any,
  variantOption: any,
) => {
  const dummy = data?.filter((item: any) => {
    const test1 = Object.keys(variant)?.map((valItem: any) => {
      const test = item?.variantValues?.some((val: any) => {
        return val?.originalValueId === variant[valItem]?.originalValueId;
      });

      return test;
    });
    return !test1.includes(false) && item;
  });
  const midOptions = segregateDataByVariantName(dummy);
  const index = variantOption?.findIndex((item: any) => {
    return item.title === selected?.title;
  });

  const midIndex = midOptions?.findIndex((item: any) => {
    return item.title === selected?.title;
  });

  variantOption?.splice(
    index + 1,
    variantOption?.length - index,
    ...midOptions?.slice(midIndex + 1),
  );

  return variantOption;
};
export const removeValuesAfterKey = (obj: any, keyToRemove: string) => {
  const newObj: {
    [id: string]: {
      id: number;
      name: string;
      originalValueId: number;
      variantValueId: number;
    };
  } = {};
  let keyFound = false;

  for (const key in obj) {
    if (key === keyToRemove) {
      newObj[key] = obj[key];
      keyFound = true;
    }
    if (keyFound) {
      // eslint-disable-next-line no-continue
      continue;
    }

    newObj[key] = obj[key];
  }
  return newObj;
};

/**
 * Pick ProductVariant row for deals: first row whose id is in `dealAllowedVariantIds`
 * (catalog order), otherwise the first row in `data`.
 */
function pickDealVariantRow(
  data: any[] | undefined,
  dealAllowedVariantIds?: number[],
): any | null {
  if (!Array.isArray(data) || data.length === 0) return null;
  if (dealAllowedVariantIds?.length) {
    const allow = new Set(dealAllowedVariantIds.map(Number));
    const row = data.find((r: any) => allow.has(Number(r?.id)));
    if (row) return row;
  }
  return data[0];
}

/**
 * Build default variant selection for deal flows. Supports multiple ProductVariant rows:
 * picks the first applicable row and merges all variantValues into `selection`.
 */
export const getVariant = (
  data: any,
  product: any,
  dealAllowedVariantIds?: number[],
) => {
  const row = pickDealVariantRow(data, dealAllowedVariantIds);
  if (!row) return {};

  const selection: Record<number, any> = {};
  row.variantValues?.forEach(
    ({
      id,
      originalValueId,
      name,
      variantValueId,
      variantName,
      originalValueName,
    }: any) => {
      selection[variantValueId] = {
        id,
        originalValueId,
        name,
        variantValueId,
        originalValueName: originalValueName ?? variantName,
      };
    },
  );

  return {
    id: row.id,
    productDiscount: null,
    name: row.name,
    salePrice: product.salePrice,
    hasModifiers: row.hasModifiers,
    selection,
  };
};

export const findHighestCountProduct = (products: any, dealInternalId: any) => {
  return products
    .filter((product: any) => {
      return product.dealInternalId === dealInternalId;
    }) // Filter by internalId
    .reduce(
      (maxProduct: any, currentProduct: any) =>
        (currentProduct.dealCount ?? 0) > (maxProduct?.dealCount ?? 0)
          ? currentProduct
          : maxProduct,
      null,
    );
};

/**
 * Deal option step where extra paid toppings get N free (e.g. "LARGE GOURMET 2 TOPPING PIZZA",
 * "Choose 2 - Topping"). Matches hyphen form, "2 TOPPING", or the word TOPPING(S).
 */
export function isDealToppingOptionLabel(optionLabel?: string | null): boolean {
  if (!optionLabel || typeof optionLabel !== 'string') return false;
  const s = optionLabel.trim();
  if (/[-–—]\s*Topping/i.test(s)) return true;
  if (/\b\d+\s*TOPPINGS?\b/i.test(s)) return true;
  if (/\bTOPPINGS?\b/i.test(s)) return true;
  return false;
}

/** Parses free topping count from labels like "… 2 TOPPING …" / "2 TOPPINGS". */
export function parseDealToppingFreeCountFromLabel(
  optionLabel?: string | null,
): number | null {
  if (!optionLabel || typeof optionLabel !== 'string') return null;
  const m = optionLabel.match(/\b(\d+)\s*TOPPINGS?\b/i);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Base pizza layers (cheese + sauce naming). */
export function isCheeseOrSaucesModifierName(name?: string | null): boolean {
  const n = (name || '').toLowerCase();
  return (
    n.includes('cheese') ||
    n.includes('mozzarella') ||
    n.includes('sauce') ||
    n.includes('marinara')
  );
}

/** Modifier group: cheese layer (excludes sauce-only groups). */
export function isCheeseLayerGroup(modifierGroupName?: string | null): boolean {
  const n = (modifierGroupName || '').toLowerCase();
  if (n.includes('sauce') || n.includes('marinara')) return false;
  return n.includes('cheese') || n.includes('mozzarella');
}

/**
 * Modifier group: sauce layer (same structural free / half rules as cheese in `recomputePizzaModifierPricesInState`).
 * `isCheeseLayerGroup` returns false when the name suggests sauce/marinara, so combined labels still resolve here.
 */
export function isSauceLayerGroup(modifierGroupName?: string | null): boolean {
  const n = (modifierGroupName || '').toLowerCase();
  return (
    n.includes('sauce') ||
    n.includes('marinara') ||
    n.includes('pesto') ||
    n.includes('alfredo')
  );
}

function getGroupCompulsoryCount(mod: any, modName: string): number {
  const cc = mod?.compulsoryCount;
  if (typeof cc === 'number' && cc >= 0) return cc;
  if (isCheeseOrSaucesModifierName(modName)) return 1;
  return 0;
}

function listPriceFor(val: any): number {
  const o = val?.originalSalePrice;
  if (o != null && o !== '' && Number.isFinite(Number(o))) return Number(o);
  return Number(val?.salePrice ?? 0) || 0;
}

/** Catalog price already $0 — do not consume deal pools, structural cheese/sauce slots, or half-pairing counts. */
function isCatalogZeroListParent(parent: any): boolean {
  return listPriceFor(parent) <= 0;
}

/**
 * Half vs whole from the parent row label (e.g. "… - Left Half", "… - Left", "… Full").
 * Aligns with `groupModifiersBySide`, seeding regex, and modifier display.
 * Uses word boundaries so substrings like "leftover" / "bright" do not flip sides.
 */
export function getPizzaSideFromParentName(
  name?: string | null,
): 'left' | 'right' | 'full' {
  if (!name) return 'full';
  const n = String(name).toLowerCase();
  if (n.includes('no sauce')) return 'full';

  if (/\bleft\s*-?\s*half\b/.test(n)) return 'left';
  if (/\bright\s*-?\s*half\b/.test(n)) return 'right';

  if (/[-–—]\s*left(?:\s+half)?\b/.test(n)) return 'left';
  if (/[-–—]\s*right(?:\s+half)?\b/.test(n)) return 'right';

  if (/\bleft\b/.test(n)) return 'left';
  if (/\bright\b/.test(n)) return 'right';

  return 'full';
}

/** UI / variant `side` strings used by pizza modifier editor and API seeds. */
export function getPizzaHalfUiSideFromParentName(
  name?: string | null,
): 'Left Half' | 'Right Half' | 'Full' {
  const s = getPizzaSideFromParentName(name);
  if (s === 'left') return 'Left Half';
  if (s === 'right') return 'Right Half';
  return 'Full';
}

/**
 * Recalculates all parent + sub modifier salePrice.
 * Deal + topping label:
 * - Each half still gets its own first cheese row + first sauce row free (structural).
 * - The deal “N free toppings” is a **single shared pool** across left, right, and full — not N per side.
 *   Example: 2 free toppings → one on left + one on right uses both; the next topping is charged.
 * - Full-pizza rows consume **one** pool slot.
 * - Half rows consume **half** a pool slot (2 halves = 1 full).
 * - Parents with **catalog list price $0** never consume pool slots, structural cheese/sauce “first free”, or half pairing.
 * - Free applies to **modifier value** (parent row) list price only; **subvalues** always keep their price.
 * Non–deal-topping steps: first `compulsoryCount` parents per group free (default 1 for cheese/sauce groups).
 * **Normal (non-deal) products** also get:
 * - Left/right half parent pricing: **one global pool** of half rows across all modifier groups — pairs each pay half
 *   list, odd last pays full list (stable order by modifier id then parent id); free compulsory rows skipped.
 * - **Cheese and sauce** layer groups: if the selection includes **half** rows (Left/Right in parent names), assign
 *   structural frees in order: **Full/Whole parents first** (one free row covers both sides), then first **Left** not
 *   yet covered, then first **Right** not yet covered. Same rule for cheese modifier groups and sauce modifier groups
 *   (`isCheeseLayerGroup` / `isSauceLayerGroup`). An extra half row after a whole is charged.
 *   If there are only **full** rows, first `compulsoryCount` parent(s) per group free as before.
 *   Sub-values (Regular/Extra/…) keep list when the parent is structurally free.
 * **Deal products** (any deal step): same cheese/sauce sub-value preservation when the parent is free; when there is
 * exactly one cheese parent and one sauce parent, Extra/Double uses the sub-only multiplier (same as normal).
 */
export function recomputePizzaModifierPricesInState(
  modifiersState: Record<string, any>,
  product: {
    optionLabel?: string;
    requiredQuantity?: number;
    isDealProduct?: boolean;
  },
): Record<string, any> {
  const next = JSON.parse(JSON.stringify(modifiersState || {})) as Record<
    string,
    any
  >;

  const allowance = getDealToppingFreeAllowance(product);
  const dealTopping =
    allowance > 0 && isDealToppingOptionLabel(product.optionLabel);
  /** Half pairing + single cheese/sauce Extra/Double rule apply only to regular menu pizzas. */
  const isNormalProduct = product?.isDealProduct !== true;

  const modIds = Object.keys(next).sort((a, b) => Number(a) - Number(b));

  type Entry = { modId: string; parent: any; modName: string };
  const entries: Entry[] = [];
  for (const modId of modIds) {
    const mod = next[modId];
    if (!mod?.modifersValues) continue;
    const parents = mod.modifersValues
      .filter((v: any) => Number(v.parentId || 0) === 0)
      .sort((a: any, b: any) => Number(a.id) - Number(b.id));
    for (const p of parents) {
      entries.push({ modId, parent: p, modName: mod.name || '' });
    }
  }

  const freeSet = new Set<string>();
  const mkKey = (modId: string, id: number) => `${modId}:${id}`;
  const halfAdjustedParentPrice = new Map<string, number>();
  const oneCheeseOneSauce =
    entries.filter(
      (e) =>
        isCheeseLayerGroup(e.modName) && !isCatalogZeroListParent(e.parent),
    ).length === 1 &&
    entries.filter(
      (e) => isSauceLayerGroup(e.modName) && !isCatalogZeroListParent(e.parent),
    ).length === 1;
  /** Extra/Double sub-only multiplier: normal (non-topping path) or any deal line with single cheese + single sauce. */
  const cheeseSauceExtraDoubleEligible =
    oneCheeseOneSauce &&
    (product?.isDealProduct === true ? true : !dealTopping);

  if (dealTopping) {
    let pool = allowance;
    let hadFirstCheeseLeft = false;
    let hadFirstSauceLeft = false;
    let hadFirstCheeseRight = false;
    let hadFirstSauceRight = false;

    for (const e of entries) {
      const k = mkKey(e.modId, e.parent.id);
      const nm = e.modName;
      const cheeseL = isCheeseLayerGroup(nm);
      const sauceL = isSauceLayerGroup(nm);
      const side = getPizzaSideFromParentName(e.parent?.name);

      if (isCatalogZeroListParent(e.parent)) {
        freeSet.add(k);
        continue;
      }

      const consumeUnits = side === 'left' || side === 'right' ? 0.5 : 1;
      let free = false;
      if (side === 'left') {
        if (cheeseL && !hadFirstCheeseLeft) {
          free = true;
          hadFirstCheeseLeft = true;
        } else if (sauceL && !hadFirstSauceLeft) {
          free = true;
          hadFirstSauceLeft = true;
        } else if (pool >= consumeUnits) {
          free = true;
          pool -= consumeUnits;
        }
      } else if (side === 'right') {
        if (cheeseL && !hadFirstCheeseRight) {
          free = true;
          hadFirstCheeseRight = true;
        } else if (sauceL && !hadFirstSauceRight) {
          free = true;
          hadFirstSauceRight = true;
        } else if (pool >= consumeUnits) {
          free = true;
          pool -= consumeUnits;
        }
      } else {
        if (cheeseL && !(hadFirstCheeseLeft && hadFirstCheeseRight)) {
          free = true;
          hadFirstCheeseLeft = true;
          hadFirstCheeseRight = true;
        } else if (sauceL && !(hadFirstSauceLeft && hadFirstSauceRight)) {
          free = true;
          hadFirstSauceLeft = true;
          hadFirstSauceRight = true;
        } else if (pool >= consumeUnits) {
          free = true;
          pool -= consumeUnits;
        }
      }
      if (free) freeSet.add(k);
    }
  } else {
    for (const modId of modIds) {
      const mod = next[modId];
      if (!mod?.modifersValues) continue;
      const modName = mod.name || '';
      const cc = getGroupCompulsoryCount(mod, modName);
      const parents = mod.modifersValues
        .filter((v: any) => Number(v.parentId || 0) === 0)
        .sort((a: any, b: any) => Number(a.id) - Number(b.id));
      for (const p of parents) {
        const k = mkKey(modId, p.id);
        if (isCatalogZeroListParent(p)) freeSet.add(k);
      }

      const isCheeseOrSauceLayerGroup =
        isCheeseLayerGroup(modName) || isSauceLayerGroup(modName);
      const chargeableParents = parents.filter(
        (p: any) => !isCatalogZeroListParent(p),
      );
      const hasHalfRows = chargeableParents.some((p: any) => {
        const s = getPizzaSideFromParentName(p?.name);
        return s === 'left' || s === 'right';
      });

      if (isNormalProduct && isCheeseOrSauceLayerGroup && hasHalfRows) {
        let hadLeft = false;
        let hadRight = false;
        const chargeable = parents.filter(
          (p: any) => !isCatalogZeroListParent(p),
        );
        // Full rows first (by id): one free whole uses both side slots — same for cheese & sauce groups.
        for (const p of chargeable) {
          if (getPizzaSideFromParentName(p?.name) !== 'full') continue;
          const k = mkKey(modId, p.id);
          if (!(hadLeft && hadRight)) {
            freeSet.add(k);
            hadLeft = true;
            hadRight = true;
          }
        }
        for (const p of chargeable) {
          if (getPizzaSideFromParentName(p?.name) !== 'left') continue;
          const k = mkKey(modId, p.id);
          if (!hadLeft) {
            freeSet.add(k);
            hadLeft = true;
          }
        }
        for (const p of chargeable) {
          if (getPizzaSideFromParentName(p?.name) !== 'right') continue;
          const k = mkKey(modId, p.id);
          if (!hadRight) {
            freeSet.add(k);
            hadRight = true;
          }
        }
      } else {
        let i = 0;
        for (const p of parents) {
          const k = mkKey(modId, p.id);
          if (isCatalogZeroListParent(p)) continue;
          if (i < cc) {
            freeSet.add(k);
            i += 1;
          }
        }
      }
    }
  }

  // Half-list pairing: one pool of all left/right parent rows across every modifier group.
  // Pairs are formed in stable order (modifier id, then parent id); odd last row pays full list.
  const shouldApplyGlobalHalfPairing = dealTopping || isNormalProduct;
  if (shouldApplyGlobalHalfPairing) {
    type HalfRow = { modId: string; parent: any; key: string };
    const halfRows: HalfRow[] = [];
    for (const modId of modIds) {
      const mod = next[modId];
      if (!mod?.modifersValues) continue;
      const parents = mod.modifersValues
        .filter((v: any) => Number(v.parentId || 0) === 0)
        .sort((a: any, b: any) => Number(a.id) - Number(b.id));
      for (const p of parents) {
        const k = mkKey(modId, p.id);
        if (freeSet.has(k)) continue;
        if (isCatalogZeroListParent(p)) continue;
        const side = getPizzaSideFromParentName(p?.name);
        if (side !== 'left' && side !== 'right') continue;
        halfRows.push({ modId, parent: p, key: k });
      }
    }
    halfRows.sort((a, b) => {
      const dm = Number(a.modId) - Number(b.modId);
      if (dm !== 0) return dm;
      return Number(a.parent.id) - Number(b.parent.id);
    });
    const total = halfRows.length;
    const oddTail = total % 2 === 1;
    halfRows.forEach((row, idx) => {
      const list = listPriceFor(row.parent);
      const isLast = idx === total - 1;
      halfAdjustedParentPrice.set(row.key, oddTail && isLast ? list : list / 2);
    });
  }

  for (const modId of modIds) {
    const mod = next[modId];
    if (!mod?.modifersValues) continue;

    const parents = mod.modifersValues.filter(
      (v: any) => Number(v.parentId || 0) === 0,
    );
    for (const p of parents) {
      const k = mkKey(modId, p.id);
      const free = freeSet.has(k);
      let list = listPriceFor(p);
      if (list <= 0 && p.originalSalePrice == null) {
        const sp = Number(p.salePrice ?? 0);
        if (sp > 0) list = sp;
      }
      if (p.originalSalePrice == null && list > 0) {
        p.originalSalePrice = list;
      }
      if (free || list <= 0) {
        p.salePrice = 0;
      } else if (halfAdjustedParentPrice.has(k)) {
        p.salePrice = halfAdjustedParentPrice.get(k) ?? list;
      } else {
        p.salePrice = list;
      }

      const pid = p.id;
      const pvid = p.modifierValueId;
      const children = mod.modifersValues.filter((v: any) => {
        if (Number(v.parentId || 0) === 0) return false;
        return (
          Number(v.parentId) === Number(pid) ||
          (pvid != null && Number(v.parentId) === Number(pvid))
        );
      });
      for (const c of children) {
        let cl = listPriceFor(c);
        if (cl <= 0 && c.originalSalePrice == null) {
          const cs = Number(c.salePrice ?? 0);
          if (cs > 0) cl = cs;
        }
        if (c.originalSalePrice == null && cl > 0) {
          c.originalSalePrice = cl;
        }
        if (dealTopping) {
          c.salePrice = cl;
        } else {
          // For normal products, "first free" for cheese/sauce applies to parent only.
          // Sub-values (Regular/Light/Extra/Double) must keep their own price.
          if (
            free &&
            (isCheeseLayerGroup(mod.name || '') ||
              isSauceLayerGroup(mod.name || ''))
          ) {
            c.salePrice = cl;
          } else {
            c.salePrice = free ? 0 : cl;
          }
        }
      }

      // One cheese row + one sauce row: Extra/Double applies list×0.5 / list×0.9 on a single sub (parent stays free).
      if (
        cheeseSauceExtraDoubleEligible &&
        free &&
        list > 0 &&
        (isCheeseLayerGroup(mod.name || '') ||
          isSauceLayerGroup(mod.name || ''))
      ) {
        const extraChild = children.find((c: any) =>
          String(c?.name || '')
            .toLowerCase()
            .includes('extra'),
        );
        const doubleChild = children.find((c: any) =>
          String(c?.name || '')
            .toLowerCase()
            .includes('double'),
        );
        const target = doubleChild || extraChild;
        const factor = doubleChild ? 0.9 : extraChild ? 0.5 : null;
        if (target && factor != null) {
          // Keep parent free and put the adjusted amount on a single sub-value.
          p.salePrice = 0;
          target.salePrice = list * factor;
        }
      }
    }
  }

  return next;
}

/** How many topping modifiers are free for this deal step (`requiredQuantity` from catalog). */
export function getDealToppingFreeAllowance(
  product:
    | {
        optionLabel?: string;
        requiredQuantity?: number;
        isDealProduct?: boolean;
      }
    | null
    | undefined,
): number {
  if (!product?.isDealProduct) return 0;
  if (!isDealToppingOptionLabel(product.optionLabel)) return 0;
  const fromLabel = parseDealToppingFreeCountFromLabel(product.optionLabel);
  if (fromLabel != null) return fromLabel;
  const rq = product.requiredQuantity;
  if (typeof rq === 'number' && rq > 0) return rq;
  return 1;
}

/** First row per optionKey defines required picks for that step (deal catalog). */
export function getDealOptionKeyRequirements(
  productsRaw: PRODUCT_WITH_DISCOUNT[],
): Record<string, number> {
  const req: Record<string, number> = {};
  for (const p of productsRaw) {
    const key = String(typeof p.optionKey === 'number' ? p.optionKey : 0);
    if (req[key] !== undefined) continue;
    const rq = p.requiredQuantity;
    req[key] = typeof rq === 'number' && rq > 0 ? rq : 1;
  }
  return req;
}

/** True when each option group has at least the required number of units (sum of line quantities). */
export function isDealSelectionCompleteForCart(
  dealProducts: CartItemState[],
  requirements: Record<string, number>,
): boolean {
  const keys = Object.keys(requirements);
  if (keys.length === 0) return false;
  for (const key of keys) {
    const need = requirements[key];
    const units = dealProducts
      .filter((item) => String(item.optionKey ?? 0) === String(key))
      .reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
    if (units < need) return false;
  }
  return true;
}

export type DealCardMatchKey = {
  id: number;
  optionKey?: number;
  variantName?: string;
  variantId?: number | null;
};

function normVariantId(v: unknown): number | null {
  if (v == null || v === '' || Number(v) === 0) return null;
  return Number(v);
}

/** Match a deal line to a catalog card row (ignore modifiers) for counts / remove-one. */
export function dealCardLineMatch(
  line: CartItemState | Record<string, unknown>,
  card: DealCardMatchKey,
): boolean {
  if (String(line?.optionKey ?? 0) !== String(card.optionKey ?? 0))
    return false;
  if ((line as { id?: number }).id !== card.id) return false;
  if (
    ((line as { variantName?: string }).variantName || '') !==
    (card.variantName || '')
  )
    return false;
  const lv = normVariantId(
    (line as { variant?: { id?: number }; variantId?: number }).variant?.id ??
      (line as { variantId?: number }).variantId,
  );
  const cv = normVariantId(card.variantId);
  return lv === cv;
}

export function getDealUnitsInOptionGroup(
  dealProducts: CartItemState[],
  optKey: number,
): number {
  return dealProducts
    .filter((item) => Number(item.optionKey ?? 0) === optKey)
    .reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
}

export function getDealUnitsForCard(
  dealProducts: CartItemState[],
  card: DealCardMatchKey,
): number {
  return dealProducts
    .filter((item) => dealCardLineMatch(item, card))
    .reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
}
