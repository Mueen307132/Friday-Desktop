import { createSlice } from '@reduxjs/toolkit';
import {
  CalculateCharges,
  CalculateDealPrice,
  CalculatePrice,
  TaxAndDiscountCalculator,
  calculateLoyaltyPointsUsed,
  calculateTotalAmout,
  mergedArr,
} from 'utils/helper';
import { PAYMENT_METHOD_TYPE } from 'utils/types';
import { IStateCart } from './types';
import { InitialState } from './constant';

const initialState: IStateCart = InitialState;

const GetDiscountsFromState = (
  state: IStateCart,
  key:
    | 'orderLevelDiscountObject'
    | 'voucherLevelDiscountObject'
    | 'posLimitDiscountObject',
) => {
  return {
    discountRate: state[key]?.natureValue,
    discountNature: state[key]?.discountNature,
    discountId: state[key]?.discountId,
    type: state[key]?.discountType,
    discountName: state[key]?.discountName,
    natureValue: state[key]?.natureValue,
    maxAllowedTax: state[key]?.maxAllowedTax,
    minimumAmountForOrder: state[key]?.minimumAmountForOrder,
    productIds: 'productIds' in state[key] ? (state[key] as { productIds: string[] }).productIds : undefined,
  };
};

const RemoveFromItems = (items: Array<any>, id: number | string) => {
  return items.filter((obj) => obj.internalId !== id);
};

const RemoveOneFromItems = (items: Array<any>, id: number | string) => {
  let found = false;
  const itemCount = items.filter(
    (obj) => obj.internalId === id && !obj.dealId,
  ).length;
  let count = itemCount === 1 ? 1 : 0;

  const updatedArray = items.filter((obj) => {
    if (obj.internalId === id && !found && !obj.dealId) {
      if (count === 1) {
        found = true;
        return false;
      }
      count = 1; // Exclude the first occurrence
    }
    return true;
  });

  return updatedArray;
};

const getFilteredItem = (items: Array<any>, internalId: string) => {
  return items.filter((obj) => obj.internalId === internalId && !obj.dealId)[0];
};

function GetOverrideTax(state: IStateCart): {
  id: number;
  name: string;
  rate: number;
  value: number;
  applyForm: number;
  paymentMethod: string;
} | null {
  const {
    paymentMethod: { tax, taxApplicable, name },
  } = state;
  const isOverrideTax = taxApplicable;

  if (isOverrideTax) {
    return { ...tax, paymentMethod: tax?.name?.name || name };
  }
  return null;
}

const TaxCaluculatorObjectMapper = (
  state: IStateCart,
  action: { payload: { storeTaxes: any; exclusiveTax: boolean } },
  cartItems: Array<any>,
) => {
  const price = CalculatePrice({
    inputArray: cartItems,
  });

  return {
    cartItems,
    discounts: {
      totalPrice: price,
      discountsArray: [
        GetDiscountsFromState(state, 'orderLevelDiscountObject'),
        GetDiscountsFromState(state, 'voucherLevelDiscountObject'),
        GetDiscountsFromState(state, 'posLimitDiscountObject'),
      ],
    },
    storeTaxes: action.payload.storeTaxes,
    overRideTax: GetOverrideTax(state),
    exclusive: action.payload.exclusiveTax,
    deliveryModal: state.deliveryModal,
    orderType: state.orderType,
  };
};

const updateState = (state: IStateCart, exclusive: boolean) => {
  const { rate, value, applyForm } = state.paymentMethod.charges;
  state.totalItems = state.cartItems.length;
  state.mergedItems = mergedArr(state.cartItems);
  state.subTotal =
    CalculatePrice({
      inputArray: state.cartItems,
      deliveryModal: state.deliveryModal,
    }) + CalculateDealPrice(state.mergedItems);
  const totalAmount = calculateTotalAmout(
    state.subTotal,
    state.discount,
    exclusive ? state.tax : 0,
    0,
  );
  state.charges =
    state.paymentMethod.type === PAYMENT_METHOD_TYPE.CASH
      ? { chargesRate: 0, chargesValue: 0, totalCharges: 0 }
      : CalculateCharges(rate, value, applyForm, totalAmount);
  state.totalAmount = calculateTotalAmout(
    state.subTotal,
    state.discount,
    exclusive ? state.tax : 0,
    state.charges.totalCharges,
  );

  state.totalWithTip =
    state.totalAmount +
    (state.tip || 0) +
    (parseFloat(state.customDeliveryCharges?.toString() || '') || 0);
  state.loyaltyPointsUsed =
    calculateLoyaltyPointsUsed(state.loyaltyDiscounts, state.cartItems) || 0;
};

