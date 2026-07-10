export type PRODUCT_ORDER_SOURCE = {
  id: number;
  salePrice: number;
  name: string;
  orderSourceId: number;
  variantId: number;
  productId: number;
};

export type PRODUCT_ORDER_TYPE = {
  id: number;
  salePrice: number;
  orderType: number;
  variantId: number;
  productId: number;
};
