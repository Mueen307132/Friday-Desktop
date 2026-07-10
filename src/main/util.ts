/* eslint import/prefer-default-export: off */
import { URL } from 'url';
import bonjour from 'bonjour';

import path from 'path';
import {
  ORDER_CUSTOMER_ENTITY,
  ORDER_ENTITY,
  ORDER_PAYMENT_ENTITY,
} from 'utils/types';
import { PRODUCT_FOR_ORDER } from 'utils/helper/types.helper';

export function resolveHtmlPath(htmlFileName: string) {
  if (process.env.NODE_ENV === 'development') {
    const port = process.env.PORT || 4200;
    const url = new URL(`http://localhost:${port}`);
    url.pathname = htmlFileName;
    return url.href;
  }
  return `file://${path.resolve(__dirname, '../renderer/', htmlFileName)}`;
}

export type INSERT_ORDER_MAIN = {
  order: ORDER_ENTITY;
  orderPayment: ORDER_PAYMENT_ENTITY | ORDER_PAYMENT_ENTITY[];
  orderProducts: PRODUCT_FOR_ORDER[];
  orderCustomer: ORDER_CUSTOMER_ENTITY | null;
};

export const discoverServer = () => {
  const bonjourService = bonjour();

  bonjourService.find({ type: 'http' }, (service: any) => {
    if (service.name === 'master-pos') {
      console.log(`Found master device: ${service.host}:${service.port}`);
      const masterApiUrl = `http://${service.host}:${service.port}`;
      console.log(`Access the API at: ${masterApiUrl}`);
    }
  });
};

// renderer.ts (or any renderer script where you need to check server connectivity)

const testServer = async (url: string) => {
  try {
    console.log(`Trying to reach: ${url}`);
    const response = await fetch(`${url}/api/menu/itemGroups`);
    if (response.ok) {
      console.log('Server is reachable:', url);
      return url;
    } else {
      console.error(`Received response with status: ${response.status}`);
    }
  } catch (error) {
    console.error('Error reaching server:', error);
  }
  return null;
};

export const discoverOrFallback = async () => {
  const discoveredUrl = 'http://master-pos.local:3000'; // mDNS URL
  const fallbackUrl = 'http://192.168.1.100:3000'; // Example fallback IP

  const serverUrl =
    (await testServer(discoveredUrl)) || (await testServer(fallbackUrl));
  if (serverUrl) {
    console.log(`Using server URL: ${serverUrl}`);
    // Now you can proceed to use the serverUrl for your API calls
  } else {
    console.error('Server is not reachable.');
  }
};
