import { createApi } from '@reduxjs/toolkit/dist/query/react';
import { serverBaseQuery } from 'renderer/lib/store/BaseQuery/index';

export const menuMasterSlaveApi = createApi({
  baseQuery: serverBaseQuery,
  tagTypes: ['menu'],
  reducerPath: 'menu/masterSlave/api',
  endpoints: (builder) => ({
    fetchItemGroups: builder.query({
      query: () => ({
        url: 'menu/itemGroups',
        method: 'GET',
      }),
      /** Keep menu metadata in cache so navigation does not wait on HTTP every time. */
      keepUnusedDataFor: 86_400,
    }),

    fetchCategory: builder.query({
      query: (ItemGroupId: any) => ({
        url: `menu/category/${ItemGroupId}`,
        method: 'GET',
      }),
      keepUnusedDataFor: 86_400,
    }),

    fetchDeals: builder.query({
      query: () => ({
        url: 'menu/deals',
        method: 'GET',
      }),
      keepUnusedDataFor: 86_400,
    }),

    fetchModifierByProduct: builder.query({
      query: (productId: any) => ({
        url: `menu/modifierByProduct/${productId}`,
        method: 'GET',
      }),
    }),

    fetchModifierByVariant: builder.query({
      query: ({
        productId,
        variantId,
      }: {
        productId: any;
        variantId: number;
      }) => ({
        url: `menu/modifierByVariant`,
        method: 'GET',
        params: { productId, variantId },
      }),
    }),

    dealsData: builder.query({
      query: ({
        productId,
        variantId,
        dealId,
      }: {
        productId: number;
        variantId: number;
        dealId: number;
      }) => ({
        url: `menu/dealsData`,
        method: 'GET',
        params: { productId, variantId, dealId },
      }),
    }),

    fetchModifierValueByModifier: builder.query({
      query: ({ modifierId }: { modifierId: any }) => ({
        url: `menu/modifierValueByModifier`,
        method: 'GET',
        params: { modifierId },
      }),
    }),

    fetchModifierSubValue: builder.query({
      query: ({
        modifierId,
        modifierValueId,
      }: {
        modifierId: number;
        modifierValueId: number;
      }) => ({
        url: `menu/modifierSubValue`,
        method: 'GET',
        params: { modifierId, modifierValueId },
      }),
    }),
    fetchProductById: builder.query({
      query: ({ productId }: { productId: number }) => ({
        url: `menu/productById`,
        method: 'GET',
        params: { productId },
      }),
    }),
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
    }),

    fetchProductVariantsOptions: builder.query({
      query: ({
        productId,
        variantId,
        orderSourceId,
      }: {
        productId: number | null;
        orderSourceId: number;
        variantId?: number;
      }) => ({
        url: `menu/productVariantsOptions`,
        method: 'GET',
        params: { productId, variantId, orderSourceId },
      }),
      keepUnusedDataFor: 86_400,
    }),

    fetchProductsByCategoryId: builder.query({
      query: ({ categoryId }: { categoryId: number }) => ({
        url: `menu/productsByCategoryId/${categoryId}`,
        method: 'GET',
      }),
    }),
    fetchModifiersForSeeding: builder.query({
      query: ({ productId, variantId, compulsory }: any) => ({
        url: `menu/getSeedingDataForModifiers`,
        method: 'GET',
        params: {
          productId: productId,
          variantId: variantId || 0,
          compulsory: compulsory || false,
        },
      }),
      serializeQueryArgs: ({ endpointName, queryArgs }) => {
        const normalizedProductId = Number(queryArgs?.productId) || 0;
        const normalizedVariantId = Number(queryArgs?.variantId) || 0;
        const normalizedCompulsory = Boolean(queryArgs?.compulsory);
        return `${endpointName}-${normalizedProductId}-${normalizedVariantId}-${normalizedCompulsory}`;
      },
      /** Keep seeding data warm to avoid re-fetching while navigating the modifier flow. */
      keepUnusedDataFor: 86_400,
    }),
    fetchProductsByCategoryOrderSourceItems: builder.query({
      query: ({
        categoryId,
        itemGroupId,
        orderSourceId,
        orderType,
        type = 'products',
      }: {
        categoryId: number;
        itemGroupId?: number;
        orderSourceId?: number;
        orderType?: number;
        type?: 'products' | 'deals';
      }) => ({
        url: `menu/productsByCategoryOrderSourceItems`,
        method: 'GET',
        params: { itemGroupId, categoryId, orderSourceId, type, orderType },
      }),
    }),

    fetchDealsProductsByCategory: builder.query({
      query: ({ categoryId }: { categoryId: number }) => ({
        url: `menu/dealsProductsByCategory`,
        method: 'GET',
        params: { categoryId },
      }),
    }),

    kitchPrinter: builder.mutation({
      query: (body: any) => {
        return {
          url: `kitchenPrinter/print`,
          method: 'POST',
          body: { data: body },
        };
      },
    }),

    fetchProductsWithVariants: builder.mutation({
      query: (products: Array<{ productId: number; variantId?: number }>) => {
        return {
          url: `menu/productsWithVariants`,
          method: 'POST',
          body: { products },
        };
      },
    }),
    fetchByUniqueIdsAndOrder: builder.mutation({
      query: (payload: {
        uniqueIds: Array<{ productId: number; variantId: number }>;
        orderType?: number;
        orderSource?: number;
      }) => {
        return {
          url: `menu/uniqueIdsWithOrderContext`,
          method: 'POST',
          body: payload,
        };
      },
    }),
    fetchRightModifiersFromSelection: builder.mutation({
      query: (payload: { productId: number; selectionNames: string[] }) => {
        return {
          url: `menu/rightModifiersFromSelection`,
          method: 'POST',
          body: payload,
        };
      },
    }),
    fetchProductByName: builder.query({
      query: ({ name }) => {
        return {
          url: `menu/productByName/${name}`,
          method: 'GET',
        };
      },
      providesTags: ['menu'],
    }),
    fetchProductForSlice: builder.query({
      query: () => ({
        url: `menu/getAllProductsForSlice`,
        method: 'GET',
      }),
      providesTags: ['menu'],
    }),
    fetchProductsWithModifiers: builder.query({
      query: () => ({
        url: `menu/getAllProductsWithModifiers`,
        method: 'GET',
      }),
      keepUnusedDataFor: 86_400,
    }),
    fetchModifiers: builder.query({
      query: () => ({
        url: `menu/modifiers`,
        method: 'GET',
      }),
      providesTags: ['menu'],
    }),
  }),
});

