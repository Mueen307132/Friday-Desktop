import { createApi } from '@reduxjs/toolkit/dist/query/react';
import { baseQueryWithReauth } from 'renderer/lib/store/BaseQuery/baseQueryWithReauth';
import {
  PRE_URL_PRODUCT_APP,
  PRE_URL_CORE_APP,
} from 'renderer/lib/store/BaseQuery/helper.baseQuery';

export const menuApi = createApi({
  baseQuery: baseQueryWithReauth,
  reducerPath: 'menu/api',
  endpoints: (build) => ({
    fetchMenu: build.query({
      query: (storeId) => {
        return {
          url: `${PRE_URL_PRODUCT_APP}/menu?storeId=${storeId}`,
          method: 'GET',
        };
      },
    }),
    fetchPOSLimitDiscounts: build.query({
      query: (storeId) => {
        return {
          url: `${PRE_URL_CORE_APP}/discount/role-discount/${storeId}`,
          method: 'GET',
        };
      },
    }),
    syncMenu: build.query({
      query: ({
        storeId,
        skipCount,
        maxResultCount,
      }: {
        storeId: number;
        skipCount: number;
        maxResultCount: number;
      }) => {
        return {
          url: `${PRE_URL_PRODUCT_APP}/menu/menu-products?storeId=${storeId}&skipCount=${skipCount}&maxResultCount=${maxResultCount}`,
          method: 'GET',
        };
      },
    }),

    fetchDiscountByStore: build.query({
      query: ({
        storeId,
        tenantId,
      }: {
        storeId: number;
        tenantId: string;
      }) => ({
        url: `${PRE_URL_CORE_APP}/discount/by-store?storeId=${storeId}&tenantId=${tenantId}`,
        method: 'GET',
      }),
    }),
    syncStoreSettings: build.query({
      query: (storeId: number) => {
        return {
          url: `/api/app/store/store-settings?storeId=${storeId}&skipCount=0&maxResultCount=10000`,
          method: 'GET',
        };
      },
    }),
    syncDeals: build.query({
      query: (storeId: number) => {
        return {
          url: `/api/app/deals/deals?storeId=${storeId}&skipCount=0&maxResultCount=10000`,
          method: 'GET',
        };
      },
    }),

    getModifiers: build.query({
      query: (storeId: number) => {
        return {
          url: `${PRE_URL_PRODUCT_APP}/modifier?PageIndex=1&PageSize=1000`,
          method: 'GET',
        };
      },
    }),
    getProductOptions: build.query({
      query: (storeId: number) => {
        return {
          url: `${PRE_URL_PRODUCT_APP}/product-option?PageIndex=1&PageSize=1000`,
          method: 'GET',
        };
      },
    }),
  }),
});

export const {
  useLazyFetchMenuQuery,
  useLazyFetchPOSLimitDiscountsQuery,
  useLazySyncMenuQuery,
  useLazyFetchDiscountByStoreQuery,
  useLazySyncStoreSettingsQuery,
  useLazySyncDealsQuery,
  useLazyGetModifiersQuery,
  useLazyGetProductOptionsQuery,
} = menuApi;
