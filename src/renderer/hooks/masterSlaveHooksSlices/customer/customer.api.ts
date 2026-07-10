import { createApi } from '@reduxjs/toolkit/dist/query/react';
import { serverBaseQuery } from 'renderer/lib/store/BaseQuery/index';

export const customerMasterSlaveApi = createApi({
  baseQuery: serverBaseQuery,
  tagTypes: ['customer'],
  reducerPath: 'customer/masterSlave/api',

  endpoints: (builder) => ({
    fetchAllCustomers: builder.query({
      query: ({
        pageIndex,
        pageSize,
        SearchKeyword,
      }: {
        pageSize: number;
        pageIndex: number;
        SearchKeyword?: string;
      }) => ({
        url: `customer`,
        method: 'GET',
        params: { pageIndex, pageSize, SearchKeyword },
      }),
      transformResponse(baseQueryReturnValue: any) {
        const result = baseQueryReturnValue?.result?.map((items: any) => ({
          ...items,
          customerName: `${items?.firstName} ${items?.lastName ? items?.lastName : ''}`,
        }));
        return { ...baseQueryReturnValue, result };
      },
      providesTags: ['customer'],
    }),

    customerById: builder.query({
      query: (customerId: number) => ({
        url: `customer/details/${customerId}`,
        method: 'GET',
      }),
      providesTags: ['customer'],
    }),
    seedCustomers: builder.mutation({
      query: (data) => ({
        url: `customer/seed`,
        method: 'POST',
        body: data,
      }),
    }),
  }),
});

export const {
  useFetchAllCustomersQuery,
  useLazyFetchAllCustomersQuery,
  useLazyCustomerByIdQuery,
  useSeedCustomersMutation,
} = customerMasterSlaveApi;
