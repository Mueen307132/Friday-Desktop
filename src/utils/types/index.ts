export * from './User';
export * from './Store';
export * from './Tax';
export * from './ItemGroup';
export * from './Category';
export * from './Product';
export * from './Modifier';
export * from './ModifierValues';
export * from './ModifierSubValues';
export * from './PaymentMethod';
export * from './Customer';
export * from './Order';
export * from './ProductDiscount';
export * from './OrderDiscount';
export * from './Discount';
export * from './Notification';
export * from './XZReport';
export * from './Employee';
export * from './Variants';
export * from './VariantsValues';

export type PAGINATION = {
  page: number;
  searchQuery?: string;
  pageSize: number;
};
