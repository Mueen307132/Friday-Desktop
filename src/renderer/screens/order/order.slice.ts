import {
  ORDER_ENTITY,
  ORDER_PAYMENT_ENTITY,
  ORDER_PREPARATION_STATUS,
  ORDER_TYPE,
} from 'utils/types';
import { createSlice } from '@reduxjs/toolkit';
import { resetCart } from '../cart/cart.slice';
import { CartItemState } from '../cart/types';
import { uniqueId } from 'lodash';
import { getPayment } from './helper.order';
import { number } from 'yup';

type IState = {
  createdOrder: (ORDER_ENTITY & { id: number }) | {};
  orderType: (typeof ORDER_TYPE)[keyof typeof ORDER_TYPE] | -1;
  orderPreprationStatus: (typeof ORDER_PREPARATION_STATUS)[keyof typeof ORDER_PREPARATION_STATUS];
  ordersTotal: {
    newOrder: number;
    parkOrders: number;
    inKitchen: number;
    readyToCollect: number;
    completed: number;
    cancelled: number;
  };
  refresh: boolean;
  paidFilter: 'all' | 'paid' | 'unpaid';
  splitBilling: number;
  splitBillingDetails: {
    type: number | null;
    typeName: string;
    bills: any;
  };
  searchText?: string;
};

const initialState: IState = {
  createdOrder: {},
  orderType: -1,
  orderPreprationStatus: ORDER_PREPARATION_STATUS.IN_KITCHEN,
  ordersTotal: {
    newOrder: 0,
    parkOrders: 0,
    inKitchen: 0,
    readyToCollect: 0,
    completed: 0,
    cancelled: 0,
  },
  refresh: false,
  paidFilter: 'all',
  splitBilling: 0,
  splitBillingDetails: { type: null, typeName: '', bills: [] },
  searchText: '',
};

