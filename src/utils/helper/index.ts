/* eslint-disable no-nested-ternary */
import moment from 'moment';
import getSymbolFromCurrency from 'currency-symbol-map';

// import { Buffer } from 'buffer';
import { jwtDecode } from 'jwt-decode';
import {
  CART_ITEM,
  CART_ITEM_INTERNAL,
  MODIFIER_FOR_ORDER,
  ModifierHelperState,
  OVERRIDE_TAX,
  PRODUCT_FOR_ORDER,
  TAX_AND_DISCOUNT_TYPE,
  TAX_INFO,
  TAX_INTERNAL,
  TAX_OVERRIDE_TYPE,
} from './types.helper';
import { DISCOUNT_TYPE, ORDER_TYPE } from '../types';
import { useAppSelector } from 'renderer/hooks/useRedux';
import { CartItemState } from 'shared/Printer/cartTypes';

/** Sort modifier values by parentId so parent comes before children (uniform display order). */
const sortModifierValuesByParentId = (values: any[]): any[] => {
  if (!Array.isArray(values) || values.length === 0) return values;
  return [...values].sort((a, b) => (a?.parentId ?? 0) - (b?.parentId ?? 0));
};

/** Ensure each modifier's modifersValues (or selection) are sorted by parentId. */
const normalizeItemModifiers = (item: any): any => {
  if (!item?.modifiers || typeof item.modifiers !== 'object') return item;
  const modifiers = item.modifiers;
  const isArray = Array.isArray(modifiers);
  const entries = isArray
    ? modifiers.map((m: any, i: number) => [String(i), m])
    : Object.entries(modifiers);

  const sorted: any = isArray ? [] : {};
  entries.forEach(([key, mod]: [string, any]) => {
    if (!mod) return;
    const rawValues = mod.modifersValues ?? mod.selection;
    const values = Array.isArray(rawValues)
      ? rawValues
      : rawValues && typeof rawValues === 'object'
        ? Object.values(rawValues)
        : [];
    const sortedValues = sortModifierValuesByParentId(values);
    const next = { ...mod };
    if (mod.modifersValues != null) next.modifersValues = sortedValues;
    if (mod.selection != null) {
      next.selection =
        typeof rawValues === 'object' && !Array.isArray(rawValues)
          ? (sortedValues as any[]).reduce(
              (acc, v) => ({
                ...acc,
                [String(
                  v?.id ?? v?.modifierValueId ?? Object.keys(acc).length,
                )]: v,
              }),
              {} as any,
            )
          : sortedValues;
    }
    if (isArray) sorted.push(next);
    else sorted[key] = next;
  });
  return { ...item, modifiers: sorted };
};

export const calculateModifierPrice = (modifiers: ModifierHelperState) => {
  const sum = Object.entries(modifiers).reduce(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    (accumulator, [key, value]: any) => {
      const result = value.modifersValues.reduce(
        (
          count: number,
          item: { salePrice: number; id: number; name: string },
        ) => {
          return count + item.salePrice;
        },
        0,
      );
      return accumulator + result;
    },
    0,
  );

  return sum;
};

export const isDiscountedProd = (discount: object | null) =>
  !!(discount && discount !== null);

const activeProdPrice = (
  productDiscount: {
    discountedPrice: number;
  },
  price: number,
) => {
  if (isDiscountedProd(productDiscount)) {
    return productDiscount?.discountedPrice;
  }
  return price;
};

export const CalculatePrice = ({
  inputArray,
  deliveryModal,
}: {
  inputArray: Array<any>;
  deliveryModal?: boolean;
}) => {
  return inputArray?.reduce(
    (total, { modifiers, salePrice, productDiscount, dealId }) => {
      if (!dealId) {
        const modifierPrice = deliveryModal
          ? 0
          : calculateModifierPrice(modifiers);
        const ProductPrice =
          activeProdPrice(productDiscount, salePrice) + modifierPrice;
        return total + ProductPrice;
      }
      return total + 0;
    },
    0,
  );
};

export const CalculateLoyaltyPrice = ({
  inputArray,
  deliveryModal,
  loyaltySetting,
}: {
  inputArray: Array<any>;
  deliveryModal?: boolean;
  loyaltySetting?: any;
}) => {
  const { productIds, categoryIds, rewardType } = loyaltySetting;

  return inputArray?.reduce(
    (
      total,
      {
        modifiers,
        salePrice,
        productDiscount,
        dealId,
        category,
        productId,
        id,
      },
    ) => {
      if (!dealId) {
        const isEligible =
          productIds?.includes(productId || id) ||
          categoryIds?.includes(category.id) ||
          rewardType === 1 ||
          rewardType === 2;

        if (isEligible) {
          const modifierPrice = deliveryModal
            ? 0
            : calculateModifierPrice(modifiers);

          const ProductPrice =
            activeProdPrice(productDiscount, salePrice) + modifierPrice;

          return total + ProductPrice;
        }
      }

      return total;
    },
    0,
  );
};

export const CalculateDealPrice = (inputArray: any) => {
  return Object.values(inputArray)
    ?.filter((val: any) => {
      return val.dealName;
    })
    .reduce((total: any, { dealPrice, totalCount }: any) => {
      const dp = Number(dealPrice);
      const tc = Number(totalCount);
      if (!Number.isFinite(dp) || !Number.isFinite(tc)) return total;
      return total + dp * Math.max(tc, 0);
    }, 0);
};

