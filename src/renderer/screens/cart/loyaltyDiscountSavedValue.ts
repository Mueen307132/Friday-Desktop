import {
  CalculateLoyaltyPrice,
  calculateModifierPrice,
} from 'utils/helper';
import { DISCOUNT_TYPE } from 'utils/types';
import type { IStateCart } from './types';

type CartItem = IStateCart['cartItems'][number];
type LoyaltyDiscount = IStateCart['loyaltyDiscounts'][number];

/**
 * Same discount math as `useRedeemLoyaltyPoints` — used so “payable total”
 * matches between hook UI and sync code (e.g. paid advance modify baseline).
 */
export function computeLoyaltyDiscountSavedValue(
  cartItems: CartItem[],
  loyaltyDiscounts: LoyaltyDiscount[],
  deliveryModal: IStateCart['deliveryModal'],
): { discountSavedValue: number; totalDiscountValue: number } {
  const cartItemsCopy = cartItems.map((item) => ({ ...item }));
  return loyaltyDiscounts.reduce(
    (acc, discount) => {
      if (discount.discountType === DISCOUNT_TYPE.Loyalty) {
        const loyaltyPrice = CalculateLoyaltyPrice({
          inputArray: cartItemsCopy,
          deliveryModal,
          loyaltySetting: discount,
        });

        if (discount.discountNature === 2) {
          const fixedTotal = discount.natureValue || 0;
          const eligibleItems = cartItemsCopy.reduce(
            (
              list: Array<{ index: number; effectivePrice: number }>,
              item,
              index,
            ) => {
              if (!item.dealId) {
                const isEligible =
                  discount?.productIds?.includes(item.productId || item.id) ||
                  discount?.categoryIds?.includes(item?.category?.id) ||
                  discount?.rewardType === 1;
                if (isEligible) {
                  const modifierPrice = deliveryModal
                    ? 0
                    : calculateModifierPrice(item.modifiers);
                  const basePrice =
                    item?.productDiscount?.discountedPrice ??
                    item?.salePrice ??
                    0;
                  const effectivePrice = basePrice + modifierPrice;
                  list.push({ index, effectivePrice });
                }
              }
              return list;
            },
            [],
          );

          const sumEligible = eligibleItems.reduce(
            (s, it) => s + (it.effectivePrice || 0),
            0,
          );
          const totalToApply = Math.min(fixedTotal, sumEligible);

          eligibleItems.forEach(({ index, effectivePrice }) => {
            if (sumEligible <= 0) return;
            const share = (effectivePrice / sumEligible) * totalToApply;
            const currentBase =
              cartItemsCopy[index]?.productDiscount?.discountedPrice ??
              cartItemsCopy[index]?.salePrice ??
              0;
            const newDiscountedPrice = Math.max(0, currentBase - share);
            cartItemsCopy[index] = {
              ...cartItemsCopy[index],
              productDiscount: {
                ...(cartItemsCopy[index]?.productDiscount || {}),
                discountedPrice: newDiscountedPrice,
              },
            };
          });

          acc.discountSavedValue += totalToApply;
          acc.totalDiscountValue += totalToApply;
        } else if (discount.discountNature === 1) {
          const percentage = (discount.natureValue || 0) / 100;
          const rawCalculated = percentage * loyaltyPrice;
          const maxValue = discount.maxAllowedValue || rawCalculated;
          const totalToApply = Math.min(rawCalculated, maxValue);

          const eligibleItems = cartItemsCopy.reduce(
            (
              list: Array<{ index: number; effectivePrice: number }>,
              item,
              index,
            ) => {
              if (!item.dealId) {
                const isEligible =
                  discount?.productIds?.includes(item.productId || item.id) ||
                  discount?.categoryIds?.includes(item?.category?.id) ||
                  discount?.rewardType === 1 ||
                  discount?.rewardType === 2;
                if (isEligible) {
                  const modifierPrice = deliveryModal
                    ? 0
                    : calculateModifierPrice(item.modifiers);
                  const basePrice =
                    item?.productDiscount?.discountedPrice ??
                    item?.salePrice ??
                    0;
                  const effectivePrice = basePrice + modifierPrice;
                  list.push({ index, effectivePrice });
                }
              }
              return list;
            },
            [],
          );

          const sumEligible = eligibleItems.reduce(
            (s, it) => s + (it.effectivePrice || 0),
            0,
          );

          eligibleItems.forEach(({ index, effectivePrice }) => {
            if (sumEligible <= 0) return;
            const share = (effectivePrice / sumEligible) * totalToApply;
            const currentBase =
              cartItemsCopy[index]?.productDiscount?.discountedPrice ??
              cartItemsCopy[index]?.salePrice ??
              0;
            const newDiscountedPrice = Math.max(0, currentBase - share);
            cartItemsCopy[index] = {
              ...cartItemsCopy[index],
              productDiscount: {
                ...(cartItemsCopy[index]?.productDiscount || {}),
                discountedPrice: newDiscountedPrice,
              },
            };
          });

          acc.discountSavedValue += totalToApply;
          acc.totalDiscountValue += totalToApply;
        }
      }
      return acc;
    },
    { discountSavedValue: 0, totalDiscountValue: 0 },
  );
}
