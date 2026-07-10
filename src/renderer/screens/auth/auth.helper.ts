import { Employee } from 'utils/types';
import { KITCHEN_PRINTER } from 'utils/types/KitchenPrinter';
import {
  setStore,
  setTenant,
  setPaymentMethods,
  setTaxes,
  setToken,
  setTerminal,
} from '../store/store.slice';
import {
  PaymentMethodDataMapper,
  StoreDataMapper,
  TaxDataMapper,
} from '../store/store.helper';
import { setPaymentMethod } from '../cart/cart.slice';
import { imageUrlConverter } from '../parkOrders/unpark.helper';

const EmployeeDataMapper = (storeData: any) => {
  return storeData?.users?.map((user: any) => {
    const employee: Employee = {
      id: user.userId,
      email: user.email,
      name: user.name,
      disable: user.disable === true ? 0 : 1,
      pin: user.pin_number,
      role: user.role,
      companyId: user.company_id,
      hourlyRate: user.hourlyRate,
      storeName: user.storeName,
      address: user.address,
      phoneNumber: user.phoneNumber,
    };
    return employee;
  });
};

const setStoreData = (
  StoreData: any,
  dispatch: any,
  accessToken: string,
  setLoader: any,
  isDbFuncRequired: boolean,
  optionalLoader?: boolean,
) => {
  // Save Terminal Data
  const terminal =
    Object.keys(StoreData?.terminals).length > 0
      ? {
          name: StoreData?.terminals?.name,
          id: StoreData?.terminals?.id,
          code: StoreData?.terminals?.terminalCode,
          isMaster: StoreData?.terminals?.isMaster,
          ipAddress: StoreData?.terminals?.ipAddress,
        }
      : { name: '', id: 0 };
  dispatch(setTerminal(terminal));

  // Save store data
  const store = StoreDataMapper(StoreData);
  dispatch(setStore(store));
  window.app.setIntoStorage({
    key: 'deliveryCharges',
    value: StoreData?.delivery_charges,
  });
  // Save Tenant
  dispatch(setTenant(StoreData?.tenantId));

  const logoUrl = imageUrlConverter(
    StoreData?.reciept?.store_logo_image || '',
    true,
    'original',
  );
  if (logoUrl) {
    window.app.saveImage({ imageUrl: logoUrl });
  }

  // Save paymentmethods data
  const paymentMethod = PaymentMethodDataMapper(StoreData);
  dispatch(setPaymentMethods(paymentMethod));

  // Save taxes data
  const taxes = TaxDataMapper(StoreData);
  dispatch(setTaxes(taxes));

  if (isDbFuncRequired) {
    // Save employees data
    const employees = EmployeeDataMapper(StoreData);
    window.app.insertEmployees(employees);
  }

  if (paymentMethod.length > 0) {
    dispatch(
      setPaymentMethod({
        paymentMethod: paymentMethod[0],
        storeTaxes: taxes,
        exclusiveTax: StoreData?.price_exclusive_tax
          ? StoreData?.price_exclusive_tax
          : true,
      }),
    );
  }
  dispatch(setToken(accessToken));
  if (!optionalLoader) {
    setLoader(false);
  }
};

export const addKitchenPrinters = async (
  printers: {
    id: number;
    name: string;
    categories: { id: number; name: string; categoryId: number }[];
  }[],
) => {
  const mappedPrinters: KITCHEN_PRINTER[] = printers?.map((printer) => {
    return {
      id: printer.id,
      name: printer.name,
      description: '',
      categories: printer.categories.map((cate) => {
        return {
          categoryId: cate.categoryId,
          categoryName: cate.name,
          kitchenPrinterId: printer.id,
        };
      }),
    };
  });
  await window.app.insertKitchenPrinter(mappedPrinters);
};

export default setStoreData;