export const CalculateCharges = (
  rate: number,
  value: number,
  applyForm: number,
  totalAmount: number,
) => {
  if (applyForm === 1) {
    return {
      chargesRate: rate,
      chargesValue: value,
      totalCharges: (totalAmount * rate) / 100,
    };
  }
  if (applyForm === 2) {
    return {
      chargesRate: rate,
      chargesValue: value,
      totalCharges: value,
    };
  }
  return {
    chargesRate: rate,
    chargesValue: value,
    totalCharges: (totalAmount * rate) / 100 + value,
  };
};

/**
 * All cart rows for the same deal bundle + same product line (dealInternalId + internalId):
 * sum each row’s units (quantity or 1 per row), divide by max(dealCount) on those rows.
 */
function quantityForDealProductLine(
  inputArray: Array<any>,
  dealInternalId: string,
  internalId: string | number,
): number {
  const matching = inputArray.filter((row) => {
    if (!row?.isDealProduct || row?.dealInternalId == null) return false;
    if (row.internalId === undefined || row.internalId === null) return false;
    return (
      row.dealInternalId === dealInternalId &&
      String(row.internalId) === String(internalId)
    );
  });
  if (matching.length === 0) {
    return 1;
  }
  const sumUnits = matching.reduce((sum, row) => sum + 1, 0);
  const maxDealCount = matching.reduce(
    (max, row) => Math.max(max, Number(row.dealCount) || 1),
    1,
  );

  return sumUnits / Math.max(maxDealCount, 1);
}

export const mergedArr = (inputArray: Array<any>) => {
  if (!inputArray?.length) {
    return {};
  }

  return inputArray.reduce(
    (acc, item) => {
      const normalized = normalizeItemModifiers(item);
      if (!normalized.isDealProduct) {
        if (!acc[normalized.internalId]) {
          acc[normalized.internalId] = { ...normalized, totalCount: 1 };
        } else {
          acc[normalized.internalId] = normalizeItemModifiers({
            ...acc[normalized.internalId],
            ...normalized,
            totalCount: acc[normalized.internalId].totalCount + 1,
          });
        }
      } else if (!acc[normalized.dealInternalId]) {
        const dc = Number(normalized.dealCount) || 1;
        const displayQty = quantityForDealProductLine(
          inputArray,
          normalized.dealInternalId,
          normalized.internalId,
        );
        acc[normalized.dealInternalId] = {
          id: normalized.dealId,
          dealName: normalized.dealName,
          dealInternalId: normalized.dealInternalId,
          dealPrice: normalized.dealSalePrice,
          products: {
            [normalized.internalId]: {
              ...normalized,
              quantity: displayQty,
            },
          },
          totalCount: dc,
        };
      } else if (
        !acc[normalized.dealInternalId].products[normalized.internalId]
      ) {
        const prevDeal = acc[normalized.dealInternalId];
        const dc = Number(normalized.dealCount) || 1;
        const displayQty = quantityForDealProductLine(
          inputArray,
          normalized.dealInternalId,
          normalized.internalId,
        );
        acc[normalized.dealInternalId] = {
          ...prevDeal,
          products: {
            ...prevDeal.products,
            [normalized.internalId]: {
              ...normalized,
              quantity: displayQty,
              totalCount: normalized.dealCount,
            },
          },
          // Same deal + same dealInternalId: each line shares dealCount; lines use unique internalIds.
          totalCount: Math.max(Number(prevDeal.totalCount) || 1, dc),
        };
      } else {
        const prevDeal = acc[normalized.dealInternalId];
        const dc = Math.max(
          Number(normalized.dealCount) || 1,
          Number(prevDeal.totalCount) || 1,
        );
        const displayQty = quantityForDealProductLine(
          inputArray,
          normalized.dealInternalId,
          normalized.internalId,
        );
        const prevProd = prevDeal.products[normalized.internalId];

        acc[normalized.dealInternalId] = {
          ...prevDeal,
          products: {
            ...prevDeal.products,
            [normalized.internalId]: normalizeItemModifiers({
              ...prevProd,
              dealCount: normalized.dealCount,
              quantity: displayQty,
            }),
          },
          isDeal: true,
          totalCount: Math.max(Number(prevDeal.totalCount) || 1, dc),
        };
      }
      return acc;
    },
    {} as Record<string, any>,
  );

  Object.keys(acc).forEach((key) => {
    const entry = acc[key];
    if (!entry?.dealName || entry.dealInternalId == null) return;
    const rows = inputArray.filter(
      (r) => r?.isDealProduct && String(r.dealInternalId) === String(key),
    );
    if (!rows.length) return;
    const maxDc = rows.reduce(
      (m, r) => Math.max(m, Number(r.dealCount) || 1),
      1,
    );
    const maxDealPrice = rows.reduce(
      (m, r) => Math.max(m, Number(r.dealSalePrice) || 0),
      0,
    );
    acc[key] = {
      ...entry,
      totalCount: maxDc,
      dealPrice: maxDealPrice || Number(entry.dealPrice) || 0,
    };
  });

  return acc;
};

