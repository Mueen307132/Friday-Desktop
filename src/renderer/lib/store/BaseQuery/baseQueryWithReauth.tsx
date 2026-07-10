import {
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
} from '@reduxjs/toolkit/query';
import baseQuery from '.';

export const getUniqueIndentifier = async (): Promise<string> => {
  const MAC_ADDRESS = await window.app.getMacAddress();
  return MAC_ADDRESS;
};

export const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);
  if (result.error && result.error.status === 401) {
    const uniqueIdentifier = `${await getUniqueIndentifier()}`;
    const tokensRes = await window.app.getFromStorage('token');
    const tokens = await JSON.parse(tokensRes);
    const searchParams = new URLSearchParams();
    searchParams.append('grant_type', 'password');
    searchParams.append('username', 'test');
    searchParams.append('password', 'test');
    searchParams.append('mac_address', uniqueIdentifier);
    searchParams.append('client_id', 'Terminal_App');
    searchParams.append('client_secret', '1q2w3e*');
    searchParams.append(
      'scope',
      'openid CoreApp Order Terminal offline_access',
    );
    searchParams.append('terminal_code', tokens?.terminalPin);
    //changeHere
    const rawResponse = await fetch(
      // `https://login.secure.fposclients.com/connect/token`,
      `https://auth.preprod.fridaypos.com/connect/token`,

      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: searchParams.toString(),
      },
    );
    const content = await rawResponse.json();
    if (!content.error) {
      const tokenPayload = {
        access_token: content?.access_token,
        refresh_token: content?.refresh_token,
        terminalPin: tokens.terminalPin,
      };
      await window.app.setIntoStorage({
        key: 'token',
        value: JSON.stringify(tokenPayload),
      });

      result = await baseQuery(args, api, extraOptions);

      return result;
    }
    return result;
  }
  return result;
};
