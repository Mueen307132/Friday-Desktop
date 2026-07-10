import { createApi } from '@reduxjs/toolkit/dist/query/react';
import { PAGINATION } from 'utils/types';
import { baseQueryWithReauth } from 'renderer/lib/store/BaseQuery/baseQueryWithReauth';
import { PRE_URL_CORE_APP } from 'renderer/lib/store/BaseQuery/helper.baseQuery';

export const employeeApi = createApi({
  baseQuery: baseQueryWithReauth,
  reducerPath: 'employee/api',
  tagTypes: ['employeeProfile'],

  endpoints: (build) => ({
    fetchEmployees: build.query({
      query({ page, pageSize, searchQuery }: PAGINATION) {
        return {
          url: `${PRE_URL_CORE_APP}/identity-user?SearchKeyword=${searchQuery}&PageIndex=${page}&PageSize=${pageSize}&SortOrder=0`,
          method: 'GET',
        };
      },
      transformResponse: (response: any, meta, arg) => {
        return { response, arg };
      },
    }),
    fetchEmployeesById: build.query({
      query(id) {
        return {
          url: `${PRE_URL_CORE_APP}/identity-user/${id}`,
          method: 'GET',
        };
      },
      providesTags: ['employeeProfile'],
    }),
    rolesLookUp: build.query({
      query() {
        return {
          url: `${PRE_URL_CORE_APP}/identity-role/lookup`,
          method: 'GET',
        };
      },
    }),
    storesLookUp: build.query({
      query() {
        return {
          url: `${PRE_URL_CORE_APP}/store/lookup`,
          method: 'GET',
        };
      },
    }),
    addEmployee: build.mutation({
      query(body) {
        return {
          url: `${PRE_URL_CORE_APP}/identity-user/pos-create-employee`,
          method: 'POST',
          body,
        };
      },
    }),
    editEmployee: build.mutation({
      query(body) {
        return {
          url: `${PRE_URL_CORE_APP}/identity-user/employee-information`,
          method: 'PUT',
          body,
        };
      },
    }),
    editEmployeeFull: build.mutation({
      query({ body, id }) {
        return {
          url: `${PRE_URL_CORE_APP}/identity-user/${id}`,
          method: 'PUT',
          body,
        };
      },
      invalidatesTags: ['employeeProfile'],
    }),
    syncEmployeesAttendance: build.mutation({
      query(body) {
        return {
          url: `${PRE_URL_CORE_APP}/employee-attendance/sync-employee-attedance`,
          method: 'POST',
          body,
        };
      },
    }),
    shiftList: build.query({
      query: (params: {
        StartDate: string;
        EndDate: string;
        StoreIds: string;
      }) => {
        return {
          url: `${PRE_URL_CORE_APP}/shift/shift-details-by-date`,
          method: 'GET',
          params,
        };
      },
      transformResponse(baseQueryReturnValue) {
        return [
          ...(baseQueryReturnValue as {
            employeeId: string;
            employeeName: string;
          }[]),
        ]?.map((items: { employeeId: string; employeeName: string }) => ({
          ...items,
          value: items?.employeeId,
          label: items?.employeeName,
          name: items?.employeeName,
        }));
      },
    }),
  }),
});

export const {
  useFetchEmployeesQuery,
  useFetchEmployeesByIdQuery,
  useAddEmployeeMutation,
  useEditEmployeeMutation,
  useSyncEmployeesAttendanceMutation,
  useRolesLookUpQuery,
  useStoresLookUpQuery,
  useEditEmployeeFullMutation,
  useShiftListQuery,
} = employeeApi;
