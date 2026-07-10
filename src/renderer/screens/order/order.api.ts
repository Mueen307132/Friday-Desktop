import { createApi } from '@reduxjs/toolkit/dist/query/react';
import { baseQueryWithReauth } from 'renderer/lib/store/BaseQuery/baseQueryWithReauth';
import { PRE_URL_ORDER_APP } from 'renderer/lib/store/BaseQuery/helper.baseQuery';

export const orderApi = createApi({
  baseQuery: baseQueryWithReauth,
  reducerPath: 'order/api',
  tagTypes: ['customers'],
  endpoints: (build) => ({
    getCustomerOrders: build.query({
      query({ customerId, pageIndex = 1 }) {
        return {
          url: `${PRE_URL_ORDER_APP}/order/by-customer/${customerId}`,
          method: 'GET',
          params: { PageIndex: pageIndex, PageSize: 10 },
        };
      },
      providesTags: (result, _err, { customerId, pageIndex }) =>
        result
          ? [
              { type: 'customers', id: customerId },
              { type: 'customers', id: `${customerId}-${pageIndex}` },
            ]
          : ['customers'],
    }),
  }),
});

export const { useGetCustomerOrdersQuery } = orderApi;