const cartSlice = createSlice({
  name: 'cartReducer',
  initialState,
  reducers: {
    toggleOrderSoruceModal: (state: IStateCart) => {
      state.orderSrcTypeModalVisible = !state.orderSrcTypeModalVisible;
    },
    setOrderSourceType: (state: IStateCart, action) => {
      state.orderSourceType = action.payload;
    },
    setOrderSourceId: (state: IStateCart, action) => {
      state.orderSoruceId = action.payload.id;
      state.orderSourceName = action.payload.name;
    },
    setOrderType: (state: IStateCart, action) => {
      state.orderType = action.payload;
    },
    setOrderLevelDiscount: (state: IStateCart, action) => {
      state.orderLevelDiscountObject = action.payload;
    },
    setPOSLimitDiscount: (state: IStateCart, action) => {
      state.posLimitDiscountObject = action.payload.posLimitDiscount;
      const requestable = TaxCaluculatorObjectMapper(state, action, [
        ...state.cartItems,
      ]);
      const { tax, items, discount } = TaxAndDiscountCalculator(requestable);
      state.tax = tax;
      state.cartItems = items;
      state.discount = discount;
      updateState(state, action.payload.exclusiveTax);
    },
    resetPOSLimitDiscount: (state: IStateCart, action) => {
      state.posLimitDiscountObject = {
        discountId: 0,
        discountName: '',
        discountNature: 0,
        natureValue: 0,
        discountType: 0,
        maxAllowedTax: 0,
        minimumAmountForOrder: 0,
        roleName: '',
        roleId: '',
        productIds: [],
      };
      const requestable = TaxCaluculatorObjectMapper(state, action, [
        ...state.cartItems,
      ]);
      const { tax, items, discount } = TaxAndDiscountCalculator(requestable);
      state.tax = tax;
      state.cartItems = items;
      state.discount = discount;
      updateState(state, action.payload.exclusiveTax);
    },
    setVoucherLevelDiscount: (state: IStateCart, action) => {
      state.voucherLevelDiscountObject = action.payload.orderLevelDiscount;
      const requestable = TaxCaluculatorObjectMapper(state, action, [
        ...state.cartItems,
      ]);
      const { tax, items, discount } = TaxAndDiscountCalculator(requestable);
      state.tax = tax;
      state.cartItems = items;
      state.discount = discount;
      updateState(state, action.payload.exclusiveTax);
    },

    resetVoucherLevelDiscount: (state: IStateCart, action) => {
      state.voucherLevelDiscountObject = {
        discountId: 0,
        discountName: '',
        discountNature: 0,
        natureValue: 0,
        discountType: 0,
        maxAllowedTax: 0,
        minimumAmountForOrder: 0,
      };
      const requestable = TaxCaluculatorObjectMapper(state, action, [
        ...state.cartItems,
      ]);
      const { tax, items, discount } = TaxAndDiscountCalculator(requestable);
      state.tax = tax;
      state.cartItems = items;
      state.discount = discount;
      updateState(state, action.payload.exclusiveTax);
    },

    setLoyaltyLevelDiscount: (state: IStateCart, action) => {
      const newDiscount = action.payload.loyaltyDiscountObject;

      if (newDiscount.rewardtype === 2) {
        // Type 2 (Free Product) → only one at a time
        state.loyaltyDiscounts = [newDiscount];
      } else {
        // Types 1, 3, 4 → can stack
        // Give each discount a unique id if not already
        const discountWithId = {
          ...newDiscount,
          _uid: Date.now() + Math.random(), // temp unique key
        };
        state.loyaltyDiscounts.push(discountWithId);
      }
      state.loyaltyPointsUsed = calculateLoyaltyPointsUsed(
        state.loyaltyDiscounts,
        state.cartItems,
      );
    },
    seedLoyaltyDiscounts: (state: IStateCart, action) => {
      state.loyaltyDiscounts = action.payload;

      state.loyaltyPointsUsed = calculateLoyaltyPointsUsed(
        state.loyaltyDiscounts,
        state.cartItems,
      );
    },
    removeLoyaltyLevelDiscount: (state: IStateCart, action) => {
      const idToRemove = action.payload; // pass _uid
      state.loyaltyDiscounts = state.loyaltyDiscounts.filter(
        (d) => d._uid !== idToRemove,
      );
      state.loyaltyPointsUsed = calculateLoyaltyPointsUsed(
        state.loyaltyDiscounts,
        state.cartItems,
      );
    },

    resetAllLoyaltyDiscounts: (state: IStateCart) => {
      state.loyaltyDiscounts = [];
      state.loyaltyPointsUsed = 0;
    },

    setPaymentMethod: (state: IStateCart, action) => {
      state.paymentMethod = action.payload.paymentMethod;
      if (state.totalItems !== 0) {
        const requestable = TaxCaluculatorObjectMapper(
          state,
          action,
          state.cartItems,
        );
        const { tax, items, discount } = TaxAndDiscountCalculator(requestable);
        state.tax = tax;
        state.cartItems = items;
        state.discount = discount;
        updateState(state, action.payload.exclusiveTax);
      }
    },
    addToCart: (state: IStateCart, action) => {
      const newCartItem = action.payload.cartItem;
      if (state.posLimitDiscountObject.discountId && newCartItem?.internalId) {
        if (!state.posLimitDiscountObject.productIds.includes(newCartItem.internalId)) {
          state.posLimitDiscountObject.productIds.push(newCartItem.internalId);
        }
      }
      const requestable = TaxCaluculatorObjectMapper(state, action, [
        ...state.cartItems,
        newCartItem,
      ]);

      const { tax, items, discount } = TaxAndDiscountCalculator(requestable);
      state.tax = tax;
      state.cartItems = items;
      state.discount = discount;
      updateState(state, action.payload.exclusiveTax);
    },
    removeFromCart: (state: IStateCart, action) => {
      const filteredItems = RemoveFromItems(
        state.cartItems,
        action.payload?.id,
      );
      const requestable = TaxCaluculatorObjectMapper(
        state,
        action,
        filteredItems,
      );
      const { tax, items, discount } = TaxAndDiscountCalculator(requestable);
      state.tax = tax;
      state.cartItems = items;
      state.discount = discount;
      updateState(state, action.payload.exclusiveTax);
      state.selectedCartItemIds = state.selectedCartItemIds.filter(
        (id) => id !== action.payload?.id,
      );
      state.posLimitDiscountObject.productIds = state.posLimitDiscountObject.productIds.filter(
        (id) => id !== action.payload?.id,
      );
    },
    changeProductModifiers: (state: IStateCart, action) => {
      const {
        internalId,
        newInternalId,
        modifiers,
        variant,
        optionLabel,
        optionKey,
        requiredQuantity,
        name,
        isDealProduct,
      } = action.payload;
      const { cartItems } = state;
      const updatedCartItems = cartItems.map((item) => {
        if (item?.internalId === internalId) {
          return {
            ...item,
            internalId: newInternalId,
            modifiers: modifiers,
            variant,
            name:modifiers?.length? `${name.split('(Customized)')[0]} (Customized)` : name.includes('(Customized)') ? name.split('(Customized)')[0]  : `${name}`,
            salePrice: variant.salePrice || item.salePrice,
            ...(optionLabel !== undefined ? { optionLabel } : {}),
            ...(optionKey !== undefined ? { optionKey } : {}),
            ...(requiredQuantity !== undefined ? { requiredQuantity } : {}),
            ...(isDealProduct !== undefined ? { isDealProduct } : {}),
          };
        }
        return item;
      });
      state.cartItems = updatedCartItems;
      const requestable = TaxCaluculatorObjectMapper(
        state,
        action,
        updatedCartItems,
      );
           // Keep selectedCartItemIds in sync when internalId changes.
      const selIdx = state.selectedCartItemIds.indexOf(internalId);
      if (selIdx >= 0) {
        state.selectedCartItemIds.splice(selIdx, 1, newInternalId);
      }
      // Keep posLimitDiscountObject.productIds in sync when internalId changes.
      const prodIdx = state.posLimitDiscountObject?.productIds?.indexOf(internalId);
      if (prodIdx >= 0) {
        state.posLimitDiscountObject.productIds.splice(prodIdx, 1, newInternalId);
      }
      const { tax, items, discount } = TaxAndDiscountCalculator(requestable);
      state.tax = tax;
      state.cartItems = items;
      state.discount = discount;
      updateState(state, action.payload.exclusiveTax);
 
    },
    removeDealFromCart: (state: IStateCart, action) => {
      const { cartItems } = state;
      const filteredItems = cartItems.filter(
        (item: {
          dealId?: number;
          dealCount?: number;
          dealInternalId?: string;
        }) => {
          return (
            !item.dealId ||
            !item.dealCount ||
            item?.dealInternalId !== action.payload?.id ||
            item?.dealCount !== action.payload?.count
          );
        },
      );
      const requestable = TaxCaluculatorObjectMapper(
        state,
        action,
        filteredItems,
      );
      const { tax, items, discount } = TaxAndDiscountCalculator(requestable);
      state.tax = tax;
      state.cartItems = items;
      state.discount = discount;
      updateState(state, action.payload.exclusiveTax);
    },
    updateProductNotes: (state: IStateCart, action) => {
      const { internalId, notes, exclusiveTax } = action.payload;
      const { cartItems } = state;
      const updatedCartItems = cartItems.map((item) => {
        if (item?.internalId === internalId) {
          return { ...item, notes };
        }
        return item;
      });

      // Return the updated state with modified cartItems
      state.cartItems = updatedCartItems;
      updateState(state, exclusiveTax);
    },
    repeatFromCart: (state: IStateCart, action) => {
      const filteredItem = getFilteredItem(state.cartItems, action.payload?.id);
      const newItem = {
        ...filteredItem,
        internalId: action.payload?.isDuplicate ? `${filteredItem.internalId}_copy_${Date.now()}` : filteredItem.internalId,
      };
      let insertIndex = -1;
      for (let i = state.cartItems.length - 1; i >= 0; i--) {
        if (state.cartItems[i].internalId === action.payload?.id && !state.cartItems[i].dealId) {
          insertIndex = i;
          break;
        }
      }
      const updatedItems = insertIndex >= 0
        ? [
            ...state.cartItems.slice(0, insertIndex + 1),
            newItem,
            ...state.cartItems.slice(insertIndex + 1),
          ]
        : [...state.cartItems, newItem];
      if (state.posLimitDiscountObject.discountId && newItem?.internalId) {
        if (!state.posLimitDiscountObject.productIds.includes(newItem.internalId)) {
          state.posLimitDiscountObject.productIds.push(newItem.internalId);
        }
      }
      const requestable = TaxCaluculatorObjectMapper(state, action, updatedItems);
      const { tax, items, discount } = TaxAndDiscountCalculator(requestable);
      state.tax = tax;
      state.cartItems = items;
      state.discount = discount;
      updateState(state, action.payload.exclusiveTax);
    },
    removeOneFromCart: (state: IStateCart, action) => {
      const filteredItems = RemoveOneFromItems(
        [...state.cartItems],
        action.payload?.id,
      );
      const requestable = TaxCaluculatorObjectMapper(
        state,
        action,
        filteredItems,
      );
      const { tax, items, discount } = TaxAndDiscountCalculator(requestable);
      state.tax = tax;
      state.cartItems = items;
      state.discount = discount;
      updateState(state, action.payload.exclusiveTax);
      // If the item was fully removed (no remaining with this id), deselect it.
      const stillExists = state.cartItems.some(
        (item: any) => item.internalId === action.payload?.id,
      );
      if (!stillExists) {
        state.selectedCartItemIds = state.selectedCartItemIds.filter(
          (id) => id !== action.payload?.id,
        );
        state.posLimitDiscountObject.productIds = state.posLimitDiscountObject.productIds?.filter(
          (id) => id !== action.payload?.id,
        );
      }
    },
    setNotes: (state: IStateCart, action) => {
      state.notes = action.payload;
    },
    setDeliveryNotes: (state: IStateCart, action) => {
      state.deliveryNotes = action.payload;
    },
    setEditedProductId: (state: IStateCart, action) => {
      state.editedId = action.payload;
    },
    toggleCartItemSelection: (state: IStateCart, action: { payload: string }) => {
      const id = action.payload;
      const idx = state.selectedCartItemIds.indexOf(id);
      if (idx >= 0) {
        state.selectedCartItemIds.splice(idx, 1);
      } else {
        state.selectedCartItemIds.push(id);
      }
    },
    clearCartItemSelection: (state: IStateCart) => {
      state.selectedCartItemIds = [];
    },
    setAllModifierDetailsOpen: (state: IStateCart, action) => {
      state.allModifierDetailsOpen = Boolean(action.payload);
    },
    toggleAllModifierDetailsOpen: (state: IStateCart) => {
      state.allModifierDetailsOpen = !state.allModifierDetailsOpen;
    },
    updateCartItemsSalePrices: (state: IStateCart, action) => {
      const {
        priceUpdates,
        storeTaxes,
        exclusiveTax,
      }: {
        priceUpdates: Array<{
          productId: number;
          variantId: number;
          salePrice: number;
        }>;
        storeTaxes: any;
        exclusiveTax: boolean;
      } = action.payload;

      if (!priceUpdates?.length) return;

      const priceMap = new Map<string, number>();
      priceUpdates.forEach(({ productId, variantId, salePrice }) => {
        priceMap.set(`${productId}_${variantId}`, salePrice);
      });

      let hasChanges = false;
      const updatedCartItems = state.cartItems.map((item) => {
        if (item.dealId) return item;
        const vid = item.variant?.id ?? 0;
        const key = `${item.id}_${vid}`;
        const newSalePrice = priceMap.get(key);
        if (newSalePrice == null || newSalePrice === 0) return item;
        const currentPrice = item.salePrice ?? item.variant?.salePrice ?? 0;
        if (Number(currentPrice) === Number(newSalePrice)) return item;
        hasChanges = true;
        return {
          ...item,
          salePrice: newSalePrice,
          ...(item.variant && {
            variant: { ...item.variant, salePrice: newSalePrice },
          }),
        };
      });

      if (!hasChanges) return;

      state.cartItems = updatedCartItems;
      const requestable = TaxCaluculatorObjectMapper(
        state,
        action,
        updatedCartItems,
      );
      const { tax, items, discount } = TaxAndDiscountCalculator(requestable);
      state.tax = tax;
      state.cartItems = items;
      state.discount = discount;
      updateState(state, exclusiveTax);
    },
    resetCart: (state: IStateCart) => {
      state.tax = initialState.tax;
      state.cartItems = initialState.cartItems;
      state.totalItems = initialState.totalAmount;
      state.subTotal = initialState.subTotal;
      state.mergedItems = initialState.mergedItems;
      state.loyaltyPointsUsed = initialState.loyaltyPointsUsed;
      state.discount = initialState.discount;
      state.totalAmount = initialState.totalAmount;
      state.charges = initialState.charges;
      state.changedAmount = initialState.changedAmount;
      (state.loyaltyDiscounts = initialState.loyaltyDiscounts),
        (state.paidAmount = initialState.paidAmount);
      state.pickupTime = '';
      state.orderType = 0;
      state.totalWithTip = 0;
      state.notes = '';
      state.deliveryNotes = '';
      state.isParkOrderAsComplete = false;
      state.parkItems = [];
      (state.tip = 0), (state.customDeliveryCharges = 0);
      state.taxInvoiceNumber = '';
      state.posLimitDiscountObject = {
        discountId: 0,
        discountName: '',
        discountNature: 0,
        natureValue: 0,
        discountType: 0,
        maxAllowedTax: 0,
        minimumAmountForOrder: 0,
        roleName: '',
        roleId: '',
        productIds: [],
      };
      state.editedId = null;
      state.selectedCartItemIds = [];
    },
    setPaidAmount: (state: IStateCart, action) => {
      state.paidAmount = action.payload;
      state.changedAmount = action.payload - state.totalWithTip;
    },
    setChangedForSplit: (state: IStateCart, action) => {
      state.changedAmount = action.payload;
    },
    setPickupTime: (state: IStateCart, action) => {
      state.pickupTime = action.payload;
    },
    setIsParkOrderAsComplete: (state: IStateCart, action) => {
      state.isParkOrderAsComplete = action.payload;
    },
    addtParkedOrderProduct: (state: IStateCart, action) => {
      state.parkItems = [...state.parkItems, action.payload];
    },
    resetParkItems: (state: IStateCart, action) => {
      state.parkItems = [];
    },
    setDeliveryPaymentModal: (state: IStateCart, action) => {
      state.deliveryModal = action.payload;
    },
    setCustomDeliveryCharges: (state: IStateCart, action) => {
      state.customDeliveryCharges = action.payload.charges;
      const requestable = TaxCaluculatorObjectMapper(state, action, [
        ...state.cartItems,
      ]);
      const { tax, items, discount } = TaxAndDiscountCalculator({
        ...requestable,
        orderType: action.payload.charges > 0 ? 2 : 0,
      });
      state.tax = tax;
      state.cartItems = items;
      state.discount = discount;
      updateState(state, action.payload.exclusiveTax);
    },
    setTaxInvoiceNumber: (state: IStateCart, action) => {
      state.taxInvoiceNumber = action.payload;
    },

    setTipVal: (state: IStateCart, action) => {
      state.tip =
        action.payload.tip.type === 'val'
          ? action.payload.tip.val
          : (state.subTotal * action.payload.tip.val) / 100;
      const requestable = TaxCaluculatorObjectMapper(
        state,
        action,
        state.cartItems,
      );
      const { tax, items, discount } = TaxAndDiscountCalculator(requestable);
      state.tax = tax;
      state.cartItems = items;
      state.discount = discount;
      updateState(state, action.payload.exclusiveTax);
    },

    setCartForCustomer: (state: IStateCart, action) => {
      state.cartItems = action.payload.cartItems;
      state.totalItems = action.payload.totalItems;
      state.orderType = action.payload.orderType;
      state.totalAmount = action.payload.totalAmount;
      (state.loyaltyPointsUsed = action.payload.loyaltyPointsUsed),
        (state.discount = action.payload.discount);
      state.tax = action.payload.tax;
      (state.totalWithTip = action.payload.totalWithTip),
        (state.tip = action.payload.tip),
        (state.subTotal = action.payload.subTotal);
      state.mergedItems = action.payload.mergedItems;
      state.paidAmount = action.payload.paidAmount;
      state.changedAmount = action.payload.changedAmount;
    },
  },
});

