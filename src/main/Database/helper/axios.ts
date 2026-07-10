import axios, { AxiosRequestConfig } from 'axios';
import refreshToken from './refreshToken';
import { store } from '../../events/storageEvents';
import https from 'https';

function getAccessToken(): string {
  try {
    const raw = store.get('token');
    return JSON.parse(raw || '{}')?.access_token ?? '';
  } catch {
    console.warn(
      '[axios] Failed to parse stored token — sending unauthenticated request',
    );
    return '';
  }
}

const axiosInstance = axios.create({
  //changeHere
  // baseURL: 'https://synchub.secure.fposclients.com/api/app/',
  baseURL: 'https://synchub.preprod.fridaypos.com/api/app/',

  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${getAccessToken()}`,
  },
});

export const gatewayInstance = axios.create({
  httpsAgent: new https.Agent({ rejectUnauthorized: false }),

  //changeHere
  // baseURL: 'https://synchub.secure.fposclients.com/api/app/',
  baseURL: 'https://gateway.preprod.fridaypos.com/api/app/',

  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${getAccessToken()}`,
  },
});

let isRefreshing = false;

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest: AxiosRequestConfig = error.config;

    if (error.response && error.response.status === 401) {
      if (!isRefreshing) {
        isRefreshing = true;
        try {
          // Refresh the access token
          const newAccessToken = await refreshToken();
          if (newAccessToken !== '') {
            error.config.headers.Authorization = `Bearer ${newAccessToken}`;
            return axiosInstance(originalRequest);
          }
          return axiosInstance(originalRequest);
        } catch (refreshError) {
          console.log(refreshError);
        } finally {
          isRefreshing = false;
        }
      }
    }

    return Promise.reject(error);
  },
);

// Every request gets the latest token from storage.
axiosInstance.interceptors.request.use((config) => {
  config.headers = config.headers || {};

  const token = getAccessToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default axiosInstance;
