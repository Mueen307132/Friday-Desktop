import { createApi } from '@reduxjs/toolkit/dist/query/react';
import { serverBaseQuery } from 'renderer/lib/store/BaseQuery/index';

export const printMasterSlaveApi = createApi({
  baseQuery: serverBaseQuery,
  tagTypes: ['print'],
  reducerPath: 'printer/masterSlave/api',

  endpoints: (builder) => ({
    kitchPrinter: builder.mutation({
      query: (body: any) => {
        return {
          url: `kitchenPrinter/print`,
          method: 'POST',
          body: { data: body },
        };
      },
    }),
    PrintOrderById: builder.mutation({
      query: (body: any) => {
        return {
          url: `kitchenPrinter/printOrder`,
          method: 'POST',
          body,
        };
      },
    }),
    PrintersList: builder.query({
      query: () => {
        return {
          url: `kitchenPrinter/list`,
          method: 'GET',
        };
      },
    }),
    AllKitchenPrinters: builder.query({
      query: () => {
        return {
          url: `kitchenPrinter/allPrinters`,
          method: 'GET',
        };
      },
    }),

    PrintersWindowList: builder.query({
      query: () => {
        return {
          url: `kitchenPrinter/windowList`,
          method: 'GET',
        };
      },
    }),
    customerLabelPrinter: builder.mutation({
      query: ({ customerLabel }) => {
        return {
          url: `kitchenPrinter/printCustomerLabel`,
          method: 'POST',
          body: { customerLabel },
        };
      },
    }),
    sendEmailReceipt: builder.mutation({
      query: ({ email, receiptHtml }) => {
        return {
          url: `kitchenPrinter/sendEmailReceipt`,
          method: 'POST',
          body: { email, receiptHtml },
        };
      },
    }),
  }),
});

export const {
  useKitchPrinterMutation,
  usePrintOrderByIdMutation,
  usePrintersListQuery,
  useLazyPrintersListQuery,
  usePrintersWindowListQuery,
  useAllKitchenPrintersQuery,
  useCustomerLabelPrinterMutation,
  useSendEmailReceiptMutation,
} = printMasterSlaveApi;