const orderSlice = createSlice({
  name: 'order-reducer',
  initialState,
  reducers: {
    setCreatedOrder: (state: IState, action) => {
      state.createdOrder = action.payload;
    },
    setOrderTypeForStatus: (state: IState, action) => {
      state.orderType = action.payload;
    },
    setOrderPreprationStatus: (state: IState, action) => {
      state.orderPreprationStatus = action.payload;
    },
    setOrdersTotal: (state, action) => {
      state.ordersTotal = action.payload;
    },
    toggleRefresh: (state) => {
      state.refresh = !state.refresh;
    },
    setSplitBilling: (state: IState, action) => {
      state.splitBilling = action.payload;
    },
    setSearchText: (state: IState, action) => {
      state.searchText = action.payload;
    },
    setPaidFilter: (state: IState, action) => {
      state.paidFilter = action.payload;
    },
    setSplitType: (state: IState, action) => {
      state.splitBillingDetails = {
        type: action.payload.id,
        typeName: action.payload.name,
        bills: [],
      };
    },
    resetSplitBilling: (state: IState) => {
      state.splitBillingDetails = {
        type: null,
        typeName: '',
        bills: [],
      };
    },
    setSplitByEqual: (state: IState, action) => {
      state.splitBillingDetails = {
        ...state.splitBillingDetails,
        bills: action.payload,
      };
    },
    setSplitByAmount: (state: IState, action) => {
      state.splitBillingDetails = {
        ...state.splitBillingDetails,
        bills: [...state.splitBillingDetails.bills, action.payload],
      };
    },

    setSplitByItemsParts: (state: IState, action) => {
      state.splitBillingDetails = {
        ...state.splitBillingDetails,
        bills: Array(action.payload)
          .fill(1)
          .map((_, index) => {
            return { uniqueId: index + 1 };
          }),
      };
    },
    addToBillCart: (state: IState, action) => {
      const { uniqueId, data, priceExclusiveTax } = action.payload;
      const updatedBills = state.splitBillingDetails.bills?.map((bill: any) => {
        if (bill.uniqueId === uniqueId) {
          const updatedCartItems = bill.cartItems?.map((item: any) =>
            item.internalId === data.internalId
              ? { ...item, totalCount: item.totalCount + 1 }
              : item,
          );

          const productExists = bill.cartItems?.some(
            (item: any) => item.internalId === data.internalId,
          );
          const payment = getPayment(
            updatedCartItems
              ? productExists
                ? updatedCartItems
                : [...updatedCartItems, { ...data, totalCount: 1 }]
              : [{ ...data, totalCount: 1 }],
            priceExclusiveTax,
          );
          return {
            ...bill,
            cartItems: productExists
              ? updatedCartItems
              : bill.cartItems
                ? [...bill.cartItems, { ...data, totalCount: 1 }]
                : [{ ...data, totalCount: 1 }],
            status: 0,
            payment: payment,
          };
        }
        return bill;
      });

      return {
        ...state,
        splitBillingDetails: {
          ...state.splitBillingDetails,
          bills: updatedBills,
        },
      };
    },
    moveProductBetweenBills: (state: IState, action) => {
      const { sourceId, targetId, data, priceExclusiveTax } = action.payload;

      const updatedBills = state.splitBillingDetails.bills?.map((bill: any) => {
        if (bill.uniqueId === sourceId) {
          // Remove the product from the source bill
          const updatedCartItems = bill.cartItems
            ?.map((item: any) =>
              item.internalId === data.internalId
                ? { ...item, totalCount: item.totalCount - 1 }
                : item,
            )
            ?.filter((item: any) => item.totalCount > 0); // Remove items with totalCount <= 0

          const payment = getPayment(updatedCartItems || []);
          return {
            ...bill,
            cartItems: updatedCartItems,
            payment: payment,
          };
        }

        if (bill.uniqueId === targetId) {
          // Add the product to the target bill
          const updatedCartItems = bill.cartItems?.map((item: any) =>
            item.internalId === data.internalId
              ? { ...item, totalCount: item.totalCount + 1 }
              : item,
          );

          const productExists = bill.cartItems?.some(
            (item: any) => item.internalId === data.internalId,
          );

          const payment = getPayment(
            productExists
              ? updatedCartItems
              : [...(updatedCartItems || []), { ...data, totalCount: 1 }],
            priceExclusiveTax,
          );

          return {
            ...bill,
            cartItems: productExists
              ? updatedCartItems
              : [...(bill.cartItems || []), { ...data, totalCount: 1 }],
            payment: payment,
          };
        }

        // Return the bill unchanged if it's neither the source nor the target
        return bill;
      });

      return {
        ...state,
        splitBillingDetails: {
          ...state.splitBillingDetails,
          bills: updatedBills,
        },
      };
    },

    setSplitPaymentState: (state: IState, action) => {
      const { uniqueId, data } = action.payload;
      const updatedBills = state.splitBillingDetails.bills?.map((bill: any) => {
        if (bill.uniqueId === uniqueId) {
          return {
            ...bill,
            status: 1,
            payment: {
              ...bill.payment,
              paymentMethod: data.paymentMethod,
              chargedAmount: data.chargedAmount,
              changedAmount: data.changedAmount,
            },
          };
        }
        return bill;
      });
      return {
        ...state,
        splitBillingDetails: {
          ...state.splitBillingDetails,
          bills: updatedBills,
        },
      };
    },

    setTipValForBill: (state: IState, action) => {
      const { uniqueId, data } = action.payload;
      const updatedBills = state.splitBillingDetails.bills?.map((bill: any) => {
        if (bill.uniqueId === uniqueId) {
          return {
            ...bill,
            status: 0,
            payment: {
              ...bill.payment,
              tip:
                data.type === 'val'
                  ? data.val
                  : (bill.payment.subTotal * data.val) / 100,
              totalWithTip:
                bill.payment.total +
                (data.type === 'val'
                  ? data.val
                  : (bill.payment.subTotal * data.val) / 100 || 0),
            },
          };
        }
        return bill;
      });
      return {
        ...state,
        splitBillingDetails: {
          ...state.splitBillingDetails,
          bills: updatedBills,
        },
      };
    },
  },

  extraReducers: (builder) => {
    builder.addCase(resetCart, (state) => {
      state.createdOrder = {};
    });
  },
});

export const {
  setCreatedOrder,
  setOrderTypeForStatus,
  setOrderPreprationStatus,
  setOrdersTotal,
  toggleRefresh,
  setSplitBilling,
  setSplitType,
  setSplitByEqual,
  setSplitByAmount,
  setSplitByItemsParts,
  addToBillCart,
  setSplitPaymentState,
  resetSplitBilling,
  setTipValForBill,
  setSearchText,
  setPaidFilter,
  moveProductBetweenBills,
} = orderSlice.actions;
export const orderReducer = orderSlice.reducer;
