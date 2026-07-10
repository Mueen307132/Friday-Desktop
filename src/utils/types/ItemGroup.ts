export type ITEM_GROUP = {
  id: number;
  name: string;
  description: string;
  position: number;
};

export type Menu = {
  ItemGroups: any[];
  Categories: any[];
};

export type PRODUCT_SYNC = {
  Products: any[];
  ProductVariants: any[];
  ProductVariantsValues: any[];
  // Modifiers: any[];
  // ModifierValues: any[];
  ProductOrderSoruce: any[];
  ProductOrderType: any[];
  ProductModifiers: any[];
};

export type Deals_Type = {
  Deal: any[];
  DealProduct: any[];
};

export type Discount_Type = {
  ProductDiscounts: any[];
  OrderLevelDiscounts: any[];
  POSLimitDiscounts: any[];
};
