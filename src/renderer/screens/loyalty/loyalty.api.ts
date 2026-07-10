import { createApi } from '@reduxjs/toolkit/dist/query/react';
import { baseQueryWithReauth } from 'renderer/lib/store/BaseQuery/baseQueryWithReauth';
import { PRE_URL_CORE_APP } from 'renderer/lib/store/BaseQuery/helper.baseQuery';

export const loyaltyApi = createApi({
  baseQuery: baseQueryWithReauth,
  reducerPath: 'loyalty/api',
  tagTypes: ['loyalty'],
  endpoints: (build) => ({
    getLoyaltySettings: build.query({
      query() {
        return {
          url: `${PRE_URL_CORE_APP}/loyalty-setting`,
          method: 'GET',
        };
      },
      providesTags: ['loyalty'],
    }),
    getPromotionsByStoreId: build.query({
      query(storeId) {
        return {
          url: `${PRE_URL_CORE_APP}/promotion/${storeId}/by-store-id`,
          method: 'GET',
        };
      },
    }),
    syncLoyaltyPoints: build.mutation({
      query(body) {
        return {
          url: `${PRE_URL_CORE_APP}/customer/adjust-loyalty-points`,
          method: 'POST',
          body,
        };
      },
    }),
  }),
});

export const {
  useLazyGetLoyaltySettingsQuery,
  useSyncLoyaltyPointsMutation,
  useLazyGetPromotionsByStoreIdQuery,
} = loyaltyApi;
