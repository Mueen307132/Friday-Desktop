export type THEME_TYPE = 1 | 2 | 3 | 4 | 5;
export type STORE = {
  id: number;
  name: string;
  telephone: string;
  companyName: string;
  storeType: string;
  webAddress: string;
  deliveryRadius: number;
  currency: string;
  countryCode: string;
  deliveryCharges: number;
  config: {
    parkEnable: boolean;
    kdsEnabled: boolean;
    priceExclusiveTax: boolean;
    onlineOrdering: boolean;
    fbrEnabled: boolean;
  };
  language: string;
  vatNo: string;
  theme: THEME_TYPE;
  address: {
    id: number;
    address: string;
    email: string;
    country: string;
    city: string;
    state: string;
  }[];
};
