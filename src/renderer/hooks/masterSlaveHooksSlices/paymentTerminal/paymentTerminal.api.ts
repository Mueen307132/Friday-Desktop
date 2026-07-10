import { createApi } from '@reduxjs/toolkit/dist/query/react';
import baseQuery from 'renderer/lib/store/BaseQuery/index';

export interface TerminalConfig {
  id: number;
  storeId: number;
  terminalId: number;
  ipAddress: string;
  port: number;
  timeoutSeconds: number;
  terminalName: string;
  ecrId: string;
  isActive: boolean;
}

const BASE = 'order/api/app/payment-terminal';

export const paymentTerminalApi = createApi({
  baseQuery: baseQuery,
  tagTypes: ['terminalConfig'],
  reducerPath: 'paymentTerminal/api',
  endpoints: (builder) => ({
    // GET /configs — list terminals for a store
    getTerminalConfigs: builder.query<TerminalConfig[], { storeId: number }>({
      query: ({ storeId }:{ storeId: number }) => ({
        url: `${BASE}/configs/${storeId}`,
        method: 'GET',
      }),
      providesTags: ['terminalConfig'],
    }),
  }),
});

export const {
  useGetTerminalConfigsQuery,
  useLazyGetTerminalConfigsQuery,
} = paymentTerminalApi;
