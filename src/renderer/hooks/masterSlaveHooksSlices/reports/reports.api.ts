import { createApi } from '@reduxjs/toolkit/dist/query/react';
import { serverBaseQuery } from 'renderer/lib/store/BaseQuery/index';

export const reportsMasterSlaveApi = createApi({
  baseQuery: serverBaseQuery,
  tagTypes: ['reports'],
  reducerPath: 'reports/masterSlave/api',
  endpoints: (builder) => ({
    GeneralReports: builder.query({
      query: (opening: any) => {
        return {
          url: `reports/general`,
          method: 'GET',
          params: opening,
        };
      },
    }),

    AdjustmentReports: builder.query({
      query: (opening: any) => {
        return {
          url: `reports/adjustment`,
          method: 'GET',
          params: opening,
        };
      },
    }),

    TotalSalesReports: builder.query({
      query: (opening: any) => {
        return {
          url: `reports/total`,
          method: 'GET',
          params: opening,
        };
      },
    }),

    drawerCloseStatus: builder.query({
      query: () => {
        return {
          url: `reports/drawerCloseStatus`,
          method: 'GET',
        };
      },
    }),

    generateXZReport: builder.query({
      query: (params) => {
        return {
          url: `reports/generateXZReport`,
          method: 'GET',
          params,
        };
      },
    }),

    getSalesSummary: builder.query({
      query: (params) => {
        return {
          url: `reports/getSalesSummary`,
          method: 'GET',
          params,
        };
      },
    }),

    modifiedSales: builder.query({
      query: (opening: any) => ({
        url: `reports/modifiedSales`,
        method: 'GET',
        params: opening,
      }),
    }),

    modifiedSalesList: builder.query({
      query: (opening: any) => ({
        url: `reports/modifiedSalesList`,
        method: 'GET',
        params: opening,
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
    }),
  }),
});

export const {
  useGeneralReportsQuery,
  useAdjustmentReportsQuery,
  useTotalSalesReportsQuery,
  useDrawerCloseStatusQuery,
  useGenerateXZReportQuery,
  useLazyGenerateXZReportQuery,
  useGetSalesSummaryQuery,
  useLazyDrawerCloseStatusQuery,
  useModifiedSalesQuery,
  useModifiedSalesListQuery,
} = reportsMasterSlaveApi;
