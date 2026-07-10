/* eslint-disable camelcase */
import { fetchBaseQuery } from '@reduxjs/toolkit/dist/query/react';
import discoverServer from 'renderer/screens/auth/serverServiceFinder';

//changeHere
// const API_BASE_URL = 'https://gateway.secure.fposclients.com';
const API_BASE_URL = 'https://gateway.preprod.fridaypos.com';

const baseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  prepareHeaders: async (headers) => {
    const tokens = await window.app.getFromStorage('token');
    if (tokens) {
      const { access_token } = await JSON.parse(tokens);
      headers.set('Authorization', `Bearer ${access_token}`);
    }
    return headers;
  },
});
export default baseQuery;

// const API_BASE_URL_SSO = 'https://login.secure.fposclients.com';
const API_BASE_URL_SSO = 'https://auth.preprod.fridaypos.com';

export const baseQuerySSO = fetchBaseQuery({
  baseUrl: API_BASE_URL_SSO,
  prepareHeaders: (headers) => {
    headers.set('Content-Type', 'application/x-www-form-urlencoded');
    return headers;
  },
});

const API_BASE_URL_SERVER = 'http://localhost:3000/api/';

export const serverBaseQuery = async (
  args: any,
  api: any,
  extraOptions: any,
) => {
  const storeData = await window.app.getFromStorage('store-config');
  const terminals = JSON.parse(storeData ?? {})?.terminals ?? {};
  const baseUrl = terminals.isMaster
    ? API_BASE_URL_SERVER
    : terminals?.ipAddress
      ? `http://${terminals?.ipAddress}:3000/api/`
      : API_BASE_URL_SERVER;

  const baseQuery = fetchBaseQuery({
    baseUrl,
    prepareHeaders: async (headers) => {
      const tokens = await window.app.getFromStorage('token');
      if (tokens) {
        const { access_token } = JSON.parse(tokens);
        headers.set('Authorization', `Bearer ${access_token}`);
      }
      return headers;
    },
  });

  // Call the fetchBaseQuery with the args
  return baseQuery(args, api, extraOptions);
};
