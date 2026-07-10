import { createApi } from '@reduxjs/toolkit/dist/query/react';
import { baseQueryWithReauth } from 'renderer/lib/store/BaseQuery/baseQueryWithReauth';
import { PRE_URL_CORE_APP } from 'renderer/lib/store/BaseQuery/helper.baseQuery';

export const addressApi = createApi({
  baseQuery: baseQueryWithReauth,
  reducerPath: 'address/api',
  endpoints: (build) => ({
    fetchCountries: build.query({
      query() {
        return {
          url: `${PRE_URL_CORE_APP}/country/countries?PageIndex=1&PageSize=200`,
          method: 'GET',
        };
      },
    }),
    fetchStates: build.query({
      query(countryId: number) {
        return {
          url: `${PRE_URL_CORE_APP}/country/state-lookup-by-country-id/${countryId}`,
          method: 'GET',
        };
      },
    }),
    fetchCities: build.query({
      query(stateId: number) {
        return {
          url: `${PRE_URL_CORE_APP}/country/city-lookup-by-state-id/${stateId}`,
          method: 'GET',
        };
      },
    }),
  }),
});

export const {
  useFetchCountriesQuery,
  useFetchStatesQuery,
  useFetchCitiesQuery,
} = addressApi;
