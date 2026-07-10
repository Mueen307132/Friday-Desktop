import { DISCOUNT, ORDER_TYPE, PAYMENT_METHOD } from 'utils/types';

export type Product = {
  categoryId: number;
  code: string;
  description: string;
  hasModifiers: string;
  id: number;
  itemGroupId: number;
  kitchenPrinterCategoryId: number;
  name: string;
  position: number;
  preparationTime: number;
  salePrice: number;
};

interface BasicInfo {
  id: number;
  name: string;
}
export interface ProductState extends BasicInfo {
  salePrice: number;
  taxId: number;
  hasModifiers?: boolean;
  hasVariants?: boolean;
  productDiscount: DISCOUNT | null;
  discountApplicable?: boolean;
}

export interface ModifierValueState extends BasicInfo {
  salePrice: number;
  parentId: number;
}

export interface ModifierState extends BasicInfo {
  modifersValues?: ModifierValueState[];
  selectedCount?: number;
  compulsory?: boolean;
  allowedSelection?: number;
}

export type CartItemState = {
  taxes: [];
  discounts: [];
  itemGroup: number;
  index: number;
  category: number;
  isDealProduct?: boolean;
  dealId?: number;
  remainingQuantity?: number;
  dealName?: string;
  internalId?: string;
  dealInternalId?: string;
  quantity?: number;
  variantName?: string;
  dealCount?: number;
  customQty?: number;
  notes?: string;
} & ProductState &
  ModifierState;

export type OrderLevelDiscountType = {
  discountId: number;
  discountName: string;
  discountNature: number;
  natureValue: number;
  discountType: number;
  maxAllowedTax: number;
  minimumAmountForOrder: number;
};
export type LoyaltyDiscountType = {
  rewardtype: number;
  categoryIds: any[];
  productIds: any[];
  discountNature: number;
  discountName: string;
  natureValue: number;
  discountType: number;
  maxAllowedValue: number;
  maxAllowedTax: number;
  discountId: number;
  minimumAmountForOrder: number;
};
export type POSLimitDiscountType = {
  discountId: number;
  discountName: string;
  discountNature: number;
  natureValue: number;
  discountType: number;
  maxAllowedTax: number;
  minimumAmountForOrder: number;
  roleName: string;
  roleId: string;
    productIds: string[];

};
export interface IStateCart {
  charges: {
    chargesValue: number;
    chargesRate: number;
    totalCharges: number;
  };
  notes: string;
  loyaltyPointsUsed: number;

  orderType: (typeof ORDER_TYPE)[keyof typeof ORDER_TYPE];
  cartItems: CartItemState[];
  parkItems: CartItemState[];
  totalWithTip: number;
  totalItems: number;
  subTotal: number;
  totalAmount: number;
  tip: number;
  deliveryNotes: string;
  mergedItems: { [key: string]: any };
  discount: number;
  tax: number;
  orderLevelDiscountObject: OrderLevelDiscountType;
  voucherLevelDiscountObject: OrderLevelDiscountType;
  loyaltyDiscounts: any[];
  posLimitDiscountObject: POSLimitDiscountType;
  paymentMethod: PAYMENT_METHOD;
  orderStatus: number;
  editedId: string;
  selectedCartItemIds: string[];
  paidAmount: number;
  changedAmount: number;
  pickupTime: string;
  orderSourceType: string;
  orderSrcTypeModalVisible: boolean;
  orderSoruceId: number;
  orderSourceName: string;
  deliveryModal: boolean;
  isParkOrderAsComplete: boolean;
  customDeliveryCharges?: number;
  taxInvoiceNumber: string;
  allModifierDetailsOpen: boolean;
}

export const GenericModalType = {
  DISCOUNT: 'DISCOUNT',
  TAX: 'TAX',
};

export type ModifierValuesType = {
  id: number;
  name: string;
  salePrice: number;
};

export type ModifiersType = {
  allowedSelection: number;
  compulsory: boolean;
  id: number;
  modifersValues: ModifierValuesType[];
  name: string;
  selectedCount: number;
};

export type ModifierObjectType = {
  [key: string]: ModifiersType;
};

export type DealType = {
  id: number;
  name: string;
  requiredProd: number;
  products: CartItemState[];
};