export const {
  addToCart,
  updateProductNotes,
  resetCart,
  removeFromCart,
  removeOneFromCart,
  repeatFromCart,
  setPaymentMethod,
  setOrderType,
  setOrderLevelDiscount,
  setPOSLimitDiscount,
  setNotes,
  setDeliveryNotes,
  setEditedProductId,
  toggleCartItemSelection,
  clearCartItemSelection,
  setAllModifierDetailsOpen,
  toggleAllModifierDetailsOpen,
  setPaidAmount,
  setPickupTime,
  setVoucherLevelDiscount,
  resetVoucherLevelDiscount,
  toggleOrderSoruceModal,
  setOrderSourceType,
  setOrderSourceId,
  updateCartItemsSalePrices,
  setIsParkOrderAsComplete,
  resetPOSLimitDiscount,
  removeDealFromCart,
  addtParkedOrderProduct,
  setCartForCustomer,
  setDeliveryPaymentModal,
  setCustomDeliveryCharges,
  setTaxInvoiceNumber,
  setTipVal,
  setChangedForSplit,
  setLoyaltyLevelDiscount,
  resetAllLoyaltyDiscounts,
  removeLoyaltyLevelDiscount,
  seedLoyaltyDiscounts,
  changeProductModifiers,
} = cartSlice.actions;
export const cartReducer = cartSlice.reducer;