export const GetDefaultCurrencySymbol = () => {
  const currency = GetDefaultCurrency();
  return currency;
};

let cachedCurrencySymbol: any = null;

export const GetDefaultCurrency = () => {
  // Assuming window.app.getFromStorage is available globally
  window.app.getFromStorage('currency').then((currency) => {
    cachedCurrencySymbol = getSymbolFromCurrency(currency);
    localStorage.setItem('currencySymbol', cachedCurrencySymbol);
  });

  // Fallback to localStorage if available
  const localStorageCurrencySymbol = localStorage.getItem('currencySymbol');
  if (localStorageCurrencySymbol) {
    cachedCurrencySymbol = localStorageCurrencySymbol;
    return cachedCurrencySymbol;
  }

  return ''; // Default value if nothing is available
};

export const DecoratedPrice = (
  value: string | number,
  isCurrencyReq = true,
  isFixedValue = true,
) => {
  const Currency = isCurrencyReq ? `${GetDefaultCurrency()} ` : '';

  // Helper function for proper rounding
  const roundToTwoDecimals = (num: number): number => {
    // Using Math.round with multiplication to avoid floating-point issues
    return Math.round((num + Number.EPSILON) * 100) / 100;
  };

  let numericValue: number;

  if (typeof value === 'number') {
    numericValue = value;
  } else {
    numericValue = parseFloat(value);
  }

  // Apply proper rounding
  const roundedValue = roundToTwoDecimals(numericValue);

  const amount = `${Currency}${roundedValue
    .toFixed(2)
    .replace(/\d(?=(\d{3})+\.)/g, '$&,')}`;

  return isFixedValue ? amount : amount?.split('.')[0];
};

export const playAudio = async () => {
  try {
    const url = await window.app.getToneURL({});
    const audioPreview = new Audio(url);

    audioPreview.volume = 1;
    audioPreview.play().catch((error) => {
      console.warn(`Audio preview failed for ${url}:`, error);
      // Silently fail if audio file doesn't exist (only bell.wav exists for now)
    });
  } catch (error) {
    console.error('Error creating audio preview:', error);
    // Silently fail if audio file doesn't exist
  }
};

/** Plays the bell sound `times` in sequence (e.g. urgent advance-order reminders). */
export const playAudioSequence = async (times: number, gapMs = 2500) => {
  const n = Math.max(0, Math.floor(times));
  for (let i = 0; i < n; i += 1) {
    await playAudio();
    if (i < n - 1) {
      await new Promise((resolve) => {
        setTimeout(resolve, gapMs);
      });
    }
  }
};

export const getProductModifiers = (
  modifiresList: {
    [key: string]: ModifierHelperState;
  },
  productId: number,
): MODIFIER_FOR_ORDER[] => {
  return Object.values(modifiresList)?.map((modifier) => {
    return {
      productId,
      modifierId: modifier?.modifierId,
      modifierName: modifier?.name,
      orderProductModifierValues: modifier.modifersValues.map((item) => {
        return {
          productId,
          modifierId: modifier?.modifierId,
          modifierValueId: item?.id,
          modifierValueName: item?.name,
          price: item?.salePrice,
          quantity: modifier.modifersValues?.length,
          tax: 0,
          isNestedValue: false, // NEED TO ADD FUNCTION FOR THIS THIS
          orderProductModifierSubValues: [],
          parentId: item.parentId,
        };
      }),
    };
  });
};

// GET OVERRIDE TAX USING THIS FUNCATION
export const GetTax = (
  overRideTax: OVERRIDE_TAX,
  currentTax: any,
): TAX_INFO => {
  let tax: TAX_INFO = {
    id:
      (currentTax.criteria && currentTax.criteria) === 0
        ? currentTax.taxId
        : currentTax?.id,
    name: currentTax?.name,
    code: currentTax?.code,
    type: currentTax?.type,
    percentageRate: currentTax?.percentageRate,
    taxRule: currentTax?.taxRule,
    applicableTaxPercentage: 0,
    applicableTaxValue: 0,
    taxApply: 0,
  };

  if (overRideTax !== null && overRideTax?.id === tax?.id) {
    tax = {
      ...tax,
      name: overRideTax.paymentMethod,
      applicableTaxPercentage: overRideTax?.rate ? overRideTax?.rate : 0,
      applicableTaxValue: overRideTax?.value ? overRideTax?.value : 0,
      taxApply: overRideTax?.applyForm,
    };
    return tax;
  }
  return tax;
};

export const calculateTotalAmout = (
  subTotal: number,
  discount: number,
  tax: number,
  charges: number,
) => {
  const total = subTotal + tax + charges;
  return total - discount;
};

