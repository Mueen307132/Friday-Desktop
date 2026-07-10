import { createApi } from '@reduxjs/toolkit/dist/query/react';
import { serverBaseQuery } from 'renderer/lib/store/BaseQuery/index';
import { TERMINAL_CONFIG } from 'utils/types';

export const orderMasterSlaveApi = createApi({
  baseQuery: serverBaseQuery,
  tagTypes: ['order'],
  reducerPath: 'order/masterSlave/api',
  endpoints: (builder) => ({
    postNewOrder: builder.mutation({
      query: (body: any) => ({
        url: `order/create`,
        method: 'POST',
        body,
      }),
    }),

    advancePaidModifyCheckout: builder.mutation({
      query: (body: any) => ({
        url: `order/advancePaidModifyCheckout`,
        method: 'POST',
        body,
      }),
    }),

    orderById: builder.query({
      query: ({
        orderId,
        type,
        employeeId,
      }: {
        orderId: number;
        type?: any;
        employeeId?: any;
      }) => ({
        url: `order/details/${orderId}`,
        method: 'GET',
        params: { type, employeeId },
      }),
    }),

    printLastOrder: builder.query({
      query: () => ({
        url: `order/printLastOrder`,
        method: 'GET',
      }),
    }),

    printOrderByOrderDetails: builder.mutation({
      query: (body) => ({
        url: `order/printOrderById`,
        method: 'POST',
        body,
      }),
    }),

    orderTabsSummaryCount: builder.query({
      query: ({ type, employeeId }: { type: number; employeeId?: any }) => ({
        url: `order/fetchOrdersCountSummary`,
        method: 'GET',
        params: { type, employeeId },
      }),
      // providesTags: ['order'],
    }),

    DeleteOrder: builder.mutation({
      query: (orderId: number) => ({
        url: `order/delete/${orderId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['order'],
    }),

    fetchTransactionsHistory: builder.query({
      query: ({ orderType, searchString }) => ({
        url: 'order/fetchTransactionsHistory',
        method: 'GET',
        params: { type: orderType, searchString },
      }),
      providesTags: ['order'],
    }),

    advanceOrdersList: builder.query({
      query: () => ({
        url: 'order/advanceOrdersList',
        method: 'GET',
      }),
      transformResponse: (response: unknown) => {
        if (
          response &&
          typeof response === 'object' &&
          'status' in response &&
          (response as { status?: boolean }).status === false
        ) {
          return [];
        }
        return Array.isArray(response) ? response : [];
      },
      providesTags: ['order'],
    }),

    fetchOrdersByTypeAndPrep: builder.query({
      query: ({
        type,
        orderPreparationStatus,
        employeeId,
      }: {
        type?: number;
        orderPreparationStatus?: number;
        employeeId?: any;
      }) => ({
        url: `order/ordersByTypeAndPrep`,
        method: 'GET',
        params: { type, orderPreparationStatus, employeeId },
      }),
      providesTags: ['order'],
    }),
    updateOrderArrayPreparationStatus: builder.mutation({
      query: ({
        orderIds,
        orderPreparationStatus,
        employeeId,
        isPark,
      }: {
        orderIds?: number;
        orderPreparationStatus?: number;
        employeeId?: any;
        isPark?: any;
      }) => ({
        url: `order/updateOrderArrayPreparationStatus`,
        method: 'PUT',
        body: {
          orderIds,
          orderPreparationStatus,
          employeeId,
          isPark: isPark ? isPark : false,
        },
      }),
      invalidatesTags: ['order'],
    }),
    moveAdvanceOrderToKitchen: builder.mutation({
      query: ({
        orderId,
        employeeId,
      }: {
        orderId: number;
        employeeId?: any;
      }) => ({
        url: `order/moveAdvanceOrderToKitchen/${orderId}`,
        method: 'PUT',
        body: { employeeId },
      }),
      invalidatesTags: ['order'],
    }),
    updateRefundedOrderStatus: builder.mutation({
      query: ({
        productIds,
        orderId,
        employeeId,
      }: {
        productIds?: any;
        orderId?: number;
        employeeId?: any;
      }) => ({
        url: `order/updateRefundedStatus/${orderId}`,
        method: 'PUT',
        body: { productIds, employeeId },
      }),
      invalidatesTags: ['order'],
    }),
    updateReprintCountByOrder: builder.mutation({
      query: ({ orderId }: { orderId: number }) => ({
        url: `order/updateReprintCount/${orderId}`,
        method: 'PUT',
      }),
      invalidatesTags: ['order'],
    }),
    updatePaymentForUnpaid: builder.mutation({
      query: (body: {
        orderId: number;
        paymentMethodId: number;
        paymentMethodName: string;
        paymentMethodType: number;
        changedAmount: number;
        paidAmount: number;
        terminalConfig?: TERMINAL_CONFIG;
        gatewayPaymentAmount?: number;
      }) => ({
        url: `order/updatePaymentForUnpaid`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['order'],
    }),
    updateOrderCode: builder.mutation({
      query: () => ({
        url: `order/updateOrderCode`,
        method: 'POST',
      }),
      invalidatesTags: ['order'],
    }),
    storeShiftList: builder.query({
      query: () => ({
        url: `order/storeShiftList`,
        method: 'GET',
      }),
      providesTags: ['order'],
    }),
    //
  }),
});

export const {
  useFetchOrdersByTypeAndPrepQuery,
  useLazyFetchOrdersByTypeAndPrepQuery,
  useLazyFetchTransactionsHistoryQuery,
  useOrderByIdQuery,
  useLazyOrderByIdQuery,
  useDeleteOrderMutation,
  useOrderTabsSummaryCountQuery,
  useLazyOrderTabsSummaryCountQuery,
  useUpdateOrderArrayPreparationStatusMutation,
  useMoveAdvanceOrderToKitchenMutation,
  usePostNewOrderMutation,
  useAdvancePaidModifyCheckoutMutation,
  useUpdateRefundedOrderStatusMutation,
  usePrintLastOrderQuery,
  useLazyPrintLastOrderQuery,

  useAdvanceOrdersListQuery,
  useLazyAdvanceOrdersListQuery,

  usePrintOrderByOrderDetailsMutation,
  useUpdateReprintCountByOrderMutation,
  useUpdateOrderCodeMutation,
  useUpdatePaymentForUnpaidMutation,
  useStoreShiftListQuery,
  useLazyStoreShiftListQuery,
} = orderMasterSlaveApi;
