import { createApi } from '@reduxjs/toolkit/dist/query/react';
import { baseQuerySSO } from 'renderer/lib/store/BaseQuery';

export const terminalLoginApi = createApi({
  baseQuery: baseQuerySSO,
  reducerPath: 'otp/api',
  endpoints: (build) => ({
    terminalLogin: build.mutation({
      query(data: { uniqueIdentifier: string; terminalCode: string }) {
        const searchParams = new URLSearchParams();
        searchParams.append('grant_type', 'password');
        searchParams.append('username', 'test');
        searchParams.append('password', 'test');
        searchParams.append('mac_address', data?.uniqueIdentifier);
        searchParams.append('client_id', 'Terminal_App');
        searchParams.append('client_secret', '1q2w3e*');
        searchParams.append(
          'scope',
          'openid CoreApp Order Terminal offline_access',
        );
        searchParams.append('terminal_code', data.terminalCode);
        return {
          url: '/connect/token',
          method: 'POST',
          body: searchParams.toString(),
        };
      },
    }),
  }),
});

export const { useTerminalLoginMutation } = terminalLoginApi;
