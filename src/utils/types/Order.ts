export const ORDER_SOURCE = {
  ONLINE: 1,
  POS: 2,
};

export const ORDER_TPYE_INTERNAL = {
  parkOrder: 1,
  unParkOrder: 2,
  voidOrder: 3,
  confirmOrder: 4,
  rejectedOreder: 5,
  refundedOrder: 6,
};

export const ORDER_PREPARATION_STATUS = {
  NEW_ORDER: 1,
  IN_KITCHEN: 15,
  READY_TO_COLLECT: 16,
  COMPLETED: 10,
  CANCELLED: 25,
  PARK_ORDER: 5,
};

export const ORDER_PAID = {
  false: 0,
  true: 1,
};

export type TERMINAL_CONFIG = {
  id: number;
  storeId: number;
  terminalId: number;
  ipAddress: string;
  port: number;
  timeoutSeconds: number;
  terminalName: string;
  ecrId: string;
  isActive: boolean;
};

export type Customer = {
  // id: number;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  email?: string;
  address: string;
  recordId?: string;
  customerId?: number | null;
};

type Store = {
  id: number;
  name: string;
};

type Category = {
  id: number;
  name: string;
};

export type OrderProductDiscount = {
  discountNature: number;
  natureValue: number;
  discountId: number;
  discountName: string;
  discount: number;
  type: number;
};

export type OrderProductTax = {
  ruleId: number;
  ruleName: string;
  ruleDetailId: number;
  startDate: string;
  endDate: string;
  ruleDetailCode: string;
  taxId: number;
  taxName: string;
  taxValue: number;
  taxPercentage: number;
  criteria: number;
  rule: string;
  applicableTaxPercentage: number;
  applicableTaxValue: number;
  taxApply: number;
};

type OrderDelivery = {
  shipmentDate: string;
  address: string;
  notes: string;
};

export type OrderProductModifierValue = {
  productId: number;
  modifierId: number;
  modifierValueId: number;
  modifierValueName: string;
  parentId: number;
  price: number;
  quantity: number;
};

export type OrderProductModifier = {
  productId: number;
  modifierId: number;
  modifierName: string;
  variantId: number;
  orderProductModifierValues: OrderProductModifierValue[];
};

export type OrderProduct = {
  refundedProdId?: number;
  dealInternalId?: string;
  internalId?: string;
  dealPrice?: number;
  productType: number;
  category: Category;
  productId: number;
  productName: string;
  itemGroupId: number;
  itemGroupName: string;
  price: number;
  tax: number;
  discount: number;
  discountedPrice: number | string;
  quantity: number;
  dealQuantity?: number;
  /** Deal: sum of required picks per option step — MAX(requiredQuantity) per optionKey, then summed (rows share a step). */
  totalRequiredProducts?: number | null;
  remainingQuantity?: number;
  isRefunded: boolean;
  notes: string;
  netAmount: number;
  grossAmount: number;
  productVariantId: number;
  productVariantName: string;
  orderProductModifiers: OrderProductModifier[];
  orderProductDiscounts: OrderProductDiscount[];
  orderProdcutTaxes: OrderProductTax[];
  dealId?: number | string | null;
  dealName?: string;
  productVariantSelection?: any;
  products?: any;
  posProdId?: number;
  customQty?: number;
  unitOfMeasure?: string;
};

type PaymentMethod = {
  id: number;
  name: string;
};

type OrderPayment = {
  paymentMethodId: number;
  paymentMethod: PaymentMethod;
  totalAmount: number;
  deliveryCharges: number;
  subTotal: number;
  discount: number;
  tax: number;
  tip: number | undefined;
  isRefunded: boolean;
  refundedAmount: number;
  paidAmount: number;
  changedAmount: number;
  paymentMethodType?: number;
  PaymentMethodType?: string;
  customDeliveryCharges?: number;
};

export type ORDER = {
  customer: Customer | {};
  customerPhone: string;
  externalId: string;
  orderStatus: string;
  parkOrderAsComplete: boolean;
  store: Store;
  customerLabel?: string;
  code: string;
  date: string;
  type: number;
  deliveryNotes?: string;
  creatorId?: string;
  pickupTime: string;
  /** When set, scheduled advance order time (ISO or display string). */
  advanceOrderTime?: string;
  source: (typeof ORDER_SOURCE)[keyof typeof ORDER_SOURCE];
  isSplitOrder: boolean;
  POSOrderId: number;
  isTaxAuthority: boolean;
  noOfRePrints: number;
  isRefunded: boolean;
  refundedAmount: number;
  taxInvoiceNumber: string;
  reason: string;
  terminalId: number;
  terminalName: string;
  isParked?: boolean;
  employeeName: string;
  employeeId: string;
  shiftId: number;
  storeId: number;
  notes: string;
  orderProducts: OrderProduct[];
  orderDelivery: OrderDelivery | {};
  orderPayments: OrderPayment[];
  accumulatedPayment?: any;
  tenantId: string;
  guestUserOrder: boolean;
  orderPickup: {};
  chargesValue: number;
  chargesRate: number;
  totalCharges: number;
  orderTaxes: {
    taxId: number;
    taxName: string;
    percentage: number;
    tax: number;
  }[];
  isPaid: number;
  orderSourceId: number;
  orderSourceName: string;
  loyaltyDiscounts?: any[];
  loyaltySaving?: number;
  /** Payment gateway terminal transactions (sale/refund) recorded for this order. */
  paymentTerminalTransactions?: any[];
};

