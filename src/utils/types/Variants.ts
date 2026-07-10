import { VARIANT_VALUE } from './VariantsValues';

export type VARIANT = {
  id: number;
  name: string;
  salePrice: number;
  hasModifiers: boolean;
  productId: number;
};

export type VARIANT_WITH_VALUES = VARIANT & {
  variantValues: VARIANT_VALUE[];
};