const TaxCalculator = ({
  exclusive,
  price,
  tax,
}: {
  price: number;
  exclusive: boolean;
  tax: TAX_INFO;
}) => {
  if (tax.taxApply === TAX_OVERRIDE_TYPE.NotApplicable) {
    if (exclusive) {
      return (price * tax.percentageRate) / 100;
    }
    const inclusiveTax = (100 + tax.percentageRate) / 100;
    const taxablePrice = price / inclusiveTax;
    return price - taxablePrice;
  }
  // 1st disccustion: As per discussion with Sir Waqar. We decided that if criteria is set to BOTH then select the value which ever is less from PERCENTAGE and VALUE.
  // 2nd disccustion: Both values will add when criteria set to btoh
  const validPercentage = tax.applicableTaxPercentage;
  const validValue = tax.applicableTaxValue;

  if (exclusive) {
    const percentageCalculation = (price * validPercentage) / 100;
    const valueCalculation = validValue;
    const bothCalculation = percentageCalculation + validValue;

    if (tax?.taxApply === TAX_OVERRIDE_TYPE.Rate) {
      return percentageCalculation;
    }
    if (tax?.taxApply === TAX_OVERRIDE_TYPE.Value) {
      return valueCalculation;
    }
    return bothCalculation;
  }

  const inclusiveTax = (100 + validPercentage) / 100;
  const taxablePrice = price / inclusiveTax;
  const percentageCalculation = price - taxablePrice;
  const valueCalculation = validValue;
  const bothCalculation = percentageCalculation + validValue;

  if (tax?.taxApply === TAX_OVERRIDE_TYPE.Rate) {
    return percentageCalculation;
  }
  if (tax?.taxApply === TAX_OVERRIDE_TYPE.Value) {
    return valueCalculation;
  }
  return bothCalculation;
};
const calculatePattiesModifierPrice = (modifiers: ModifierHelperState): number => {
  return Object.values(modifiers as any).reduce((acc: number, mod: any) => {
    if (!mod?.name?.toLowerCase().includes('patt')) return acc;
    return acc + (mod.modifersValues ?? []).reduce(
      (sum: number, v: { salePrice: number }) => sum + (v.salePrice || 0),
      0,
    );
  }, 0);
};

const isDiscountAllowedForItem = (cartItem: CART_ITEM): boolean => {
  console.log('Checking discount eligibility for item:', cartItem.discountApplicable);
  if (Boolean(cartItem.discountApplicable) === false) return false;
  const isCombo = cartItem?.modifiers && Object.values(cartItem.modifiers)?.some((value: any) => value.name?.toLowerCase().includes('combo'));
  if ( isCombo) return false;
  return true;
};

