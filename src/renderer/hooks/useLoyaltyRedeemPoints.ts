import { useMemo, useEffect, useState } from 'react';
import { calculateLoyaltyPointsUsed } from 'utils/helper';
import { useAppDispatch, useAppSelector } from './useRedux';
import { useLazyFetchProductByIdQuery } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import { removeLoyaltyLevelDiscount } from 'renderer/screens/cart/cart.slice';
import { computeLoyaltyDiscountSavedValue } from 'renderer/screens/cart/loyaltyDiscountSavedValue';

const useRedeemLoyaltyPoints = () => {
  const { cartItems, totalAmount, loyaltyDiscounts, deliveryModal } =
    useAppSelector((state) => state.cart);
  const dispatch = useAppDispatch();
  const [savedByFreeItems, setSavedByFreeItems] = useState(0);

  const [fetchProductById] = useLazyFetchProductByIdQuery();
  useEffect(() => {
    loyaltyDiscounts.map((discount) => {
      if (discount.rewardType === 3 || discount.rewardType === 4) {
        let exists = false;
        if (discount.rewardType === 3) {
          // Product-based discount
          exists = cartItems.some(
            (item) =>
              discount.productIds?.includes(item.productId || item.id) &&
              !item.internalId?.includes('Loyalty'),
          );
        } else if (discount.rewardType === 4) {
          // Category-based discount
          exists = cartItems.some(
            (item) =>
              discount.categoryIds?.includes(item?.category?.id) &&
              !item.internalId?.includes('Loyalty'),
          );
        }
        if (!exists) {
          dispatch(removeLoyaltyLevelDiscount(discount._uid));
        }
      }
    });
  }, [cartItems]);
  useEffect(() => {
    const loyaltyItems = cartItems.filter((item) =>
      item.internalId?.includes('Loyalty'),
    );

    // Fetch details for each loyalty item
    const fetchSalePrices = async () => {
      let total = 0;
      for (const item of loyaltyItems) {
        try {
          const product = await fetchProductById({
            productId: item.id,
          }).unwrap();

          total += product?.salePrice || 0;
        } catch (err) {
          console.error(`Error fetching product ${item.id}`, err);
        }
      }
      setSavedByFreeItems(total);
    };

    if (loyaltyItems.length > 0) {
      fetchSalePrices();
    } else {
      setSavedByFreeItems(0);
    }
  }, [cartItems, fetchProductById]);

  // Step 2: start reduce on discounts
  // inside useRedeemLoyaltyPoints

  const discountSummary = useMemo(
    () =>
      computeLoyaltyDiscountSavedValue(
        cartItems,
        loyaltyDiscounts,
        deliveryModal,
      ),
    [loyaltyDiscounts, cartItems, deliveryModal],
  );

  return {
    savedByFreeItems, // total saved by free products (type 2)
    ...discountSummary, // discount reduce results
    finalAmount: totalAmount - discountSummary.totalDiscountValue,
  };
};

export default useRedeemLoyaltyPoints;
