import { createApi } from '@reduxjs/toolkit/dist/query/react';
import { baseQueryWithReauth } from 'renderer/lib/store/BaseQuery/baseQueryWithReauth';
import { PRE_URL_PRODUCT_APP } from 'renderer/lib/store/BaseQuery/helper.baseQuery';

export const cartApi = createApi({
  baseQuery: baseQueryWithReauth,
  reducerPath: 'cart/api',
  endpoints: (build) => ({
    fetchOrderSoruce: build.query({
      query: () => {
        return {
          url: `${PRE_URL_PRODUCT_APP}/order-source/lookup`,
          method: 'GET',
        };
      },
    }),
  }),
});

export const { useFetchOrderSoruceQuery } = cartApi;