export const ORDER_TYPE = {
  Collection: 0,
  Dining: 1,
  Delivery: 2,
  Pickup: 3,
};

export type ORDER_ENTITY = {
  orderId: string;
  externalId: string;
  code: string;
  parkOrderAsComplete: 0 | 1;
  source: (typeof ORDER_SOURCE)[keyof typeof ORDER_SOURCE];
  type: (typeof ORDER_TYPE)[keyof typeof ORDER_TYPE];
  pickupTime: string;
  advanceOrderTime?: string;
  storeId: number;
  storeName: string;
  date: string;
  notes: string;
  deliveryNotes?: string;
  customerLabel?: string;
  customerPhone: string;
  chargesValue: number;
  chargesRate: number;
  totalCharges: number;
  guestUserOrder: 0 | 1;
  isSplitOrder: 0 | 1;
  isTaxAuthority: 0 | 1;
  noOfRePrints: number;
  isRefunded: 0 | 1;
  refundedAmount: number;
  shiftId: number;
  terminalId: number;
  terminalName: string;
  employeeId: string;
  employeeName: string;
  tenantId: string;
  orderPreparationStatus: (typeof ORDER_PREPARATION_STATUS)[keyof typeof ORDER_PREPARATION_STATUS];
  status: (typeof ORDER_TPYE_INTERNAL)[keyof typeof ORDER_TPYE_INTERNAL];
  isSynced: 0 | 1;
  isPaid: number;
  salesOrderId: string;
  reason: string;
  isOrderRefunded: 0 | 1;
  isParkOrder?: boolean;
  orderSourceId: number;
  orderSourceName: string;
  refundedOrderId?: number;
  /** Set on a refunded order: `externalId` of the replacement order (advance modify / edit chain). */
  modifiedOrderId?: string;
  loyaltyDiscounts?: any[];
  loyaltySaving?: number;
  /** Payment gateway terminal config (when usePaymentGateway is on). */
  terminalConfig?: TERMINAL_CONFIG | null;
  /** Amount charged via payment gateway. */
  gatewayPaymentAmount?: number | null;
  /**
   * True when `gatewayPaymentAmount` should be refunded to the original transaction
   * instead of charged (refund orders, or advance-paid modify where items were removed).
   */
  isGatewayRefund?: boolean | null;
};

export type ORDER_PAYMENT_ENTITY = {
  orderId: number;
  paymentMethodId: number;
  paymentMethodName: string;
  paymentMethodType: number;
  totalAmount: number;
  deliveryCharges: number;
  subTotal: number;
  tax: number;
  tips?: number;
  discount: number;
  changedAmount: number;
  paidAmount: number;
  isRefunded: number;
  customDeliveryCharges?: number;
};

export type ORDER_CUSTOMER_ENTITY = {
  orderId: number;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  address: string;
  email?: string;
};

export type ORDER_TAX_ENTITY = {
  code: string | undefined;
  taxId: number;
  taxName: string;
  taxValue: number;
  taxPercentage: number;
  rule: string;
  ruleDetailCode: string;
  ruleId: number;
  ruleName: string;
  ruleDetailId: number;
  ruleDetailName: string;
  ruleDetailTaxPercentage: string;
  startDate: string;
  endDate: string;
  criteria: number;
  applicableTaxPercentage?: number;
  applicableTaxValue?: number;
  taxApply: number;
  orderProductId: number;
  orderId: number;
};

export type SYNC_ORDER = {
  terminalId: number;
  tenantId: string;
  buildNumber: string;
  shifts: [];
  customers: [];
  orders: ORDER[];
  macaddress: string;
  apiKey: string;
};

export type UPDATE_STATUS_REQUESTABLE = {
  tenantId: string;
  command: (typeof ORDER_PREPARATION_STATUS)[keyof typeof ORDER_PREPARATION_STATUS];
  object: string;
};

export type UPDATE_STATUS_OBJECT = {
  HqOrderId: number;
  PosOrderId: number;
  Status: string;
  Reason: string;
  TerminalId: number;
  TerminalName: string;
  EmployeeName: string;
};
