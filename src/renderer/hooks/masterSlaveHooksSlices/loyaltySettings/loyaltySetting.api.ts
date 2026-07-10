import { createApi } from '@reduxjs/toolkit/dist/query/react';
import { serverBaseQuery } from 'renderer/lib/store/BaseQuery/index';

export const loyaltySettingMasterSlaveApi = createApi({
  baseQuery: serverBaseQuery,
  tagTypes: ['loyalty'],
  reducerPath: 'loyaltySettings/masterSlave/api',

  endpoints: (builder) => ({
    getRewardsListing: builder.query({
      query: (tierName: any) => ({
        url: `/loyalty/loyaltyRewards`,
        method: 'GET',
        params: { tierName },
      }),
      providesTags: ['loyalty'],
    }),
    getEarningsisting: builder.query({
      query: (tierName: any) => ({
        url: `/loyalty/loyaltyPointsEarning`,
        method: 'GET',
        params: { tierName },
      }),
      providesTags: ['loyalty'],
    }),
  }),
});

export const { useGetRewardsListingQuery, useGetEarningsistingQuery } =
  loyaltySettingMasterSlaveApi;
