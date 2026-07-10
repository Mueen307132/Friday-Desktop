/** Modifier value (ModifierValues table) – belongs to modifier only, no product/variant */
export type MODIFIER_VALUES = {
  modifierValueId: number;
  modifierId: number;
  name: string;
  salePrice: number;
  hasSubValues: boolean;
  parentId: number;
};
