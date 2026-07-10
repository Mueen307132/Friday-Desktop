export type DEALS = {
  id: number;
  name: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  weekday: string;
};

export type DEAL_PRODUCTS = {
  productId: number;
  quantity: number;
  dealId: number;
  salePrice: number;
  variantId: number;
  requiredQuantity: number;
  optionKey: number;
  optionLabel: string;
};