export const TaxAndDiscountCalculator = ({
  cartItems,
  storeTaxes = [],
  discounts,
  overRideTax,
  exclusive = true,
  deliveryModal = false,
  orderType,
}: TAX_AND_DISCOUNT_TYPE): {
  tax: number;
  items: Array<any>;
  discount: number;
} => {
  let cartItemsWithTax: CART_ITEM_INTERNAL[] = [];
  let orderDiscountedPrice = 0;
  let orderLevelDiscountCumulative = 0;
  let voucherLevelDiscountCumulative = 0;
  // ...existing code...
  const totalTax = cartItems.reduce((acc: number, item: CART_ITEM) => {
    const discountArray: {
      discountId: number;
      discountNature: number;
      discountName: string | undefined;
      natureValue: string | number | undefined;
      discount: number;
      type: string | number | undefined;
      maxAllowedTax?: number;
    }[] = [];
    let orderLevelDiscount = 0;
    let vochuerLevelDiscount = 0;
    let posLevelDiscount = 0;
    const modifierPrice = deliveryModal
      ? 0
      : calculateModifierPrice(item.modifiers);
    const ProductPrice =
      activeProdPrice(item?.productDiscount, item?.salePrice) + modifierPrice;
    const isBurgerItem = (item as any)?.itemGroup?.name?.toLowerCase().includes('burger')
      || (item as any)?.itemGroupName?.toLowerCase().includes('burger');
    const discountBase = isBurgerItem
      ? calculatePattiesModifierPrice(item.modifiers)
      : ProductPrice;
    // For calculating Order And Vochur Discount
    let itemDiscountedPrice = 0;
    if (!item.dealId) {
      discounts?.discountsArray?.map((disc) => {
        const {
          discountRate,
          discountNature,
          discountId,
          discountName,
          natureValue,
          type,
          minimumAmountForOrder,
          maxAllowedTax,
          productIds,

        } = disc;
        const allowDiscount = isDiscountAllowedForItem(item);
        console.log("ABCD",discountBase,allowDiscount,discounts?.totalPrice,productIds?.includes(item.internalId || ''));

        if (
          discountRate &&
          discountRate !== 0 &&
          discounts?.totalPrice >= minimumAmountForOrder &&
          allowDiscount &&
          (type === 5 ? productIds?.includes(item.internalId) : true)
        ) {
          const discountRateAgainstFixValue =
            discountNature === 2
              ? (discountRate / discounts.totalPrice) * 100
              : 0;

          let DiscountCalculated =
            discountNature === 1
              ? (discountRate / 100) * discountBase
              : (discountRateAgainstFixValue / 100) * discountBase;
          // --- HANDLE ORDER-LEVEL DISCOUNT LIMIT ---
          if (type === DISCOUNT_TYPE.Order && maxAllowedTax) {
            const remainingAllowed =
              maxAllowedTax - orderLevelDiscountCumulative;

            // If already reached or exceeded, skip
            if (remainingAllowed <= 0) return;

            // If discount exceeds remaining allowed, cap it
            if (DiscountCalculated > remainingAllowed) {
              DiscountCalculated = remainingAllowed;
            }

            // Add only allowed portion
            orderLevelDiscountCumulative += DiscountCalculated;
          }

          // --- HANDLE VOUCHER-LEVEL DISCOUNT LIMIT ---
          if (type === DISCOUNT_TYPE.Voucher && maxAllowedTax) {
            const remainingAllowed =
              maxAllowedTax - voucherLevelDiscountCumulative;

            if (remainingAllowed <= 0) return;

            if (DiscountCalculated > remainingAllowed) {
              DiscountCalculated = remainingAllowed;
            }

            voucherLevelDiscountCumulative += DiscountCalculated;
          }
          itemDiscountedPrice += DiscountCalculated;

          orderLevelDiscount =
            type === DISCOUNT_TYPE.Order
              ? orderLevelDiscount + DiscountCalculated
              : orderLevelDiscount;
          vochuerLevelDiscount =
            type === DISCOUNT_TYPE.Voucher
              ? vochuerLevelDiscount + DiscountCalculated
              : vochuerLevelDiscount;
          posLevelDiscount =
            type === DISCOUNT_TYPE.PosLimit
              ? posLevelDiscount + DiscountCalculated
              : posLevelDiscount;
          const idExisting = discountArray.filter(
            (discountItem: {
              discountId: number;
              discountNature: number;
              discountName: string | undefined;
              natureValue: string | number | undefined;
              discount: number;
              type: string | number | undefined;
            }) => {
              return discountItem.discountId === discountId;
            },
          );
          const discountObj = {
            discountId: discountId as number,
            discountNature,
            discountName,
            natureValue,
            discount:
              type === DISCOUNT_TYPE.Voucher
                ? vochuerLevelDiscount
                : type === DISCOUNT_TYPE.PosLimit
                  ? posLevelDiscount
                  : orderLevelDiscount,
            type,
          };

          if (
            (discountArray.length <= 0 || idExisting.length <= 0) &&
            discountObj.discountId
          ) {
            discountArray.push(discountObj);
          }
        }
        return 0;
      });
    }

    // For Tax Calculation,
    // This section calculate tax on based of TAX rates and thier tax rules.
    // Also Override tax on based of selected paymentmethod
    if (storeTaxes?.length > 0) {
      let tax = 0;

      const productTaxes = item?.taxId
        ? new Set([item?.taxId])
        : new Set(item?.productTaxes?.map((prodTax: any) => prodTax?.taxId));

      const intrsectedTax = storeTaxes.filter((storeTax: { id: number }) =>
        productTaxes.has(storeTax.id),
      );

      const mainTax: any =
        intrsectedTax.length > 0 ? GetTax(overRideTax, intrsectedTax[0]) : {};
      const isTaxAvailable = !!mainTax?.id;

      if (isTaxAvailable) {
        const taxesArray: TAX_INTERNAL[] = [];
        if (mainTax.taxRule !== null) {
          const ruleDetail = mainTax?.taxRule?.taxRuleDetails?.filter(
            (rule: any) => rule.taxId === mainTax?.id,
          );
          let sumOfTaxes = 0;
          if (ruleDetail[0]?.criteria === 1) {
            const ruleTaxes = ruleDetail[0].rule.split('+');
            ruleTaxes.map((taxCode: string) => {
              mainTax?.taxRule?.taxRuleDetails.map((taxRuleItem: any) => {
                if (taxCode === taxRuleItem?.code) {
                  const taxItem = GetTax(overRideTax, taxRuleItem);

                  const currentRuleTax = TaxCalculator({
                    price:
                      ProductPrice - itemDiscountedPrice < 0
                        ? 0
                        : ProductPrice - itemDiscountedPrice,
                    tax: taxItem,
                    exclusive,
                  });

                  sumOfTaxes += currentRuleTax;

                  taxesArray.push({
                    taxValue: currentRuleTax,
                    taxName: mainTax?.name,
                    taxId: mainTax?.id,
                    taxPercentage: mainTax.percentageRate,
                    code: mainTax?.code ?? '',
                    ruleId: mainTax?.taxRule?.id,
                    ruleName: mainTax?.taxRule?.name,
                    ruleDetailId: taxRuleItem?.taxId,
                    ruleDetailName: taxRuleItem?.taxName,
                    ruleDetailTaxPercentage: taxRuleItem?.percentageRate,
                    startDate: mainTax?.taxRule?.startDate,
                    endDate: mainTax?.taxRule?.endDate,
                    ruleDetailCode: taxItem.code,
                    criteria: taxRuleItem?.criteria,
                    rule: taxRuleItem.rule,
                    applicableTaxPercentage:
                      taxItem?.taxApply === TAX_OVERRIDE_TYPE.NotApplicable
                        ? 0
                        : taxItem.applicableTaxPercentage,
                    applicableTaxValue:
                      taxItem?.taxApply === TAX_OVERRIDE_TYPE.NotApplicable
                        ? 0
                        : taxItem.applicableTaxValue,
                    taxApply: taxItem.taxApply,
                  });
                }
                return 0;
              });
              return 0;
            });
          }
          const mainCalculatedTax = TaxCalculator({
            price: ProductPrice - itemDiscountedPrice + sumOfTaxes,
            tax: mainTax,
            exclusive,
          });
          tax = mainCalculatedTax + sumOfTaxes;
          taxesArray.push({
            taxValue: mainCalculatedTax,
            taxName: mainTax?.name,
            taxId: mainTax?.id,
            taxPercentage: mainTax?.percentageRate,
            code: mainTax?.code ?? '',
            ruleId: mainTax?.taxRule?.id,
            ruleName: mainTax?.taxRule?.name,
            ruleDetailId: ruleDetail[0]?.taxId,
            startDate: mainTax?.taxRule?.startDate,
            endDate: mainTax?.taxRule?.endDate,
            ruleDetailCode: ruleDetail[0].code,
            ruleDetailName: ruleDetail[0].taxName,
            ruleDetailTaxPercentage: ruleDetail[0].percentageRate,
            criteria: ruleDetail[0]?.criteria,
            rule: ruleDetail[0].rule,
            applicableTaxPercentage:
              mainTax?.taxApply === TAX_OVERRIDE_TYPE.NotApplicable
                ? 0
                : mainTax.applicableTaxPercentage,
            applicableTaxValue:
              mainTax?.taxApply === TAX_OVERRIDE_TYPE.NotApplicable
                ? 0
                : mainTax.applicableTaxValue,
            taxApply: mainTax.taxApply,
          });
        } else {
          tax = TaxCalculator({
            price:
              ProductPrice - itemDiscountedPrice < 0
                ? 0
                : ProductPrice - itemDiscountedPrice,
            tax: mainTax,
            exclusive,
          });

          taxesArray.push({
            taxValue: tax,
            taxName: mainTax.name,
            taxId: mainTax.id,
            taxPercentage: mainTax?.percentageRate,
            code: mainTax?.code ?? '',
            ruleId: 0,
            ruleName: '',
            ruleDetailId: 0,
            startDate: '',
            endDate: '',
            ruleDetailCode: '',
            ruleDetailName: '',
            ruleDetailTaxPercentage: '',
            criteria: 0,
            rule: '',
            applicableTaxPercentage:
              mainTax?.taxApply === TAX_OVERRIDE_TYPE.NotApplicable
                ? 0
                : mainTax.applicableTaxPercentage,
            applicableTaxValue:
              mainTax?.taxApply === TAX_OVERRIDE_TYPE.NotApplicable
                ? 0
                : mainTax.applicableTaxValue,
            taxApply: mainTax.taxApply,
          });
        }

        const newCartItem = {
          ...item,
          price: ProductPrice,
          tax,
          taxes: taxesArray,
          discounts: [...discountArray],
        };
        orderDiscountedPrice += itemDiscountedPrice;
        cartItemsWithTax = [...cartItemsWithTax, newCartItem];
        return acc + tax;
      }
      const newCartItem = {
        ...item,
        price: ProductPrice,
        tax: 0,
        taxes: [],
        discounts: [...discountArray],
      };

      orderDiscountedPrice += itemDiscountedPrice;
      cartItemsWithTax = [...cartItemsWithTax, newCartItem];
      return acc + tax;
    }
    const newCartItem = {
      ...item,
      price: ProductPrice,
      tax: 0,
      taxes: [],
      discounts: [...discountArray],
    };

    orderDiscountedPrice += itemDiscountedPrice;
    cartItemsWithTax = [...cartItemsWithTax, newCartItem];
    return acc;
  }, 0);
  let deliveryChargeTax = 0;
  const DELIVERY_CHARGE = 3.99;
  if (orderType === ORDER_TYPE.Delivery && storeTaxes?.length > 0) {
    const deliveryTaxInfo = GetTax(overRideTax, storeTaxes[0]);
    if (deliveryTaxInfo?.id) {
      deliveryChargeTax = TaxCalculator({
        price: DELIVERY_CHARGE,
        tax: deliveryTaxInfo,
        exclusive,
      });
    }
  }

  return {
    tax: totalTax + deliveryChargeTax,
    items: cartItemsWithTax,
    discount: orderDiscountedPrice,
  };
};

