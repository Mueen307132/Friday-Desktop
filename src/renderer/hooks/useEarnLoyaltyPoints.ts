import { useGetEarningsistingQuery } from './masterSlaveHooksSlices/loyaltySettings/loyaltySetting.api';
import { useAppSelector } from './useRedux';

const useEarnLoyaltyPoints = () => {
  const { cartItems, subTotal, totalAmount, loyaltyPointsUsed } =
    useAppSelector((state) => state.cart);
  const { enableLoyalty } = useAppSelector(
    (state) => state.store.internalSetting,
  );
  const { customerLoyalty } = useAppSelector((state) => state.customer);

  const { data: rewardData } = useGetEarningsistingQuery(customerLoyalty.tier, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });

  const rewards = (rewardData?.loyaltyEarnings || []).map((r: any) => ({
    loyaltySettingsId: r.id,
    earnBy: Number(r.earnBy),
    minimumPurchase: Number(r.minimumPurchase),
    includeTax: r.includeTax === '1' || r.includeTax === 1,
    pointsEarned: Number(r.pointsEarned),
    productId: r.productId,
    categoryId: r.categoryId,
    isActive: r.isActive === 1 || r.isActive === '1',
    productName: r.productName,
    categoryName: r.categoryName,
  }));

  const calculatePoints = () => {
    if (!customerLoyalty?.isLoyal || !enableLoyalty || loyaltyPointsUsed)
      return 0;

    let totalPoints = 0;

    rewards.forEach((reward: any) => {
      if (!reward.isActive) return;

      const purchasedAmount = reward.includeTax ? totalAmount : subTotal;

      switch (reward.earnBy) {
        case 1: // Fixed points for meeting minimum purchase
          if (purchasedAmount >= reward.minimumPurchase) {
            totalPoints += reward.pointsEarned;
          }
          break;

        case 2: // Points based on spending multiple
          if (purchasedAmount >= reward.minimumPurchase) {
            const multiplier = Math.floor(
              purchasedAmount / reward.minimumPurchase,
            );
            totalPoints += multiplier * reward.pointsEarned;
          }
          break;

        case 3: // Specific product
          if (purchasedAmount >= reward.minimumPurchase) {
            cartItems.forEach((item) => {
              if (
                item.id === reward.productId &&
                !item.internalId?.includes('Loyalty')
              ) {
                totalPoints += reward.pointsEarned * (item.quantity || 1);
              }
            });
          }
          break;

        case 4:
          if (purchasedAmount >= reward.minimumPurchase) {
            cartItems.forEach((item: any) => {
              if (
                item.category?.id === reward.categoryId &&
                !item.internalId?.includes('Loyalty')
              ) {
                totalPoints += reward.pointsEarned * (item.quantity || 1);
              }
            });
          }
          break;

        default:
          break;
      }
    });

    const tier = rewardData?.tier;
    if (tier && tier.isActive) {
      if (tier.benefitType === 1) {
        totalPoints *= tier.multiplierAmount;
      } else {
        totalPoints += tier.multiplierAmount;
      }
    }

    const promotion = rewardData?.promotion;
    if (promotion && promotion.isActive) {
      if (
        promotion.promotionType === 1 &&
        promotion.multiplierValue &&
        promotion.multiplierValue > 0
      ) {
        totalPoints *= promotion.multiplierValue;
      }
      if (
        promotion.promotionType === 2 &&
        promotion.additionalPointsValue &&
        promotion.additionalPointsValue > 0
      ) {
        totalPoints += promotion.additionalPointsValue;
      }
    }

    return parseFloat(totalPoints.toFixed(2));
  };

  return {
    calculatePoints,
  };
};

export default useEarnLoyaltyPoints;
