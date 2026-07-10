import { createApi } from '@reduxjs/toolkit/dist/query/react';
import { serverBaseQuery } from 'renderer/lib/store/BaseQuery/index';
// router.post('/clockIn', EmployeesController.employeeClockIn);
// router.put('/clockOut', EmployeesController.employeeClockOut);
const getCookedDataForEmployees = (dataArray: any[]) => {
  if (dataArray?.length) {
    dataArray?.sort((a, b) => a?.name?.localeCompare(b?.name));
    const groupedData: any = {};
    dataArray?.forEach((item) => {
      const firstLetter = item?.name?.charAt(0)?.toUpperCase();
      if (!groupedData[firstLetter]) {
        groupedData[firstLetter] = [];
      }
      groupedData[firstLetter]?.push(item);
    });
    const response = Object?.keys(groupedData ?? {})?.map((letter: string) => ({
      label: letter,
      data: groupedData[letter],
    }));
    return response;
  } else {
    return;
  }
};
export const employeeMasterSlaveApi = createApi({
  baseQuery: serverBaseQuery,
  tagTypes: ['employee'],
  reducerPath: 'employee/masterSlave/api',
  endpoints: (builder) => ({
    EmployeeClockIn: builder.mutation({
      query: (body: any) => ({
        url: `employee/clockIn/`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['employee'],
    }),

    EmployeeClockOut: builder.mutation({
      query: (body: any) => ({
        url: `employee/clockOut/`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['employee'],
    }),

    employeeById: builder.query({
      query: (employeeId: string) => ({
        url: `employee/details/${employeeId}`,
        method: 'GET',
      }),
      providesTags: ['employee'],
    }),
    fetchAllEmployees: builder.query({
      query: ({
        pageIndex,
        pageSize,
        SearchKeyword,
      }: {
        pageSize: number;
        pageIndex: number;
        SearchKeyword?: string;
      }) => ({
        url: `employee/all`,
        method: 'GET',
        params: { pageIndex, pageSize, SearchKeyword },
      }),
      transformResponse(baseQueryReturnValue: any) {
        const result = getCookedDataForEmployees(
          baseQueryReturnValue?.result ?? [],
        );

        return { ...baseQueryReturnValue, groupedData: result };
      },
    }),
    TodaysAttendanceByEmployee: builder.query({
      query: (employeeId: number) => ({
        url: `employee/attendance/${employeeId}`,
        method: 'GET',
      }),
      providesTags: ['employee'],
    }),
    EmployeesAttendance: builder.query({
      query: () => ({
        url: `employee/attendance`,
        method: 'GET',
      }),
      providesTags: ['employee'],
    }),

    EmployeesCount: builder.query({
      query: () => ({
        url: `employee/count`,
        method: 'GET',
      }),
    }),

    VerifyEmployee: builder.query({
      query: ({ pin }: { pin: number }) => ({
        url: `employee/verify/${pin}`,
        method: 'GET',
      }),
    }),

    EmployeeLogin: builder.mutation({
      query: ({ pin }: { pin: number }) => ({
        url: `employee/login`,
        method: 'POST',
        body: { pin },
      }),
    }),

    startTodayShift: builder.mutation({
      query: ({
        openingBalance,
        employeeId,
        isMaster,
      }: {
        isMaster: boolean;
        openingBalance?: any;
        employeeId?: any;
      }) => ({
        url: `employee/startTodayShift`,
        method: 'POST',
        body: { openingBalance, employeeId, isMaster },
      }),
    }),

    checkTodayOpenShift: builder.query({
      query: (employeeId: any) => ({
        url: `employee/checkTodayOpenShift/${employeeId}`,
        method: 'GET',
      }),
    }),
    verifyRefundRoles: builder.query({
      query: ({ pin }: { pin: string }) => ({
        url: `order/verifyRefundRole`,
        method: 'GET',
        params: { code: pin },
      }),
    }),
    //
  }),
});

export const {
  useEmployeeClockInMutation,
  useEmployeeClockOutMutation,
  useEmployeeByIdQuery,
  useEmployeesCountQuery,
  useEmployeesAttendanceQuery,
  useVerifyEmployeeQuery,
  useLazyVerifyEmployeeQuery,
  useTodaysAttendanceByEmployeeQuery,
  useFetchAllEmployeesQuery,
  useLazyFetchAllEmployeesQuery,
  useEmployeeLoginMutation,
  useStartTodayShiftMutation,
  useLazyCheckTodayOpenShiftQuery,
  useCheckTodayOpenShiftQuery,
  useLazyVerifyRefundRolesQuery,
} = employeeMasterSlaveApi;