const getDiscountedValue = (discountsArray: any) => {
  return discountsArray?.reduce(
    (acc: number, disc?: any) => acc + disc.discount,
    0,
  );
};
const getProductReminingCount = ({
  id,
  quantity,
  mergedItems,
  parkItems,
  dealCount = 0,
}: {
  id: string;
  quantity: number;
  mergedItems: any;
  parkItems: any;
  dealCount?: number;
}) => {
  if (parkItems?.length === 0) return quantity;
  const prevProductVersion = parkItems?.filter(
    (item: { internalId: string }) => {
      return item.internalId === id;
    },
  )?.[0];
  const newVersionProd = mergedItems;
  if (!prevProductVersion) {
    return !newVersionProd.dealId
      ? newVersionProd.totalCount
      : newVersionProd.quantity * dealCount;
  } else if (!newVersionProd.dealId) {
    return (
      newVersionProd?.totalCount -
      prevProductVersion.quantity +
      newVersionProd?.remainingQuantity
    );
  } else {
    return (
      newVersionProd.quantity * dealCount -
      prevProductVersion.quantity * prevProductVersion.dealCount +
      prevProductVersion.remainingQuantity
    );
  }
};
export const getOrderProducts = ({
  mergedItems,
  isParkOrder,
  parkItems,
}: {
  mergedItems: object;
  isParkOrder: boolean;
  parkItems?: any;
}) => {
  const result: PRODUCT_FOR_ORDER[] = [];
  let totalProductDiscounts = 0;
  const products: any[] = [];
  const dealProducts: any[] = [];
  Object.values(mergedItems).map((prod: any) => {
    if (prod?.dealPrice) {
      dealProducts.push(prod);
    } else products.push(prod);
    return true;
  });

  products?.forEach((product: any) => {
    const discount = product?.productDiscount;
    const productLevelDiscount = {
      discountName: isDiscountedProd(discount) ? discount?.name : '',
      natureValue: isDiscountedProd(discount) ? discount?.natureValue : '',
      discountId: isDiscountedProd(discount) ? discount?.discountId : '',
      discountNature: isDiscountedProd(discount)
        ? discount?.discountNature
        : '',
      type: 1,
      discount: isDiscountedProd(discount)
        ? (parseFloat(product?.salePrice) -
            parseInt(discount?.discountedPrice, 10)) *
          product.totalCount
        : '',
    };
    const accumlatedDiscount = product.discounts?.reduce(
      (disc: number, item: { discount: number }) => {
        return disc + item.discount;
      },
      0,
    );

    const totalDiscount = 0;
    totalProductDiscounts += totalDiscount;
    const item = {
      categoryId: product?.category?.id,
      categoryName: product?.category?.name,
      quantity: product.totalCount,
      remainingQuantity: isParkOrder
        ? getProductReminingCount({
            id: product.internalId,
            quantity: product.totalCount,
            mergedItems: product,
            parkItems: parkItems,
          })
        : product.totalCount,
      productType: 0,
      productId: product?.id,
      internalId: product?.internalId,
      productName: product?.name,
      customQty: product.customQty,
      unitOfMeasure: product.unitOfMeasure,
      price: product?.price + (product.productDeliveryDiscount || 0),
      tax: parseFloat((product.totalCount * product.tax).toFixed(2).toString()),
      taxId: product?.taxId || 0,
      refundedProdId: product.refundedProdId || null,
      isRefunded: product.isRefunded || 0,
      dealId: product.dealId || null,
      notes: product.notes,
      discountedPrice: isParkOrder
        ? parseFloat(product?.price).toFixed(2)
        : (parseFloat(product?.price) - accumlatedDiscount).toFixed(2),
      discount:
        product.productDeliveryDiscount ||
        getDiscountedValue(product.discounts).toFixed(2) ||
        0,
      itemGroupId: product.itemGroup?.id,
      itemGroupName: product.itemGroup?.name,
      discounts: product?.productDiscount?.discountId
        ? [...product.discounts, productLevelDiscount]
        : product.discounts,
      taxes: product.taxes,
      orderProductModifiers:
        Object.keys(product?.modifiers).length > 0
          ? getProductModifiers(product?.modifiers, product?.id)
          : [],
      variant: product?.variant ?? {},
    };
    result.push(item);
  });

  dealProducts?.forEach((deal: any) => {
    Object.values(deal?.products).map((product: any) => {
      const discount = product?.productDiscount;
      const productLevelDiscount = {
        discountName: isDiscountedProd(discount) ? discount?.name : '',
        natureValue: isDiscountedProd(discount) ? discount?.natureValue : '',
        discountId: isDiscountedProd(discount) ? discount?.discountId : '',
        discountNature: isDiscountedProd(discount)
          ? discount?.discountNature
          : '',
        type: 1,
        discount: isDiscountedProd(discount)
          ? (parseFloat(product?.salePrice) -
              parseInt(discount?.discountedPrice, 10)) *
            product.totalCount
          : '',
      };

      const totalDiscount = 0;
      totalProductDiscounts += totalDiscount;
      const item = {
        categoryId: product?.categoryId,
        categoryName: product?.categoryName,
        quantity: product.quantity * deal.totalCount,
        dealInternalId: product.dealInternalId,
        remainingQuantity: isParkOrder
          ? getProductReminingCount({
              id: product.internalId,
              quantity: product.quantity * deal.totalCount,
              mergedItems: product,
              parkItems: parkItems,
              dealCount: deal.totalCount,
            })
          : product.quantity,
        productType: 1,
        productId: product?.id,
        internalId: product?.internalId,
        productName: product?.name,
        price: product?.price,
        customQty: product.customQty,
        unitOfMeasure: product.unitOfMeasure,
        refundedProdId: product.refundedProdId || null,
        tax: parseFloat(
          (product.quantity * deal.totalCount * product.tax)
            .toFixed(2)
            .toString(),
        ),
        taxId: product?.taxId || 0,
        notes: product.notes,
        isRefunded: product.isRefunded || 0,
        discountedPrice: parseFloat(product?.salePrice).toFixed(2),
        discount: getDiscountedValue(product.discounts) || 0,
        itemGroupId: product.itemGroupId,
        itemGroupName: product.itemGroupName,
        dealId: product.dealId,
        dealName: product.dealName,
        discounts: product?.productDiscount?.discountId
          ? [...product.discounts, productLevelDiscount]
          : product.discounts,
        taxes: product.taxes,
        orderProductModifiers:
          Object.keys(product?.modifiers).length > 0
            ? getProductModifiers(product?.modifiers, product?.id)
            : [],
        variant: product?.variant ?? {},
      };

      result.push(item);
      return true;
    });
  });

  return { result, totalProductDiscounts };
};

