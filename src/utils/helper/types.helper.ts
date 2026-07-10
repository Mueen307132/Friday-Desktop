import { DISCOUNT_TYPE, ORDER_TAX_ENTITY } from '../types';

export type TAX_INTERNAL = {
  taxValue: number;
  taxName: string;
  taxId: number;
  taxPercentage: string | number;
  code: string;
  ruleId: number;
  ruleName: string;
  ruleDetailId: number;
  startDate: string;
  endDate: string;
  ruleDetailCode: string;
  ruleDetailName: string;
  ruleDetailTaxPercentage: string;
  criteria: number;
  rule: string;
  applicableTaxPercentage: number;
  applicableTaxValue: number;
  taxApply: number;
};

export type OVERRIDE_TAX = {
  id: number;
  name: string;
  rate: number;
  value: number;
  applyForm: number;
  paymentMethod: string;
} | null;

export type TAX_AND_DISCOUNT_TYPE = {
  cartItems: Array<any>;
  storeTaxes: Array<any>;
  overRideTax: OVERRIDE_TAX;
  discounts: {
    totalPrice: number;
    discountsArray: Array<{
      discountRate: number;
      discountNature: number;
      discountId?: number;
      discountName?: string;
      natureValue?: number;
      type?: number;
      maxAllowedTax: number;
      minimumAmountForOrder: number;
      productIds?: string[];

    }>;
  };
  exclusive?: boolean;
  deliveryModal?: boolean;
  orderType?: number;
};

type BasicInfo = {
  id: number;
  name: string;
};

export type ModifierValueState = BasicInfo & {
  salePrice: number;
  parentId: number;
};

export type ModifierHelperState = BasicInfo & {
  modifersValues: ModifierValueState[];
  selectedCount: number;
  compulsory: boolean;
  modifierId: number;
  allowedSelection: number;
};

export type CART_ITEM = {
  taxId?: number;
  salePrice: number;
  hasModifiers: string | boolean;
  productDiscount: {
    discountedPrice: number;
  };
  id: number;
  name: string;
  category: { id: number };
  discounts: [];
  modifiers: ModifierHelperState;
  productTaxes: Array<{ taxRate: string; taxId: number }>;
  products: any[];
  dealId?: number;
  internalId: string;
  discountApplicable?: boolean;
};

export type CART_ITEM_INTERNAL = {
  tax: number;
  salePrice: number;
  modifiers: ModifierHelperState;
  products: any[];
};

export type TAX_INFO = {
  id: number;
  name: string;
  code: string;
  type: number;
  percentageRate: number;
  taxRule: any;
  applicableTaxPercentage: number;
  applicableTaxValue: number;
  taxApply: number;
};

export const TAX_OVERRIDE_TYPE = {
  NotApplicable: 0,
  Rate: 1,
  Value: 2,
  Both: 3,
};

export interface MODIFIER_FOR_ORDER {
  productId: number;
  modifierId: number;
  modifierName: string;
  orderProductModifierValues: Array<{
    productId: number;
    modifierId: number;
    modifierValueId: number;
    modifierValueName: string;
    price: number;
    quantity: number;
    isNestedValue: boolean;
    tax: number;
    orderProductModifierSubValues: any[];
    parentId: number;
  }>;
}

export interface VARIANT_FOR_ORDER {
  id: number;
  name: string;
  selection: {
    id: number;
    name: string;
  };
}

export interface ORDER_DSICOUNT {
  discountName: string;
  natureValue: string;
  discountId: number;
  discountNature: number;
  type: (typeof DISCOUNT_TYPE)[keyof typeof DISCOUNT_TYPE];
  discount: number;
}

export interface PRODUCT_FOR_ORDER {
  itemGroupId: number;
  itemGroupName: string;
  categoryId: number;
  categoryName: string;
  quantity: number;
  productType: number;
  productId: number;
  productName: string;
  price: number;
  tax: number;
  taxId: number;
  isRefunded: number;
  discountedPrice: number | string;
  notes: string;
  discount: number;
  discounts: ORDER_DSICOUNT[];
  taxes: ORDER_TAX_ENTITY[];
  orderProductModifiers: MODIFIER_FOR_ORDER[];
  variant?: VARIANT_FOR_ORDER | {};
  dealId?: number;
  dealName?: string;
  dealInternalId?: string;
}

export type FIELDS = {
  name: string;
  type: number;
  surName: string;
  phoneNumber: string;
  email: string;
  specialInstruction: string;
  address: string;
  title: string;
  annualSalary: string;
  monthlySalary: string;
  primaryRole: number;
  additionalRoleId: number;
  nic: string;
  payType: number;
  hiringDate: string;
  weeklySalary: string;
  payDetail: number;
  totalHours: number;
  storeIds: any[];
  stores: any[];
  roleName: string;
  hourlyRate: string;
  pin: string;
  isActive: boolean;
};
