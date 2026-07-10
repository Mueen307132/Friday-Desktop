import { createSlice } from '@reduxjs/toolkit';
import moment from 'moment';
import { customerApi } from './customer.api';

type CustomerType = {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  email: string;
  address: string;
  recordId: string;
  customerId?: number | null;
};

export interface IStateCustomer {
  customer: CustomerType;
  guestPhoneNumber: string;
  loyaltyTerm: string;
  customerLoyalty: {
    loyaltyPoints: number;
    tier: string;
    isLoyal: boolean;
    loyaltyColor: string;
  };
  customerLabel: string;
  customerId: number;
  customerList: any;
  tempPhoneNumber: string;
  refetch: boolean;
  addressesOptions: any[];
}

const initialState: IStateCustomer = {
  customer: {
    firstName: '',
    lastName: '',
    phoneNumber: '',
    email: '',
    address: '',
    recordId: '',
    customerId: null,
  },
  customerLoyalty: {
    loyaltyPoints: 0,
    tier: '',
    isLoyal: false,
    loyaltyColor: '',
  },
  refetch: false,
  customerLabel: '',
  loyaltyTerm: '',
  tempPhoneNumber: '',
  guestPhoneNumber: '',
  customerId: 0,
  customerList: [],
  addressesOptions: [],
};

const customerSlice = createSlice({
  name: 'customerReducer',
  initialState,
  reducers: {
    setCustomer: (state: IStateCustomer, action) => {
      state.customer = action.payload;
    },
    setGuestPhoneNumber: (state: IStateCustomer, action) => {
      state.guestPhoneNumber = action.payload;
    },
    setLoyaltyTerm: (state: IStateCustomer, action) => {
      state.loyaltyTerm = action.payload;
    },
    setCustomerId: (state: IStateCustomer, action) => {
      state.customerId = action.payload;
    },
    setCustomerLabel: (state: IStateCustomer, action) => {
      state.customerLabel = action.payload;
    },
    setCustomerLoyalty: (state: IStateCustomer, action) => {
      state.customerLoyalty = action.payload;
    },
    setTempPhoneNumber: (state: IStateCustomer, action) => {
      state.tempPhoneNumber = action.payload;
    },
    changeRefetch: (state: IStateCustomer, action) => {
      state.refetch = action.payload;
    },
    setAddressesOptions: (state: IStateCustomer, action) => {
      state.addressesOptions = action.payload;
    },
    setCustomerAddress: (state: IStateCustomer, action) => {
      state.customer = { ...state.customer, address: action.payload };
    },
  },
  extraReducers: (builder) => {
    builder.addMatcher(
      customerApi.endpoints.fetchCustomers.matchFulfilled,
      (state, action) => {
        const { page } = action.payload.arg;
        state.customerList =
          page === 1
            ? action.payload.response.items
            : [...state.customerList, ...action.payload.response.items];
      },
    );
    builder.addMatcher(
      customerApi.endpoints.addCustomer.matchFulfilled,
      (state, action) => {
        const newCustomer = {
          averageSpent: action.payload.averageSpent,
          customerName: `${action.payload.firstName} ${action.payload.lastName}`,
          customerRecordId: action.payload.tenantId,
          customerSince: moment().format(),
          frequency: action.payload.frequency,
          id: action.payload.id,
          lastVist: action.payload.lastVist,
        };
        state.customerList = [newCustomer, ...state.customerList];
      },
    );
    builder.addMatcher(
      customerApi.endpoints.addCustomer.matchFulfilled,
      (state, action) => {
        const newCustomer = {
          averageSpent: action.payload.averageSpent,
          customerName: `${action.payload.firstName} ${action.payload.lastName}`,
          customerRecordId: action.payload.tenantId,
          customerSince: moment().format(),
          frequency: action.payload.frequency,
          id: action.payload.id,
          lastVist: action.payload.lastVist,
        };
        state.customerList = [newCustomer, ...state.customerList];
      },
    );
  },
});

export const {
  setCustomer,
  setGuestPhoneNumber,
  setCustomerId,
  changeRefetch,
  setCustomerLabel,
  setTempPhoneNumber,
  setCustomerLoyalty,
  setLoyaltyTerm,
  setCustomerAddress,
  setAddressesOptions,
} = customerSlice.actions;

export const customerReducer = customerSlice.reducer;