export const ConvertUTCDateToLocal = (dateTime: string) => {
  // Specify the UTC time and its format
  const utcTime = dateTime; // Adjust this to your desired UTC time
  const utcFormat = 'YYYY-MM-DD HH:mm:ss'; // Adjust this format to match your input

  // Create a moment object from the UTC time and format
  const utcMoment = moment.utc(utcTime, utcFormat);

  // Convert the UTC time to local time
  const localMoment = utcMoment.local();

  // Get the local time in a specific format
  const localFormat = 'MM-DD-YYYY';
  const localTime = localMoment.format(localFormat);

  return localTime;
};

export const ConvertDateTimeToUTC = (dateTime: string) => {
  // Specify the local time and its format
  const localTime = dateTime; // Adjust this to your desired local time
  const localFormat = 'YYYY-MM-DD HH:mm:ss'; // Adjust this format to match your input

  // Create a moment object from the local time and format
  const localMoment = moment(localTime, localFormat);

  // Convert the local time to UTC time
  const utcMoment = localMoment.utc();

  const utcTime = utcMoment.format();
  return utcTime;
};

export const getOrderType = (
  type: (typeof ORDER_TYPE)[keyof typeof ORDER_TYPE],
) => {
  switch (type) {
    case ORDER_TYPE.Collection:
      return 'Pickup';
    case ORDER_TYPE.Delivery:
      return 'Delivery';
    case ORDER_TYPE.Dining:
      return 'Dine-in';
    case ORDER_TYPE.Pickup:
      return 'Pickup';
    default:
      return 'Pickup';
  }
};