export const {
  useFetchItemGroupsQuery,
  useFetchCategoryQuery,
  useFetchDealsQuery,
  useFetchModifierByProductQuery,
  useFetchModifierByVariantQuery,
  useLazyFetchModifierByVariantQuery,
  useFetchModifierSubValueQuery,
  useFetchModifierValueByModifierQuery,
  useLazyFetchProductByIdQuery,
  useLazyFetchProductVariantsOptionsQuery,
  useFetchProductVariantsOptionsQuery,
  useFetchProductsByCategoryIdQuery,
  useLazyFetchProductsByCategoryIdQuery,
  useFetchProductsByCategoryOrderSourceItemsQuery,
  useLazyFetchProductsByCategoryOrderSourceItemsQuery,
  useLazyFetchDealsProductsByCategoryQuery,
  useFetchDealsProductsByCategoryQuery,
  useDealsDataQuery,
  useLazyDealsDataQuery,
  useFetchModifiersForSeedingQuery,
  useLazyFetchModifiersForSeedingQuery,
  useKitchPrinterMutation,
  useFetchProductsWithVariantsMutation,
  useFetchByUniqueIdsAndOrderMutation,
  useFetchRightModifiersFromSelectionMutation,
  useLazyFetchProductByNameQuery,
  useFetchProductForSliceQuery,
  useLazyFetchProductForSliceQuery,
  useFetchProductsWithModifiersQuery,
  useFetchModifiersQuery,
} = menuMasterSlaveApi;
