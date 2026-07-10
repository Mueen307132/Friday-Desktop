import { createApi } from '@reduxjs/toolkit/dist/query/react';
import { baseQueryWithReauth } from 'renderer/lib/store/BaseQuery/baseQueryWithReauth';
import { PRE_URL_CORE_APP } from 'renderer/lib/store/BaseQuery/helper.baseQuery';

export const storeApi = createApi({
  baseQuery: baseQueryWithReauth,
  reducerPath: 'store/api',
  endpoints: (build) => ({
    fetchStore: build.query({
      query: (storeId: number) => {
        return {
          url: `${PRE_URL_CORE_APP}/pos-store?storeId=${storeId}`,
          method: 'GET',
        };
      },
    }),
    fetchTerminalInfo: build.query({
      query: (terminalId) => {
        return {
          url: `${PRE_URL_CORE_APP}/terminal/terminal-info-by-code?terminalCode=${terminalId}`,
          method: 'GET',
        };
      },
    }),
    updateTerminalIpAddress: build.mutation<
      void,
      { id: number; terminalCode: string; ipAddress: string }
    >({
      query: (body) => ({
        url: `${PRE_URL_CORE_APP}/terminal/ip-address`,
        method: 'PUT',
        body,
      }),
    }),
  }),
});

export const {
  useLazyFetchStoreQuery,
  useLazyFetchTerminalInfoQuery,
  useUpdateTerminalIpAddressMutation,
} = storeApi;
