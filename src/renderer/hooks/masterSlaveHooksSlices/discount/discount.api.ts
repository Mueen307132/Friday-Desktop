import { createApi } from '@reduxjs/toolkit/dist/query/react';
import { serverBaseQuery } from 'renderer/lib/store/BaseQuery/index';

export const discountMasterSlaveApi = createApi({
  baseQuery: serverBaseQuery,
  tagTypes: ['discount'],
  reducerPath: 'discount/masterSlave/api',
  endpoints: (builder) => ({
    ValidOrderDiscount: builder.query({
      query: () => {
        return {
          url: `discount/validOrderDiscount`,
          method: 'GET',
        };
      },
    }),

    validPOSLimitDiscount: builder.query({
      query: ({ role }: { role?: string }) => {
        return {
          url: `discount/validPOSLimitDiscount`,
          method: 'GET',
          params: { role },
        };
      },
    }),

    validProductDiscount: builder.query({
      query: ({ productId }: { productId: any }) => {
        return {
          url: `discount/validProductDiscount/${productId}`,
          method: 'GET',
        };
      },
    }),
    //
    validVariantDiscount: builder.query({
      query: ({
        productId,
        variantId,
      }: {
        productId?: any;
        variantId?: any;
      }) => {
        return {
          url: `discount/validVariantDiscount`,
          method: 'GET',
          params: { productId, variantId },
        };
      },
    }),

    validVoucherDiscount: builder.query({
      query: () => {
        return {
          url: `discount/validVoucherDiscount`,
          method: 'GET',
        };
      },
    }),
  }),
});

export const {
  useValidOrderDiscountQuery,
  useLazyValidOrderDiscountQuery,
  useValidPOSLimitDiscountQuery,
  useLazyValidPOSLimitDiscountQuery,
  useValidProductDiscountQuery,
  useLazyValidProductDiscountQuery,
  useValidVariantDiscountQuery,
  useLazyValidVariantDiscountQuery,
  useValidVoucherDiscountQuery,
  useLazyValidVoucherDiscountQuery,
} = discountMasterSlaveApi;
