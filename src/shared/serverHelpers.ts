import Store from 'electron-store';
import moment from 'moment';

export const store = new Store({ token: '' } as any);

export const setStorageData = async (data: { key: string; value: any }) => {
  const { key, value } = data;
  const result = await store.set(key, value);
  return result;
};

export const ConvertUTCDateToLocal = (dateTime: string) => {
  // Specify the UTC time and its format
  const utcTime = dateTime; // Adjust this to your desired UTC time
  const utcFormat = 'YYYY-MM-DD HH:mm:ss'; // Adjust this format to match your input

  // Create a moment object from the UTC time and format
  const utcMoment = moment.utc(utcTime, utcFormat);

  // Convert the UTC time to local time
  const localMoment = utcMoment.local();

  // Get the local time in a specific format
  const localFormat = 'MM-DD-YYYY';
  const localTime = localMoment.format(localFormat);

  return localTime;
};

export const ConvertUTCTimeToLocal = (
  time: string | undefined,
  isDateString?: boolean,
) => {
  if (time) {
    // Specify the UTC time and its format
    const utcTime = isDateString ? time : `2023-08-08 ${time}:00`; // Adjust this to your desired UTC time
    const utcFormat = 'YYYY-MM-DD HH:mm:ss'; // Adjust this format to match your input

    // Create a moment object from the UTC time and format
    const utcMoment = moment.utc(utcTime, utcFormat);

    // Convert the UTC time to local time
    const localMoment = utcMoment.local();

    // Get the local time in a specific format
    const localFormat = 'h:mm A';
    const localTime = localMoment.format(localFormat);

    return localTime;
  }
  return time;
};

export const getStorageData = async (key: string) => {
  const result = store.get(key);
  return result;
};

export const getValuForTemp = (key: string) => {
  const result = store.get(key);
  return result;
};
const isJsonString = (str: string) => {
  try {
    JSON.parse(str);
  } catch (e) {
    return false;
  }
  return true;
};

export const imageUrlConverter = (
  imageString: string,
  getUrl: boolean,
  type: string,
) => {
  //changeHere
  // const preFix = '/assets/api/app/asset/get';
  // const baseUrl = 'https://gateway.secure.fposclients.com' + preFix;
  const preFix = '/api/app/asset/get';
  const baseUrl = 'https://assets.preprod.fridaypos.com' + preFix;
  const obj = isJsonString(imageString)
    ? JSON.parse(imageString)
    : { original: '', normal: '' };
  const fileName = obj[type] ?? obj.original;
  if (!fileName) return '';
  const tenantName = fileName.split('-')[0] || '';
  if (!tenantName) return '';
  return `${baseUrl}?FileName=${fileName}&TenantName=${tenantName}`;
};

export const getTaxesList = ({
  items,
  byId,
}: {
  items: any;
  byId?: boolean;
}) => {
  let taxesList;
  if (byId) {
    taxesList = items
      .map((item: any) => {
        if (item?.taxes) {
          return item.taxes.map((tax: any) => ({
            ...tax,
            quantity: item.totalCount,
          }));
        } else if (item?.orderProdcutTaxes) {
          return item.orderProdcutTaxes.map((tax: any) => ({
            ...tax,
            quantity: item.totalCount,
          }));
        } else return [];
      })
      .flat();
  } else {
    taxesList = items
      .map((item: any) => item?.taxes || item?.orderProdcutTaxes)
      .flat();
  }
  const mergedArray = taxesList?.reduce((acc: any, obj: any) => {
    const key = obj?.ruleDetailId;
    if (!acc[key]) {
      acc[key] = {};
    }
    const accumlatedValue = acc[key]?.taxValue ? acc[key]?.taxValue : 0;
    const tax = byId ? obj?.taxValue * obj?.quantity : obj?.taxValue;

    Object.assign(acc[key], {
      ...obj,
      taxValue: accumlatedValue + tax,
    });
    return acc;
  }, {});
  return mergedArray;
};

export const StoreDataMapper = (storeData: any): any => {
  const store: any = {
    id: storeData?.id,
    name: storeData?.name,
    telephone: storeData?.telephone,
    companyName: storeData?.company_name_legal,
    storeType: storeData?.store_type_id,
    webAddress: storeData?.store_we,
    deliveryRadius: storeData?.delivery_radius,
    currency: storeData?.currency,
    countryCode: storeData?.country_code,
    deliveryCharges: 0,
    config: {
      parkEnable: storeData?.park_enable,
      kdsEnabled: storeData?.kds_enabled,
      priceExclusiveTax: storeData?.price_exclusive_tax,
      onlineOrdering: storeData?.online_ordering,
      fbrEnabled: storeData?.enable_fb,
    },
    language: storeData?.language,
    vatNo: storeData?.vat_no,
    theme: 1,
    address: [
      storeData?.addresses?.map(
        (address: {
          id: number;
          address: string;
          email: string;
          country: { name: string };
          city: { name: string };
          state: { name: string };
        }) => {
          return {
            id: address?.id,
            address: address?.address,
            email: address?.email,
            country: address?.country?.name,
            city: address?.city?.name,
            state: address?.state?.name,
          };
        },
      ),
    ],
  };
  return store;
};
