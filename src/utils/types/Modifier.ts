/** Standalone modifier definition (Modifiers table) – no product/variant link */
export type MODIFIER = {
  id: number;
  name: string;
  description: string;
};

/** Link table: which modifier is attached to which product/variant (ProductModifiers table) */
export type PRODUCT_MODIFIER = {
  id?: number;
  modifierId: number;
  productId: number;
  variantId: number;
};

export type Product_Modifier_Details = {
  productId: number;
  variantId: number;
  modifierValueIds: number[];
  compulsoryModifiers: number[];
};
