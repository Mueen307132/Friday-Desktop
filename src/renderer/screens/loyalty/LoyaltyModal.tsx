import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { DecoratedPrice } from 'utils/helper';
import { btnClose, logoBlue } from 'utils/icons';
import {
  addToCart,
  removeOneFromCart,
  resetAllLoyaltyDiscounts,
  removeLoyaltyLevelDiscount,
  setLoyaltyLevelDiscount,
} from '../cart/cart.slice';
import { useEffect, useState } from 'react';
import { useLazyFetchProductByIdQuery } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import { ProductState, setProduct } from 'renderer/screens/menu/menu.slice';
import VariantSelectionView from 'renderer/screens/menu/variantAndModifier/component/VariantSelectionView';
import { useGetRewardsListingQuery } from 'renderer/hooks/masterSlaveHooksSlices/loyaltySettings/loyaltySetting.api';
import { Leaf, X, Gift, RotateCcw, Info, Plus, Minus } from 'lucide-react';
import { LargeNumberLike } from 'crypto';

interface LoyaltyModalProps {
  onCloseModal: () => void;
}

interface AppliedRewardInfo {
  count: number;
  discountObjects: any[];
}

const LoyaltyModal = ({ onCloseModal }: LoyaltyModalProps) => {
  const customer = useAppSelector((state) => state.customer.customer);
  const [selectedCounts, setSelectedCounts] = useState<Record<number, number>>(
    {},
  );

  const { customerLoyalty, loyaltyTerm } = useAppSelector(
    (state) => state.customer,
  );
  const { data: loyaltyInformation } = useGetRewardsListingQuery(
    customerLoyalty.tier,
  );

  const {
    loyaltyDiscounts: cartLoyaltyDiscounts,
    cartItems,
    subTotal,
    loyaltyPointsUsed,
  } = useAppSelector((state) => state.cart);
  const storeTaxes = useAppSelector((state) => state.store.taxes);
  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);

  const dispatch = useAppDispatch();
  const [fetchProduct] = useLazyFetchProductByIdQuery();
  const [showVariantModal, setShowVariantModal] = useState(false);
  const [selectedReward, setSelectedReward] = useState<any>(null);
  const [appliedRewards, setAppliedRewards] = useState<
    Record<string, AppliedRewardInfo>
  >({});

  useEffect(() => {
    // Initialize applied rewards count from cart loyalty discounts
    const rewardsMap: Record<string, AppliedRewardInfo> = {};

    cartLoyaltyDiscounts?.forEach((discount) => {
      if (!rewardsMap[discount.loyaltySettingsId]) {
        rewardsMap[discount.loyaltySettingsId] = {
          count: 0,
          discountObjects: [],
        };
      }
      rewardsMap[discount.loyaltySettingsId].count += 1;
      rewardsMap[discount.loyaltySettingsId].discountObjects.push(discount);
    });

    setAppliedRewards(rewardsMap);
  }, [cartLoyaltyDiscounts]);

  const getDescription = (reward: any) => {
    switch (reward.rewardType) {
      case 1:
        return `Apply ${reward.discountNature === 1 ? `${reward.discount}%` : DecoratedPrice(reward.discount)} discount to entire sale (max ${DecoratedPrice(reward.maximumDiscount)})`;
      case 2:
        return `Free ${reward.productName || 'selected product'}`;
      case 3:
        return `Apply ${reward.discountNature === 1 ? `${reward.discount}%` : DecoratedPrice(reward.discount)} discount to ${reward.productName} (max ${DecoratedPrice(reward.maximumDiscount)})`;
      case 4:
        return `Apply ${reward.discountNature === 1 ? `${reward.discount}%` : DecoratedPrice(reward.discount)} discount to ${reward.categoryName} category (max ${DecoratedPrice(reward.maximumDiscount)})`;
      default:
        return 'Reward details not available';
    }
  };

  const handleAddReward = async (reward: any, count: number = 1) => {
    setSelectedReward(reward);

    for (let i = 0; i < count; i++) {
      if (reward.rewardType !== 2) {
        dispatch(
          setLoyaltyLevelDiscount({
            loyaltyDiscountObject: {
              loyaltySettingsId: reward.id,
              discountNature: reward.discountNature,
              discountName: `${reward.rewardName} #${(appliedRewards[reward.id]?.count || 0) + 1}`,
              natureValue: reward.discount,
              rewardType: reward.rewardType,
              discountType: 7,
              maxAllowedValue: reward.maximumDiscount,
              rewardValue: reward.rewardValue,
              productIds: reward.productId ? [reward.productId] : null,
              categoryIds: reward.categoryId ? [reward.categoryId] : null,
            },
            storeTaxes,
            exclusiveTax: priceExclusiveTax,
          }),
        );
      } else {
        const data = await fetchProduct({ productId: reward.productId });
        const productData = data?.data;
        if (!productData?.hasVariants) {
          const internalId = `product_${reward.productId}_Loyalty`;
          const customPayload = {
            internalId,
            id: reward.productId,
            name: `${reward.productName} (Loyalty Reward)`,
            taxId: null,
            hasVariants: false,
            productDiscount: null,
            customQty: reward.rewardValue,
            unitOfMeasure: '',
            salePrice: 0,
            variant: {},
            modifiers: {},
            itemGroup: { id: productData.itemGroupId },
            category: {
              id: productData.categoryId,
              name: productData.categoryName,
            },
            hasModifiers: false,
          };

          dispatch(
            addToCart({
              cartItem: { ...customPayload },
              storeTaxes,
              exclusiveTax: priceExclusiveTax,
            }),
          );
        } else {
          setShowVariantModal(true);
          const currentProd: ProductState = {
            id: productData.id,
            name: productData.name,
            salePrice: 0,
            taxId: productData?.taxId,
            hasModifiers: productData.hasModifiers,
            hasVariants: productData.hasVariants,
            productDiscount: productData?.productDiscount,
            customQty: reward.rewardValue,
            unitOfMeasure: productData.unitOfMeasure,
          };
          dispatch(setProduct(currentProd));
        }
      }
    }
  };

  const handleRemoveReward = (reward: any) => {
    if (appliedRewards[reward.id] && appliedRewards[reward.id].count > 0) {
      // For non-product rewards, remove the last applied discount

      const discountObjects = appliedRewards[reward.id].discountObjects;
      if (discountObjects.length > 0) {
        const lastDiscount = discountObjects[discountObjects.length - 1];
        dispatch(removeLoyaltyLevelDiscount(lastDiscount._uid));
      }
    } else {
      // For product rewards, remove the last loyalty product from cart
      const loyaltyProducts = cartItems.filter(
        (item) =>
          item.internalId?.includes('Loyalty') &&
          item.id === reward.productId &&
          item.customQty === reward.rewardValue,
      );

      if (loyaltyProducts.length > 0) {
        const lastProduct = loyaltyProducts[loyaltyProducts.length - 1];

        dispatch(
          removeOneFromCart({
            id: lastProduct.internalId,
            exclusiveTax: priceExclusiveTax,
            storeTaxes,
          }),
        );
      }
    }
  };

  const resetLoyaltyImplementation = () => {
    dispatch(resetAllLoyaltyDiscounts());
    const loyaltyItems = cartItems.filter((item) =>
      item.internalId?.includes('Loyalty'),
    );
    loyaltyItems.forEach((item) => {
      dispatch(
        removeOneFromCart({
          id: item.internalId,
          exclusiveTax: priceExclusiveTax,
          storeTaxes,
        }),
      );
    });
  };

  const calculateRemainingPoints = (rewardPoints: number) => {
    return customerLoyalty.loyaltyPoints - (loyaltyPointsUsed + rewardPoints);
  };

  const calculateMaxApplications = (reward: any, appliedCount: any) => {
    if (reward.rewardType === 2) {
      return Math.floor(calculateRemainingPoints(0) / reward.rewardValue);
    }
    if (reward.discountNature === 2) {
      let validAmount: number = 0;
      if (reward.rewardType === 1) {
        validAmount = subTotal;
      } else if (reward.rewardType === 3) {
        validAmount = cartItems.reduce((sum, item) => {
          if (
            item.id === reward.productId &&
            item.internalId &&
            !item.internalId.includes('Loyalty')
          ) {
            return sum + (item.salePrice || 0);
          }
          return sum;
        }, 0);
      } else if (reward.rewardType === 4) {
        validAmount = cartItems.reduce((sum, item) => {
          if (
            item.category?.id === reward.categoryId &&
            item.internalId &&
            !item.internalId.includes('Loyalty')
          ) {
            return sum + (item.salePrice || 0);
          }
          return sum;
        }, 0);
      }
      return appliedCount
        ? appliedCount + 1 * reward.discount > validAmount
          ? 0
          : parseInt(
              (
                (validAmount - appliedCount * reward.discount) /
                reward.discount
              ).toString(),
            )
        : parseInt((validAmount / reward.discount).toString());
    }
    return Math.floor(calculateRemainingPoints(0) / reward.rewardValue);
  };
  const canApplyReward = (reward: any) => {
    if (reward.rewardType === 3) {
      // discount on specific product
      return cartItems.some(
        (item) =>
          item.id === reward.productId &&
          item.internalId &&
          !item.internalId.includes('Loyalty'),
      );
    }
    if (reward.rewardType === 4) {
      // discount on specific category
      return cartItems.some(
        (item) =>
          item.category?.id === reward.categoryId &&
          item.internalId &&
          !item.internalId.includes('Loyalty'),
      );
    }
    return true; // other rewards always allowed
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70 backdrop-blur-sm">
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gray-50 rounded-t-xl">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Gift className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-800">
                Loyalty Rewards
              </h2>
              <p className="text-sm text-gray-500">
                Redeem rewards for {customer.firstName} {customer.lastName}
              </p>
            </div>
          </div>
          <button
            onClick={onCloseModal}
            className="p-2 text-gray-400 hover:text-gray-600 transition-colors rounded-full hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Points Summary */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-5 mb-6 border border-blue-100 relative overflow-hidden">
            <div className="absolute -right-6 -top-6 opacity-10">
              <Leaf className="w-24 h-24 text-blue-500" />
            </div>

            <div className="flex flex-col md:flex-row md:items-center md:justify-between">
              <div>
                <h3 className="text-lg font-medium text-gray-700">
                  Available Balance
                </h3>
                <div className="flex items-baseline mt-2">
                  <span className="text-3xl font-bold text-blue-700">
                    {customerLoyalty.loyaltyPoints}
                  </span>
                  <span className="ml-2 text-sm text-gray-500">
                    {loyaltyTerm}
                  </span>
                </div>
                <div className="flex items-center mt-2">
                  <div
                    className="w-3 h-3 rounded-full mr-2"
                    style={{ backgroundColor: customerLoyalty.loyaltyColor }}
                  ></div>
                  <span className="text-sm font-medium text-gray-600">
                    {loyaltyInformation?.tier?.name} Tier
                  </span>
                </div>
              </div>

              <div className="flex items-center space-x-3 mt-4 md:mt-0">
                <div className="text-sm font-medium text-gray-700">
                  <span className="text-blue-600">{loyaltyPointsUsed}</span> of{' '}
                  <span className="text-blue-700">
                    {customerLoyalty.loyaltyPoints}
                  </span>{' '}
                  {loyaltyTerm} used
                </div>
                <button
                  onClick={resetLoyaltyImplementation}
                  className="flex items-center px-4 py-2 text-sm text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Reset All
                </button>
              </div>
            </div>
          </div>

          {/* Rewards Section */}
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-gray-800">
              Available Rewards
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              Select rewards to redeem with your loyalty points
            </p>
          </div>

          {/* Rewards List */}
          <div className="space-y-4">
            {loyaltyInformation?.loyaltyRewards?.length ? (
              loyaltyInformation.loyaltyRewards.map((reward: any) => {
                const appliedCount =
                  reward.rewardType === 2
                    ? cartItems.filter(
                        (item) =>
                          item.internalId?.includes('Loyalty') &&
                          item.id === reward.productId &&
                          item.customQty === reward.rewardValue,
                      ).length
                    : appliedRewards[reward.id]?.count || 0;
                const remainingPoints = calculateRemainingPoints(
                  reward.rewardValue,
                );
                const canRedeem = remainingPoints >= 0;
                const maxApplications = calculateMaxApplications(
                  reward,
                  appliedCount,
                );

                return (
                  <div
                    key={reward.id}
                    className={`p-5 rounded-lg border transition-all ${
                      appliedCount > 0
                        ? 'bg-green-50 border-green-200 shadow-sm'
                        : 'bg-white border-gray-200 hover:border-blue-200 hover:shadow-sm'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-start space-x-4">
                          <div
                            className={`flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full ${
                              appliedCount > 0
                                ? 'bg-green-100 text-green-700'
                                : 'bg-blue-100 text-blue-700'
                            } font-semibold`}
                          >
                            {reward.rewardValue}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center flex-wrap">
                              <h4 className="text-base font-semibold text-gray-800 mr-2">
                                {reward.rewardName}
                              </h4>
                              <span className="text-sm font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                                {reward.rewardValue} {loyaltyTerm}
                              </span>
                              {appliedCount > 0 && (
                                <span className="ml-2 text-xs font-medium text-green-700 bg-green-100 px-2 py-0.5 rounded">
                                  Applied {appliedCount} time
                                  {appliedCount !== 1 ? 's' : ''}
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-gray-600 mt-1.5">
                              {getDescription(reward)}
                            </p>
                            {!canRedeem && (
                              <p className="text-xs text-red-500 mt-1.5">
                                Not enough points. Need{' '}
                                {Math.abs(remainingPoints)} more {loyaltyTerm}.
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 md:mt-0 md:ml-4 flex-shrink-0">
                        <div className="flex items-center space-x-3">
                          {appliedCount > 0 && (
                            <button
                              onClick={() => handleRemoveReward(reward)}
                              className="text-white bg-red-400 px-4 py-2 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors flex items-center"
                              title="Remove one application"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                          )}

                          <div className="flex flex-col items-center">
                            <div className="flex items-center space-x-2">
                              <select
                                value={selectedCounts[reward.id] || 1}
                                onChange={(e) =>
                                  setSelectedCounts({
                                    ...selectedCounts,
                                    [reward.id]: Number(e.target.value),
                                  })
                                }
                                className="px-2 py-1 rounded border border-gray-300"
                                disabled={!canRedeem || maxApplications <= 0}
                              >
                                {Array.from(
                                  { length: maxApplications },
                                  (_, i) => i + 1,
                                ).map((num) => (
                                  <option key={num} value={num}>
                                    {num}
                                  </option>
                                ))}
                              </select>

                              <button
                                onClick={() =>
                                  handleAddReward(
                                    reward,
                                    selectedCounts[reward.id] || 1,
                                  )
                                }
                                disabled={
                                  !canRedeem ||
                                  maxApplications <= 0 ||
                                  !canApplyReward(reward)
                                }
                                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center ${
                                  canRedeem &&
                                  maxApplications > 0 &&
                                  canApplyReward(reward)
                                    ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm'
                                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                }`}
                              >
                                <Plus className="w-4 h-4 mr-1" />
                                Apply
                              </button>
                            </div>
                            {maxApplications > 1 && (
                              <span className="text-xs text-gray-500 mt-1">
                                Can apply up to {maxApplications} times
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-8 bg-gray-50 rounded-lg border border-gray-200">
                <Gift className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">
                  No rewards available for your loyalty tier.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
          <div className="flex justify-end">
            <button
              onClick={onCloseModal}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>

      {/* Variant Selection Modal */}
      {showVariantModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-800">
                Select Variants for {selectedReward?.productName}
              </h3>
              <button
                onClick={() => setShowVariantModal(false)}
                className="p-1 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <VariantSelectionView />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoyaltyModal;
