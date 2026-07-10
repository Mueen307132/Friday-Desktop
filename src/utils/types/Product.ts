import { DISCOUNT } from './Discount';

export type PRODUCT = {
  id: number;
  code: string;
  name: string;
  description: string;
  position: number;
  itemGroupId: number;
  imgURL?: string;
  categoryId: number;
  salePrice: number;
  preparationTime: number;
  hasModifiers: boolean;
  hasVariants: boolean;
  taxId: number;
  kitchenPrinterCategoryId: number;

  isOpenPriceProduct?: boolean;
  unitOfMeasure?: string | null;
  discountApplicable?: boolean;
};

export type PRODUCT_WITH_DISCOUNT = {
  id: number;
  code: string;
  name: string;
  description: string;
  position: number;
  itemGroupId: number;
  categoryId: number;
  salePrice: number;
  preparationTime: number;
  hasModifiers: boolean;
  hasVariants: boolean;
  taxId: number;
  kitchenPrinterCategoryId: number;
  discountApplicable: boolean;
  productDiscount: DISCOUNT;
  quantity?: number;
  dealPrice?: number;
  requiredQuantity?: number;
  optionKey?: number;
  optionLabel?: string;
  categoryName?: string;
  itemGroupName?: string;
  variantId?: number;
  variantName?: string;
  isOpenPriceProduct?: boolean;
  unitOfMeasure?: string | null;
};
