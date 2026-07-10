import { createApi } from '@reduxjs/toolkit/dist/query/react';
import { serverBaseQuery } from 'renderer/lib/store/BaseQuery/index';

export const cashExpenseMasterSlaveApi = createApi({
  baseQuery: serverBaseQuery,
  tagTypes: ['expenses'],
  reducerPath: 'cashExpense/masterSlave/api',

  endpoints: (builder) => ({
    getExpensesListing: builder.query({
      query: () => ({
        url: `expenses`,
        method: 'GET',
      }),
      providesTags: ['expenses'],
    }),
    createCashExpense: builder.mutation({
      query: (data) => ({
        url: `expenses/create`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['expenses'],
    }),
    deleteExpenseByQuery: builder.mutation({
      query: (id: number) => ({
        url: `expenses/delete/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['expenses'],
    }),
  }),
});

export const {
  useCreateCashExpenseMutation,
  useDeleteExpenseByQueryMutation,
  useGetExpensesListingQuery,
} = cashExpenseMasterSlaveApi;
