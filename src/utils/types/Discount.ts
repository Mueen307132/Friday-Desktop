export type DISCOUNT = {
  id: number;
  storeId: number;
  discountId: number;
  discountName: string;
  productId: number;
  discountedPrice: number;
  productPrice: number;
  productName: string;
  natureValue: string;
  discountNature: number;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  weekDay: number;
};

export const DISCOUNT_TYPE = {
  Product: 1,
  Value: 2,
  Quantity: 3,
  Order: 4,
  PosLimit: 5,
  Voucher: 6,
  Loyalty: 7,
};

export const DISCOUNT_NATURE = {
  Percentage: 1,
  Value: 2,
};
