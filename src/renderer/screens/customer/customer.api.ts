import { createApi } from '@reduxjs/toolkit/dist/query/react';
import { baseQueryWithReauth } from 'renderer/lib/store/BaseQuery/baseQueryWithReauth';
import { PRE_URL_CORE_APP } from 'renderer/lib/store/BaseQuery/helper.baseQuery';
import { PAGINATION } from 'utils/types';

export const customerApi = createApi({
  baseQuery: baseQueryWithReauth,
  reducerPath: 'customer/api',
  tagTypes: ['customers'],
  endpoints: (build) => ({
    addCustomer: build.mutation({
      query(body) {
        return {
          url: `${PRE_URL_CORE_APP}/customer`,
          method: 'POST',
          body,
        };
      },
      invalidatesTags: ['customers'],
    }),
    editCustomer: build.mutation({
      query(body) {
        return {
          url: `${PRE_URL_CORE_APP}/customer`,
          method: 'PUT',
          body,
        };
      },
      invalidatesTags: ['customers'],
    }),
    fetchCustomers: build.query({
      query({ page, pageSize, searchQuery }: PAGINATION) {
        return {
          url: `${PRE_URL_CORE_APP}/customer/filter-customers?SearchKeyword=${searchQuery}&PageIndex=${page}&PageSize=${pageSize}&SortOrder=0`,
          method: 'GET',
        };
      },
      providesTags: ['customers'],
      transformResponse: (response: any, meta, arg) => {
        return { response, arg };
      },
    }),
    fetchCustomerById: build.query({
      query(id) {
        return {
          url: `${PRE_URL_CORE_APP}/customer/${id}`,
          method: 'GET',
        };
      },
      providesTags: ['customers'],
    }),
    fetchCustomerByRecordId: build.query({
      query({ id }) {
        return {
          url: `${PRE_URL_CORE_APP}/customer/by-external-id/${id}`,
          method: 'GET',
        };
      },
      providesTags: ['customers'],
    }),
    fetchAllCustomers: build.query({
      query() {
        return {
          url: `${PRE_URL_CORE_APP}/customer/filter-customers?SearchKeyword=&PageIndex=${1}&PageSize=${10000}&SortOrder=0`,
          method: 'GET',
        };
      },
      transformResponse: (response: any, meta, arg) => {
        return { response, arg };
      },
    }),
  }),
});

export const {
  useAddCustomerMutation,
  useFetchCustomersQuery,
  useFetchAllCustomersQuery,
  useFetchCustomerByIdQuery,
  useLazyFetchCustomerByIdQuery,
  useEditCustomerMutation,
  useFetchCustomerByRecordIdQuery,
} = customerApi;
