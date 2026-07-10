import { PAYMENT_METHOD, STORE, TAX } from 'utils/types';

export const EmptyStoreState: STORE = {
  id: 0,
  name: '',
  telephone: '',
  companyName: '',
  storeType: '',
  webAddress: '',
  deliveryRadius: 0,
  currency: '',
  countryCode: '',
  deliveryCharges: 0,
  config: {
    parkEnable: false,
    kdsEnabled: false,
    priceExclusiveTax: false,
    onlineOrdering: false,
    fbrEnabled: false,
  },
  language: '',
  vatNo: '',
  theme: 1,
  address: [],
};

export const StoreDataMapper = (storeData: any): STORE => {
  const store: STORE = {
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

export const PaymentMethodDataMapper = (storeData: any): PAYMENT_METHOD[] => {
  return storeData?.payment_methods?.map((paymentMethod: any) => {
    const method: PAYMENT_METHOD = {
      id: paymentMethod?.id,
      name: paymentMethod?.name,
      description: paymentMethod?.description,
      type: paymentMethod?.type,
      chargeApplicable:
        paymentMethod?.type !== 1 &&
        paymentMethod?.chargesValue !== 0 &&
        paymentMethod?.chargesPercentage !== 0,
      charges: {
        rate: paymentMethod?.chargesPercentage,
        value: paymentMethod?.chargesValue,
        applyForm: paymentMethod?.chargeApply,
      },
      taxApplicable: paymentMethod?.paymentMethodTaxes?.length > 0,
      tax: {
        id: paymentMethod?.paymentMethodTaxes[0]?.taxId,
        name: paymentMethod?.paymentMethodTaxes[0]?.tax,
        rate: paymentMethod?.paymentMethodTaxes[0]?.taxRate,
        value: paymentMethod?.paymentMethodTaxes[0]?.taxRateValue,
        applyForm: paymentMethod?.paymentMethodTaxes[0]?.taxApply,
      },
      default: paymentMethod?.dafault,
    };
    return method;
  });
};

export const TaxDataMapper = (storeData: any): TAX[] => {
  return storeData?.taxes?.map((tax: any) => {
    const taxData: TAX = {
      id: tax?.id,
      name: tax?.name,
      type: tax?.type,
      percentageRate: tax?.taxRates?.length
        ? tax?.taxRates[0]?.percentageRate
        : 0,
      taxRates: {
        id: tax?.id,
        percentageRate: tax?.taxRates?.length
          ? tax?.taxRates[0]?.percentageRate
          : 0,
      },
      taxRule:
        tax?.taxRule !== null
          ? {
              id: tax?.taxRule?.id,
              name: tax?.taxRule?.name,
              startDate: tax?.taxRule?.startDate,
              endDate: tax?.taxRule?.endDate,
              taxRuleDetails: tax?.taxRule?.taxRuleDetails?.map(
                (rule: {
                  id: number;
                  code: string;
                  taxId: number;
                  taxName: string;
                  order: string;
                  criteria: string;
                  rule: string;
                  percentageRate: number;
                }) => {
                  return {
                    id: rule?.id,
                    code: rule?.code,
                    taxId: rule?.taxId,
                    taxName: rule?.taxName,
                    order: rule?.order,
                    criteria: rule?.criteria,
                    rule: rule?.rule,
                    percentageRate: rule?.percentageRate,
                  };
                },
              ),
            }
          : null,
    };
    return taxData;
  });
};