export const DecodeJwt: any = (token: string) => {
  return jwtDecode(token);
};

export const getTaxesList = ({
  items,
  byId,
}: {
  items: any;
  byId?: boolean;
}) => {
  let taxesList;
  if (byId) {
    taxesList = items
      .map((item: any) => {
        if (item?.taxes) {
          return item.taxes.map((tax: any) => ({
            ...tax,
            quantity: item.totalCount,
          }));
        } else if (item?.orderProdcutTaxes) {
          return item.orderProdcutTaxes.map((tax: any) => ({
            ...tax,
            quantity: item.totalCount,
          }));
        } else return [];
      })
      .flat();
  } else {
    taxesList = items
      .map((item: any) => item?.taxes || item?.orderProdcutTaxes)
      .flat();
  }
  const mergedArray = taxesList?.reduce((acc: any, obj: any) => {
    const key = obj?.ruleDetailId;
    if (!acc[key]) {
      acc[key] = {};
    }
    const accumlatedValue = acc[key]?.taxValue ? acc[key]?.taxValue : 0;
    const tax = byId ? obj?.taxValue * obj?.quantity : obj?.taxValue;

    Object.assign(acc[key], {
      ...obj,
      taxValue: accumlatedValue + tax,
    });
    return acc;
  }, {});
  return mergedArray;
};

export const getDiscountsList = ({ items }: { items: any }) => {
  let discountList;
  discountList = items
    .map((item: any) => item?.discounts || item?.orderProdcutDiscounts)
    .flat();
  const mergedArray = discountList?.reduce((acc: any, obj: any) => {
    const key = obj?.discountId;
    if (!acc[key]) {
      acc[key] = {};
    }
    const accumlatedValue = acc[key]?.discount ? acc[key]?.discount : 0;
    const discount = obj?.discount;

    Object.assign(acc[key], {
      ...obj,
      discount: accumlatedValue + discount,
    });
    return acc;
  }, {});
  return mergedArray;
};

export const GetVariantText = (variant: {
  selection: any;
  name: string;
}): string => {
  const itemsToShow = variant
    ? Object.values(variant?.selection || {}).map((selected: any) => {
        if (selected?.originalValueName) {
          return `${selected.originalValueName}:${selected?.name ?? ''}`;
        }
        return selected?.name;
      })
    : [''];

  return variant?.name || itemsToShow.join('-');
};

// utils/loyalty.ts

interface CartItem {
  id: string;
  internalId: string;
  qty: number;
  customQty?: number;
  [key: string]: any; // in case there are more props
}

interface LoyaltyDiscount {
  _uid: string;
  type: number; // 1 = order-level, 2 = product-level (example)
  points: number;
  [key: string]: any;
}

/**
 * Calculate total loyalty points used based on discounts & cart items
 */
export function calculateLoyaltyPointsUsed(
  loyaltyDiscounts: any[],
  cartItems: CartItemState[],
): number {
  const discountPoints = loyaltyDiscounts?.reduce(
    (sum, d) => sum + (d.rewardValue || 0),
    0,
  );

  // Total from cart items that are "Loyalty" products
  const loyaltyItemPoints = cartItems
    .filter((item) => item.internalId?.includes('Loyalty'))
    .reduce((sum, item) => {
      // If you want CustomQty to multiply points
      return sum + (item?.customQty || 0);
    }, 0);

  return discountPoints + loyaltyItemPoints;
}
